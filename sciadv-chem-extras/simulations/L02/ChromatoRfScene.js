/**
 * ChromatoRfScene - q-l02-p01, paper chromatography retention factor (Rf) and longer-strip prediction.
 *   dSpot = spotEdge - base
 *   dFront = frontEdge - base
 *   rf = dSpot / dFront
 *   newSpotDist = rf * longFrontDist
 * Driven by decision-problem@1 via applyState({ params, upTo, run, compare, play }).
 * Hero: a tactile lab beaker holding an upright chromatography paper strip beside a centimetre ruler,
 * showing the solvent pool, pencil baseline, blue pigment spot, and wavy solvent front.
 *   start / s1 (no method): setup-only givens (ruler readings from bottom edge, baseline, spot, front).
 *   s1: vertical travel bracket beside the strip; traps show a clipped hatched error band + dashed true bracket.
 *   s2: paired spot-travel and solvent-travel brackets showing the Rf ratio; traps show inverted/unadjusted error bands.
 *   s3 / end: original strip beside the longer strip; spot rises to the predicted height, with hatched error band
 *       and dashed ghost spot when a trap method overshoots.
 *   working (right): rimmed notebook card with 3D numbered step badges and dashed "really" correction line.
 *   bottom strip: three comparison tiles showing baseline-adjusted distances, Rf, or longer-strip prediction.
 * What-If unpacks state.compare.params onto the active --sim-series-5-ink purple world and draws the original
 * state.params as a dashed ghost outline labeled "orig (dashed)" on desktop / "orig" on mobile.
 */
import { SimScene } from 'simulations/base/kit/SimScene.js';
import { drawBackdrop, pill, chipSize, rr, font, alpha, inkOn, darken, lighten, mix, outBack, clamp01 } from 'simulations/base/kit/SimLook.js';
import { reducedMotion } from 'simulations/base/kit/SimAnim.js';
import { stateKey, emitState } from 'simulations/base/SceneWorlds.js';

const TIMES = ' ' + String.fromCharCode(215) + ' ';
const MINUS = ' ' + String.fromCharCode(8722) + ' ';
const DIV = ' ' + String.fromCharCode(247) + ' ';
const NEQ = ' ' + String.fromCharCode(8800) + ' ';
const STEPS = ['start', 's1', 's2', 's3', 'end'];
const RIGHT = { s1: 'subBaseline', s2: 'ratioTrue', s3: 'scaleByRf', end: 'scaleByRf' };

const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
const r9 = (x) => (typeof x === 'number' ? Math.round(x * 1e9) / 1e9 : x);
const fmt = (x) => {
  if (x == null) return '?';
  const r = Math.round(Number(x) * 1e4) / 1e4;
  return String(Object.is(r, -0) ? 0 : r);
};

export class ChromatoRfScene extends SimScene {
  static CONTINUOUS = false;
  static SETTING = 'lab';
  static BEAT_STEP_MAP = [[{ idx: 0, dwellMs: null }]];
  static DRAGGABLE = false;
  static NOTE_STAGE = -1;
  static CONTROLS = [];
  static ARIA_LABEL = 'A chromatography paper strip standing upright in a glass beaker of solvent next to a centimetre ruler. A pencil baseline sits above the solvent pool, with a pigment spot and a higher solvent front marked on the strip. Measurement brackets compare the spot travel and solvent-front travel from the baseline, and a second longer strip appears when predicting the spot position on a longer run. When a chosen method errs, a hatched error region highlights the mismatch beside a dashed outline of the true measurement. A working card on the right lists numbered calculation steps, and three tiles along the bottom compare the key distances and retention factor.';

  static METHODS = {
    useBottomEdge: { step: 's1' },
    subBaseline: { step: 's1' },
    spotToFrontGap: { step: 's1' },
    invertRf: { step: 's2' },
    divideByFrontEdge: { step: 's2' },
    ratioTrue: { step: 's2' },
    scaleByRf: { step: 's3' },
    addFrontIncrease: { step: 's3' },
    divideByRf: { step: 's3' },
  };

  static PARAMS = { base: 3, spotEdge: 6, frontEdge: 15, longFrontDist: 20 };

  static UNITS = {
    dSpot: 'cm',
    dFront: 'cm',
    spotToFront: 'cm',
    frontExtra: 'cm',
    rf: 'none',
    newSpotDist: 'cm',
  };

  static LABELS = {
    dSpot: 'spot travel distance',
    dFront: 'solvent-front travel distance',
    rf: 'retention factor Rf',
    newSpotDist: 'longer-strip spot distance',
  };

  /**
   * Pure. No method: true baseline-adjusted distances, Rf, and longer-strip prediction.
   * method: what that method claims.
   * from: { dSpot, rf } supports error-carried-forward (ECF) from earlier parts.
   */
  static outcome(params = {}) {
    const p = { ...ChromatoRfScene.PARAMS, ...(params || {}) };
    const method = typeof p.method === 'string' ? p.method : null;
    const from = isObj(p.from) ? p.from : {};
    const n = (k) => {
      const v = Number(p[k]);
      if (!Number.isFinite(v)) throw new Error('chromato rf outcome: param ' + k + ' is not a number');
      return v;
    };
    const base = n('base');
    const spotEdge = n('spotEdge');
    const frontEdge = n('frontEdge');
    const longFrontDist = n('longFrontDist');
    if (base < 0 || !(spotEdge > base) || !(frontEdge > spotEdge) || !(longFrontDist > 0)) {
      throw new Error('chromato rf outcome: require 0 <= base < spotEdge < frontEdge and longFrontDist > 0');
    }
    if (method && !ChromatoRfScene.METHODS[method]) {
      throw new Error('chromato rf outcome: unknown method ' + method);
    }
    const fin = (k) => (
      from[k] !== null && from[k] !== '' && from[k] !== undefined && Number.isFinite(Number(from[k]))
        ? Number(from[k])
        : null
    );

    const t = {};
    t.dSpot = spotEdge - base;
    t.dFront = frontEdge - base;
    t.spotToFront = frontEdge - spotEdge;
    t.frontExtra = longFrontDist - t.dFront;

    const fd = fin('dSpot');
    if (fd != null) t.dSpot = fd;

    t.rf = t.dSpot / t.dFront;
    const fr = fin('rf');
    if (fr != null) t.rf = fr;

    t.newSpotDist = t.rf * longFrontDist;

    const c = { ...t };
    if (method === 'useBottomEdge') {
      c.dSpot = spotEdge;
    } else if (method === 'spotToFrontGap') {
      c.dSpot = frontEdge - spotEdge;
    } else if (method === 'invertRf') {
      c.rf = t.dFront / t.dSpot;
    } else if (method === 'divideByFrontEdge') {
      c.rf = t.dSpot / frontEdge;
    } else if (method === 'addFrontIncrease') {
      c.newSpotDist = t.dSpot + (longFrontDist - t.dFront);
    } else if (method === 'divideByRf') {
      c.newSpotDist = longFrontDist / t.rf;
    }

    const out = {};
    for (const key of Object.keys(c)) out[key] = r9(c[key]);
    return out;
  }

  constructor(container, config) {
    super(container, config);
    this._view = buildView(null);
    this._t = this._view.dur;
    this._key = null;
    this._sent = true;
    this._lay = null;
  }

  applyState(state) {
    const v = buildView(state);
    this._view = v;
    const play = !!state?.play && !reducedMotion() && v.dur > 0;
    this._t = play ? 0 : v.dur;
    this._key = stateKey(state || {});
    this._sent = false;
    if (!play) this._settle();
    this.animateFor?.(play ? v.dur * 1000 + 600 : 400);
  }

  busy() { return !!this._view && this._t < this._view.dur; }

  heroPoint() {
    const l = this._lay;
    if (l && l.heroX != null && l.heroY != null) return { x: l.heroX, y: l.heroY };
    return { x: 210, y: 210 };
  }

  update(d) {
    if (!this._view || this._t >= this._view.dur) return;
    this._t = Math.min(this._view.dur, this._t + d);
    if (this._t >= this._view.dur) this._settle();
  }

  _settle() {
    if (this._sent || this._key == null) return;
    this._sent = true;
    emitState(this, this._key);
  }

  _layout(v) {
    const shownW = this._canvas?.clientWidth || 680;
    const narrow = !!this.portrait || shownW < 460;
    const need = Math.ceil((13 * 680) / Math.max(200, shownW));
    const hasCol = pillsFor(v).length > 0;
    if (narrow) {
      const px = Math.min(25, Math.max(21, need));
      return {
        narrow, px,
        plane: { x: 14, y: 12, w: hasCol ? 344 : 652, h: 384 },
        col: { x: 370, y: 12, w: 296, h: 384 },
        strip: { x: 14, y: 410, w: 652, h: 98 },
      };
    }
    const px = Math.min(18, Math.max(15, need));
    return {
      narrow, px,
      plane: { x: 16, y: 14, w: hasCol ? 404 : 648, h: 384 },
      col: { x: 432, y: 14, w: 232, h: 384 },
      strip: { x: 16, y: 414, w: 648, h: 92 },
    };
  }

  draw(ctx, c) {
    const v = this._view;
    const u = v.dur > 0 ? Math.min(1, this._t / v.dur) : 1;
    const Ly = this._layout(v);
    this._lay = Ly;
    drawBackdrop(ctx, c, 'dots');
    this._drawHero(ctx, c, v, Ly, u);
    this._drawColumn(ctx, c, v, Ly, u);
    this._drawBottomStrip(ctx, c, v, Ly, u);
  }

  /** Hero card: chromatography strip(s) in beaker with ruler, spot, front, brackets & error bands. */
  _drawHero(ctx, c, v, Ly, u) {
    const { P, truth: t, claim: cl } = v;
    const G = Ly.plane;
    const phase = phaseOf(v);
    const chg = v.changed || {};
    const colSpot = (chg.spotEdge || chg.longFrontDist) ? c.s5ink : c.s1;
    const colFront = chg.frontEdge ? c.s5ink : c.s2;
    const colActive = (chg.spotEdge || chg.frontEdge || chg.longFrontDist) ? c.s5ink : c.s2;
    const playing = v.dur > 0 && u < 1;
    const grow = playing ? easeOut(clamp01(u / 0.58)) : 1;
    const popAt = (at) => (playing ? outBack(clamp01((u - at) / 0.22)) : 1);

    sheet(ctx, c, G.x, G.y, G.w, G.h, 16, c.bgSurface);

    // Header legend pills (measured, wrap cleanly so nothing overlaps or clips).
    const size = Ly.narrow ? Math.min(Ly.px, 21) : Math.min(Ly.px, 16);
    const ch = chipSize(ctx, c, 'Xy', size).h;
    const legend = legendOf(v, c, colSpot, colFront, Ly.narrow);
    let hx = G.x + 12;
    let hy = G.y + 10 + ch / 2;
    for (const it of legend) {
      const w = chipSize(ctx, c, it.text, size).w;
      if (hx > G.x + 12 && hx + w > G.x + G.w - 12) {
        hx = G.x + 12;
        hy += ch + 6;
      }
      if (it.outline) outlineChip(ctx, c, it.text, hx, hy, size, it.col);
      else pill(ctx, c, it.text, hx, hy, { bg: it.col, size, align: 'left' });
      hx += w + 8;
    }

    // Inner bench area under the legend.
    const bx0 = G.x + 12;
    const bw = G.w - 24;
    const by0 = hy + ch / 2 + 8;
    const bh = G.y + G.h - 12 - by0;
    Ly.heroX = bx0 + bw / 2;
    Ly.heroY = by0 + bh / 2;

    ctx.save();
    rr(ctx, bx0, by0, bw, bh, 12);
    ctx.fillStyle = c.raised;
    ctx.fill();
    ctx.clip();

    // Subtle lab bench surface line at bottom of the stage.
    const benchY = by0 + bh - 16;
    ctx.fillStyle = alpha(c.stroke, 0.14);
    ctx.fillRect(bx0, benchY, bw, 16);
    ctx.strokeStyle = alpha(c.stroke, 0.35);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(bx0, benchY);
    ctx.lineTo(bx0 + bw, benchY);
    ctx.stroke();

    if (phase === 's3') {
      this._drawDualStrip(ctx, c, v, Ly, { bx0, by0, bw, bh, benchY, colSpot, colFront, colActive, grow, popAt, playing, u });
    } else {
      this._drawSingleStrip(ctx, c, v, Ly, { bx0, by0, bw, bh, benchY, phase, colSpot, colFront, colActive, grow, popAt, playing, u });
    }

    ctx.restore();

    // Status pill at bottom-right or bottom-left inside bench, drawn last (highest z-order).
    const badge = statusBadge(v, Ly.narrow);
    if (badge) {
      const bCol = badge.bad ? c.bad : (badge.good ? colActive : c.bgSurface);
      const a = playing ? clamp01((u - 0.5) / 0.2) : 1;
      const s = playing ? outBack(clamp01((u - 0.5) / 0.24)) : 1;
      const bSize = Ly.narrow ? Math.min(size, 20) : size;
      const bwChip = chipSize(ctx, c, badge.text, bSize).w;
      const bx = Math.min(bx0 + bw - bwChip - 6, Math.max(bx0 + 8, bx0 + bw - bwChip - 8));
      if (a > 0) {
        pill(ctx, c, badge.text, bx, by0 + bh - ch / 2 - 20, { bg: bCol, size: bSize, align: 'left', alpha: a, scale: s });
      }
    }
  }

  /** Single-strip beaker view for start, s1, and s2. */
  _drawSingleStrip(ctx, c, v, Ly, opts) {
    const { P, truth: t, claim: cl, ghost } = v;
    const { bx0, by0, bw, bh, benchY, phase, colSpot, colFront, colActive, grow, popAt } = opts;

    const maxCm = Math.max(P.frontEdge, ghost ? ghost.P.frontEdge : 0, 16) + 2;
    const stripBot = benchY - 10;
    const stripTop = by0 + 18;
    const stripH = Math.max(120, stripBot - stripTop);
    const toY = (cm) => stripBot - (cm / maxCm) * stripH;

    // Layout x-positions: centre cleanly when full-width (setup), else left-pack to leave room for brackets.
    const wideSetup = !v.method && v.solved === 0 && bw > 460;
    const rulerW = Ly.narrow ? 48 : 54;
    const stripW = wideSetup ? 128 : (Ly.narrow ? 72 : 88);
    const beakerPad = wideSetup ? 22 : 14;
    const beakerW = stripW + beakerPad * 2;
    const groupW = rulerW + (wideSetup ? 26 : (Ly.narrow ? 14 : 20)) + beakerW + (wideSetup ? 130 : 0);
    const rulerX = wideSetup ? Math.round(bx0 + (bw - groupW) / 2) : bx0 + 10;
    const stripX = rulerX + rulerW + (wideSetup ? 26 : (Ly.narrow ? 14 : 20)) + (wideSetup ? beakerPad : 0);
    const beakerX = stripX - beakerPad;
    const beakerTop = stripTop + 8;

    // 1. Glass beaker back & shallow solvent pool (below baseline).
    const poolTop = toY(Math.max(0.8, P.base * 0.55));
    drawBeakerBack(ctx, c, beakerX, beakerTop, beakerW, benchY - beakerTop, poolTop);

    // 2. Chromatography paper strip.
    drawPaperStrip(ctx, c, stripX, stripTop, stripW, stripBot - stripTop, toY(P.frontEdge), toY(P.base), colFront);

    // 3. Ghost (original world) dashed markers drawn BEFORE active markers & labels.
    if (ghost) {
      const gSpotY = toY(ghost.P.spotEdge);
      const gFrontY = toY(ghost.P.frontEdge);
      ctx.save();
      ctx.strokeStyle = c.labelMuted;
      ctx.lineWidth = 2.5;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.moveTo(stripX + 4, gFrontY);
      ctx.lineTo(stripX + stripW - 4, gFrontY);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(stripX + stripW / 2, gSpotY, 13, 8, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // 4. Active pencil baseline, blue pigment spot, and solvent front.
    const y0 = toY(0);
    const yBase = toY(P.base);
    const ySpot = toY(P.spotEdge);
    const yFront = toY(P.frontEdge);

    // Pencil baseline (graphite dashed line across strip).
    ctx.save();
    ctx.strokeStyle = alpha(c.label, 0.85);
    ctx.lineWidth = 2.5;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(stripX + 2, yBase);
    ctx.lineTo(stripX + stripW - 2, yBase);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // Small origin dot on baseline.
    ctx.save();
    ctx.beginPath();
    ctx.arc(stripX + stripW / 2, yBase, 3.5, 0, Math.PI * 2);
    ctx.fillStyle = alpha(c.label, 0.55);
    ctx.fill();
    ctx.restore();

    // Blue pigment spot.
    drawPigmentSpot(ctx, c, stripX + stripW / 2, ySpot, colSpot, 1);

    // Glass beaker front rim.
    drawBeakerFront(ctx, c, beakerX, beakerTop, beakerW, benchY - beakerTop);

    // 5. Centimetre ruler on the left.
    const tickStep = maxCm <= 12 ? 2 : maxCm <= 20 ? 3 : 5;
    drawRuler(ctx, c, rulerX, stripTop, rulerW, stripBot - stripTop, maxCm, toY, tickStep, Ly.narrow ? 16 : 15);

    // Callout ticks connecting key heights on ruler to strip.
    const keyHeights = [
      { cm: P.base, label: fmt(P.base), col: c.label },
      { cm: P.spotEdge, label: fmt(P.spotEdge), col: colSpot },
      { cm: P.frontEdge, label: fmt(P.frontEdge), col: colFront },
    ];
    for (const kh of keyHeights) {
      const ky = toY(kh.cm);
      ctx.save();
      ctx.strokeStyle = alpha(kh.col, 0.55);
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(rulerX + rulerW, ky);
      ctx.lineTo(stripX, ky);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // 6. Right-side measurement brackets & hatched error regions.
    const brX = beakerX + beakerW + (Ly.narrow ? 14 : 20);
    const availRight = bx0 + bw - 6;
    const lblSize = Ly.narrow ? 16 : 15;

    // Setup-only (no method run yet and nothing solved): show clean setup markers only (no derived answers!).
    if (!v.method && v.solved === 0) {
      drawTagPill(ctx, c, 'front ' + fmt(P.frontEdge) + ' cm', brX, yFront, availRight, lblSize, colFront);
      drawTagPill(ctx, c, 'spot ' + fmt(P.spotEdge) + ' cm', brX, ySpot, availRight, lblSize, colSpot);
      drawTagPill(ctx, c, 'base ' + fmt(P.base) + ' cm', brX, yBase, availRight, lblSize, c.label);
      return;
    }

    if (phase === 's1') {
      const m = v.method || 'subBaseline';
      if (m === 'subBaseline') {
        const yEnd = yBase + (ySpot - yBase) * grow;
        drawBracket(ctx, c, brX, yBase, yEnd, colActive, false);
        if (grow > 0.6) {
          drawTagPill(ctx, c, 'd = ' + fmt(t.dSpot) + ' cm', brX + 14, (yBase + ySpot) / 2, availRight, lblSize, colActive);
        }
      } else if (m === 'useBottomEdge') {
        // Hatched error band from bottom edge (0) to baseline (P.base).
        const hBarW = 18;
        hatchRect(ctx, c, brX, yBase, hBarW, y0 - yBase, c.bad);
        // Dashed true bracket from base to spot.
        const gk = popAt(0.55);
        if (gk > 0.05) {
          drawBracket(ctx, c, brX + hBarW + 10, yBase, ySpot, c.label, true);
        }
        // Claimed bracket from 0 to spot in red.
        const yEnd = y0 + (ySpot - y0) * grow;
        drawBracket(ctx, c, brX, y0, yEnd, c.bad, false);
        // True value pill drawn LAST, well clear of the bottom status badge.
        if (gk > 0.4) {
          const trueY = Math.min((yBase + ySpot) / 2 - 6, by0 + bh - 64);
          drawTagPill(ctx, c, 'true ' + fmt(t.dSpot) + ' cm', brX + hBarW + 22, trueY, availRight, lblSize, c.label, true);
        }
      } else if (m === 'spotToFrontGap') {
        // Hatched error band between spot and front (the lag gap).
        const hBarW = 18;
        hatchRect(ctx, c, brX, yFront, hBarW, ySpot - yFront, c.bad);
        const gk = popAt(0.55);
        if (gk > 0.05) {
          drawBracket(ctx, c, brX + hBarW + 10, yBase, ySpot, c.label, true);
        }
        const yEnd = ySpot + (yFront - ySpot) * grow;
        drawBracket(ctx, c, brX, ySpot, yEnd, c.bad, false);
        drawTagPill(ctx, c, 'gap ' + fmt(cl.dSpot) + ' cm', brX + hBarW + 22, (ySpot + yFront) / 2, availRight, lblSize, c.bad);
        if (gk > 0.4) {
          drawTagPill(ctx, c, 'true ' + fmt(t.dSpot) + ' cm', brX + hBarW + 22, (yBase + ySpot) / 2, availRight, lblSize, c.label, true);
        }
      }
      Ly.heroX = brX + 10;
      Ly.heroY = (yBase + ySpot) / 2;
      return;
    }

    if (phase === 's2') {
      const m = v.method || 'ratioTrue';
      const xSpotBr = brX;
      const xFrontBr = brX + (Ly.narrow ? 28 : 34);
      // Always show true spot travel bar on inner lane.
      drawBracket(ctx, c, xSpotBr, yBase, ySpot, colSpot, false);

      if (m === 'ratioTrue') {
        const yFEnd = yBase + (yFront - yBase) * grow;
        drawBracket(ctx, c, xFrontBr, yBase, yFEnd, colActive, false);
        drawTagPill(ctx, c, 'df = ' + fmt(t.dFront) + ' cm', xFrontBr + 12, (yBase + yFront) / 2 - 14, availRight, lblSize, colActive);
        drawTagPill(ctx, c, 'ds = ' + fmt(t.dSpot) + ' cm', xFrontBr + 12, (yBase + ySpot) / 2 + 10, availRight, lblSize, colSpot);
      } else if (m === 'divideByFrontEdge') {
        // Hatched error below baseline on solvent bracket.
        hatchRect(ctx, c, xFrontBr, yBase, 16, y0 - yBase, c.bad);
        const gk = popAt(0.55);
        if (gk > 0.05) {
          drawBracket(ctx, c, xFrontBr + 22, yBase, yFront, c.label, true);
        }
        const yFEnd = y0 + (yFront - y0) * grow;
        drawBracket(ctx, c, xFrontBr, y0, yFEnd, c.bad, false);
        drawTagPill(ctx, c, 'raw ' + fmt(P.frontEdge) + ' cm', xFrontBr + 32, (y0 + yFront) / 2 + 12, availRight, lblSize, c.bad);
        if (gk > 0.4) {
          drawTagPill(ctx, c, 'true ' + fmt(t.dFront) + ' cm', xFrontBr + 32, (yBase + yFront) / 2 - 16, availRight, lblSize, c.label, true);
        }
      } else if (m === 'invertRf') {
        // Draw true solvent bracket, plus a hatched red overflow bar above the front showing Rf > 1 is impossible.
        drawBracket(ctx, c, xFrontBr, yBase, yFront, colFront, false);
        const overTop = Math.max(by0 + 8, yFront - 34 * grow);
        hatchRect(ctx, c, xFrontBr - 8, overTop, 22, yFront - overTop, c.bad);
        drawTagPill(ctx, c, 'Rf = ' + fmt(cl.rf) + ' > 1!', xFrontBr + 20, overTop + 14, availRight, lblSize, c.bad);
        const gk = popAt(0.55);
        if (gk > 0.4) {
          drawTagPill(ctx, c, 'true ' + fmt(t.rf), xFrontBr + 20, (yBase + yFront) / 2 + 6, availRight, lblSize, c.label, true);
        }
      }
      Ly.heroX = xFrontBr;
      Ly.heroY = (yBase + yFront) / 2;
    }
  }

  /** Dual-strip comparison view for s3 and end: original strip (left) beside longer strip (right). */
  _drawDualStrip(ctx, c, v, Ly, opts) {
    const { P, truth: t, claim: cl, ghost } = v;
    const { bx0, by0, bw, bh, benchY, colSpot, colFront, colActive, grow, popAt } = opts;

    const m = v.method || 'scaleByRf';
    const maxTravel = Math.max(t.dFront, P.longFrontDist, ghost ? ghost.P.longFrontDist : 0, 20) + 3;
    const stripBot = benchY - 12;
    const stripTop = by0 + 26;
    const baseOffsetPx = 22;
    const travelH = Math.max(100, stripBot - baseOffsetPx - stripTop);
    const yBase = stripBot - baseOffsetPx;
    const toY = (distFromBase) => yBase - (distFromBase / maxTravel) * travelH;

    const stripW = Ly.narrow ? 54 : 68;
    const leftX = bx0 + (Ly.narrow ? 28 : 42);
    const rightX = bx0 + (Ly.narrow ? Math.round(bw * 0.48) : Math.round(bw * 0.45));
    const availRight = bx0 + bw - 6;
    const lblSize = Ly.narrow ? 16 : 15;

    // Strip titles at top.
    ctx.save();
    ctx.font = font(c, 800, 15, true);
    ctx.fillStyle = c.labelMuted;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(Ly.narrow ? 'orig' : 'original strip', leftX + stripW / 2, stripTop - 6);
    ctx.fillText(Ly.narrow ? 'longer' : 'longer strip', rightX + stripW / 2, stripTop - 6);
    ctx.restore();

    // 1. Left strip (original run).
    const yFront1 = toY(t.dFront);
    const ySpot1 = toY(t.dSpot);
    drawPaperStrip(ctx, c, leftX, yFront1 - 14, stripW, stripBot - (yFront1 - 14), yFront1, yBase, colFront);
    drawBaseline(ctx, c, leftX, stripW, yBase);
    drawPigmentSpot(ctx, c, leftX + stripW / 2, ySpot1, colSpot, 0.9);

    // 2. Right strip (longer run).
    const yFront2 = toY(P.longFrontDist);
    const yTrueSpot2 = toY(t.newSpotDist);
    drawPaperStrip(ctx, c, rightX, stripTop, stripW, stripBot - stripTop, yFront2, yBase, colFront);
    drawBaseline(ctx, c, rightX, stripW, yBase);

    // What-if ghost spot on longer strip (drawn BEFORE active spot & labels).
    if (ghost) {
      const gY = toY(ghost.t.newSpotDist);
      ctx.save();
      ctx.strokeStyle = c.labelMuted;
      ctx.lineWidth = 2.5;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.ellipse(rightX + stripW / 2, gY, 13, 8, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // Proportional guide line from original spot to true longer-strip spot.
    if (!v.wrong) {
      ctx.save();
      ctx.strokeStyle = alpha(colActive, 0.45);
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(leftX + stripW, yFront1);
      ctx.lineTo(rightX, yFront2);
      ctx.moveTo(leftX + stripW, ySpot1);
      ctx.lineTo(rightX, yTrueSpot2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    const brX = rightX + stripW + 10;

    if (m === 'scaleByRf') {
      const curSpotY = yBase + (yTrueSpot2 - yBase) * grow;
      drawPigmentSpot(ctx, c, rightX + stripW / 2, curSpotY, colActive, 1);
      drawBracket(ctx, c, brX, yBase, curSpotY, colActive, false);
      drawTagPill(ctx, c, 'front ' + fmt(P.longFrontDist) + ' cm', brX + 10, yFront2, availRight, lblSize, colFront);
      if (grow > 0.6) {
        drawTagPill(ctx, c, 'spot ' + fmt(t.newSpotDist) + ' cm', brX + 10, (yBase + yTrueSpot2) / 2, availRight, lblSize, colActive);
      }
      Ly.heroX = rightX + stripW / 2;
      Ly.heroY = yTrueSpot2;
    } else if (m === 'addFrontIncrease') {
      const yClaim = toY(Math.min(maxTravel - 0.5, cl.newSpotDist));
      const curClaimY = yBase + (yClaim - yBase) * grow;
      // Hatched error band between true spot and claimed spot.
      const hTop = Math.min(yTrueSpot2, curClaimY);
      const hH = Math.abs(curClaimY - yTrueSpot2);
      if (hH > 3) {
        hatchRect(ctx, c, rightX + 6, hTop, stripW - 12, hH, c.bad);
      }
      // Dashed ghost spot at true height.
      const gk = popAt(0.55);
      if (gk > 0.05) {
        ctx.save();
        ctx.strokeStyle = c.label;
        ctx.lineWidth = 2.5;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.ellipse(rightX + stripW / 2, yTrueSpot2, 13, 8, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }
      drawPigmentSpot(ctx, c, rightX + stripW / 2, curClaimY, c.bad, 1);
      drawTagPill(ctx, c, 'claim ' + fmt(cl.newSpotDist) + ' cm', brX + 4, curClaimY - 4, availRight, lblSize, c.bad);
      if (gk > 0.4) {
        drawTagPill(ctx, c, 'true ' + fmt(t.newSpotDist) + ' cm', brX + 4, yTrueSpot2 + 8, availRight, lblSize, c.label, true);
      }
      Ly.heroX = rightX + stripW / 2;
      Ly.heroY = curClaimY;
    } else if (m === 'divideByRf') {
      // Claimed spot shoots far past the solvent front -> clamp to top with hatched overflow cap.
      const overTop = stripTop - 2;
      const curY = yBase + (overTop - yBase) * grow;
      hatchRect(ctx, c, rightX + 6, overTop, stripW - 12, Math.max(14, yFront2 - overTop), c.bad);
      // Dashed ghost spot at true height.
      const gk = popAt(0.55);
      if (gk > 0.05) {
        ctx.save();
        ctx.strokeStyle = c.label;
        ctx.lineWidth = 2.5;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.ellipse(rightX + stripW / 2, yTrueSpot2, 13, 8, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }
      drawPigmentSpot(ctx, c, rightX + stripW / 2, Math.max(overTop + 6, curY), c.bad, 1);
      drawTagPill(ctx, c, fmt(cl.newSpotDist) + ' cm > front!', brX + 4, overTop + 14, availRight, lblSize, c.bad);
      if (gk > 0.4) {
        drawTagPill(ctx, c, 'true ' + fmt(t.newSpotDist) + ' cm', brX + 4, yTrueSpot2, availRight, lblSize, c.label, true);
      }
      Ly.heroX = rightX + stripW / 2;
      Ly.heroY = overTop + 10;
    }
  }

  /** Right working card: rimmed notebook card with 3D numbered step badges. */
  _drawColumn(ctx, c, v, Ly, u) {
    let items = pillsFor(v);
    if (!items.length) return;
    const { x, y: cy0, w: cw, h: chh } = Ly.col;
    const size = Ly.px;
    const lineH = size + 6;
    const gap = 10;
    const tabH = size + 18;
    const accent = v.cmp && !v.cmp.method ? c.s5ink : (v.wrong ? c.bad : c.s2);

    sheet(ctx, c, x, cy0, cw, chh, 16, c.bgSurface);

    // Header tab.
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
    ctx.fillText('working', x + 16, cy0 + tabH / 2);

    const bub = Math.round(size * 0.6);
    const textX = x + 14 + bub * 2 + 8;
    const textW = x + cw - 12 - textX;
    ctx.save();
    ctx.font = font(c, 700, size);
    for (const it of items) {
      it.lines = wrap(ctx, it.t, textW);
      it.h = (it.lines.length - 1) * lineH + size + 14;
    }
    ctx.restore();

    const y0 = cy0 + tabH + 12;
    const lim = cy0 + chh - 12;
    const total = (list) => list.reduce((s, it) => s + it.h + gap, 0) - gap;
    while (items.length > 1 && total(items) > lim - y0) {
      const low = Math.min(...items.map((it) => it.prio));
      let idxDrop = -1;
      for (let j = items.length - 1; j >= 0; j--) if (items[j].prio === low) { idxDrop = j; break; }
      items = items.filter((_, j) => j !== idxDrop);
    }

    let y = y0;
    let num = 0;
    const n = items.length;
    const playing = v.dur > 0 && u < 1;
    items.forEach((it, i) => {
      const a = playing ? clamp01((u - (0.18 + (0.6 * i) / n)) / 0.14) : 1;
      if (it.k !== 'really') num += 1;
      if (a > 0) workLine(ctx, c, it, num, x + 10, y, cw - 20, textX, size, lineH, bub, a);
      y += it.h + gap;
    });
  }

  /** Bottom comparison strip: 3 rimmed metric tiles. */
  _drawBottomStrip(ctx, c, v, Ly, u) {
    const S = Ly.strip;
    const tiles = stripTilesOf(v, Ly.narrow);
    const gap = Ly.narrow ? 10 : 14;
    const tileW = Math.floor((S.w - gap * 2) / 3);
    const tileH = S.h - 8;
    const size = Ly.narrow ? Math.min(Ly.px, 19) : Math.min(Ly.px, 16);
    const valSz = size + 3;
    const playing = v.dur > 0 && u < 1;
    const k = playing ? clamp01((u - 0.35) / 0.3) : 1;

    tiles.forEach((tl, i) => {
      const tx = S.x + i * (tileW + gap);
      const drop = tl.tone === 'bad' ? 3 * k : 0;
      metricTile(ctx, c, tx, S.y + drop, tileW, tileH, tl, size, valSz);
    });
  }
}

/* =========================== Helpers =========================== */

function phaseOf(v) {
  const s = v.method ? v.mstep : v.shown;
  if (s === 's1' || s === 's2') return s;
  if (s === 's3' || s === 'end') return 's3';
  return null;
}

function easeOut(x) { return 1 - Math.pow(1 - x, 3); }

function legendOf(v, c, colSpot, colFront, narrow) {
  const { P, truth: t } = v;
  const ph = phaseOf(v);
  const out = [
    { text: narrow ? 'spot ' + fmt(P.spotEdge) + 'cm' : 'spot ' + fmt(P.spotEdge) + ' cm', col: colSpot },
    { text: narrow ? 'front ' + fmt(P.frontEdge) + 'cm' : 'front ' + fmt(P.frontEdge) + ' cm', col: colFront },
  ];
  if (v.wrong && ph === 's1') out.push({ text: 'true ' + fmt(t.dSpot) + ' cm', col: c.label, outline: true });
  else if (v.wrong && ph === 's2') out.push({ text: 'true Rf = ' + fmt(t.rf), col: c.label, outline: true });
  else if (v.wrong && ph === 's3') out.push({ text: 'true ' + fmt(t.newSpotDist) + ' cm', col: c.label, outline: true });
  if (v.ghost) out.push({ text: narrow ? 'orig' : 'orig (dashed)', col: c.labelMuted, outline: true });
  return out;
}

function statusBadge(v, narrow) {
  const { truth: t, claim: cl, mstep, solved } = v;
  if (!v.method && solved === 0) return { text: narrow ? 'travel = ?' : 'spot travel = ?', good: false, bad: false };
  if (mstep === 's1' || (!v.method && v.shown === 's1')) {
    if (v.wrong) return { text: 'claim ' + fmt(cl.dSpot) + ' cm (off!)', good: false, bad: true };
    return { text: 'spot travel = ' + fmt(t.dSpot) + ' cm', good: true, bad: false };
  }
  if (mstep === 's2' || (!v.method && v.shown === 's2')) {
    if (v.wrong) return { text: 'claim Rf = ' + fmt(cl.rf) + ' (off!)', good: false, bad: true };
    return { text: 'Rf = ' + fmt(t.rf), good: true, bad: false };
  }
  if (v.wrong) return { text: 'claim ' + fmt(cl.newSpotDist) + ' cm (off!)', good: false, bad: true };
  return { text: 'pred. spot = ' + fmt(t.newSpotDist) + ' cm', good: true, bad: false };
}

function stripTilesOf(v, narrow) {
  const { P, truth: t, claim: cl, mstep, solved, changed } = v;
  const chg = changed || {};
  // Setup-only: never leak derived values before a method runs.
  if (!v.method && solved === 0) {
    return [
      { title: narrow ? 'baseline' : 'pencil baseline', val: fmt(P.base) + ' cm', tone: 'base' },
      { title: narrow ? 'spot edge' : 'spot (from edge)', val: fmt(P.spotEdge) + ' cm', tone: chg.spotEdge ? 'cmp' : 'base' },
      { title: narrow ? 'front edge' : 'front (from edge)', val: fmt(P.frontEdge) + ' cm', tone: chg.frontEdge ? 'cmp' : 'base' },
    ];
  }
  if (mstep === 's1' || (!v.method && v.shown === 's1')) {
    const val = v.method ? cl.dSpot : t.dSpot;
    return [
      { title: narrow ? 'baseline' : 'pencil baseline', val: fmt(P.base) + ' cm', tone: 'base' },
      { title: narrow ? 'spot edge' : 'spot (from edge)', val: fmt(P.spotEdge) + ' cm', tone: chg.spotEdge ? 'cmp' : 'base' },
      { title: narrow ? 'spot travel' : 'spot travel (ds)', val: fmt(val) + ' cm', tone: v.wrong ? 'bad' : (chg.spotEdge ? 'cmp' : 'good') },
    ];
  }
  if (mstep === 's2' || (!v.method && v.shown === 's2')) {
    const rfVal = v.method ? cl.rf : t.rf;
    const fVal = v.method === 'divideByFrontEdge' ? P.frontEdge : t.dFront;
    return [
      { title: narrow ? 'spot travel' : 'spot travel (ds)', val: fmt(t.dSpot) + ' cm', tone: chg.spotEdge ? 'cmp' : 'good' },
      { title: narrow ? 'front dist' : 'solvent travel (df)', val: fmt(fVal) + ' cm', tone: v.method === 'divideByFrontEdge' ? 'bad' : (chg.frontEdge ? 'cmp' : 'good') },
      { title: narrow ? 'Rf ratio' : 'retention Rf', val: fmt(rfVal), tone: v.wrong ? 'bad' : ((chg.spotEdge || chg.frontEdge) ? 'cmp' : 'good') },
    ];
  }
  // s3 / end
  const predVal = v.method ? cl.newSpotDist : t.newSpotDist;
  return [
    { title: narrow ? 'constant Rf' : 'retention Rf', val: fmt(t.rf), tone: (chg.spotEdge || chg.frontEdge) ? 'cmp' : 'good' },
    { title: narrow ? 'long front' : 'long-strip front', val: fmt(P.longFrontDist) + ' cm', tone: chg.longFrontDist ? 'cmp' : 'base' },
    { title: narrow ? 'pred. spot' : 'predicted spot', val: fmt(predVal) + ' cm', tone: v.wrong ? 'bad' : ((chg.spotEdge || chg.frontEdge || chg.longFrontDist) ? 'cmp' : 'good') },
  ];
}

function sheet(ctx, c, x, y, w, h, r, fill) {
  ctx.save();
  rr(ctx, x, y + 5, w, h, r);
  ctx.fillStyle = mix(fill, c.stroke, 0.55);
  ctx.fill();
  rr(ctx, x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = mix(fill, c.stroke, 0.85);
  ctx.stroke();
  ctx.strokeStyle = alpha(lighten(fill, 0.6), 0.7);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(x + r + 2, y + r + 2, r - 4, Math.PI * 1.05, Math.PI * 1.5);
  ctx.lineTo(x + Math.min(w * 0.3, 120), y + 6);
  ctx.stroke();
  ctx.restore();
}

/** Strictly clipped diagonal hatch region; ALWAYS resets path before restore(). */
function hatchRect(ctx, c, x, y, w, h, col) {
  if (w < 1 || h < 1) return;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.fillStyle = alpha(col, 0.18);
  ctx.fill();
  ctx.clip();
  ctx.strokeStyle = alpha(col, 0.65);
  ctx.lineWidth = 2;
  const step = 9;
  ctx.beginPath();
  for (let d = -h; d < w + h; d += step) {
    ctx.moveTo(x + d, y);
    ctx.lineTo(x + d - h, y + h);
  }
  ctx.stroke();
  ctx.beginPath();
  ctx.restore();

  // Re-trace crisp border cleanly after restore.
  ctx.save();
  ctx.strokeStyle = col;
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
  ctx.restore();
}

function drawBeakerBack(ctx, c, x, y, w, h, poolTop) {
  ctx.save();
  // Glass body tint.
  rr(ctx, x, y, w, h, 8);
  ctx.fillStyle = alpha(c.bgSurface, 0.45);
  ctx.fill();
  // Solvent pool at bottom of beaker.
  const poolH = Math.max(8, y + h - poolTop);
  ctx.save();
  rr(ctx, x + 2, y + 2, w - 4, h - 4, 6);
  ctx.clip();
  ctx.fillStyle = alpha(c.s2, 0.22);
  ctx.fillRect(x, poolTop, w, poolH);
  ctx.strokeStyle = alpha(c.s2, 0.6);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, poolTop);
  ctx.lineTo(x + w, poolTop);
  ctx.stroke();
  ctx.restore();
  ctx.restore();
}

function drawBeakerFront(ctx, c, x, y, w, h) {
  ctx.save();
  ctx.strokeStyle = alpha(c.stroke, 0.8);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 4, y);
  ctx.lineTo(x, y + 5);
  ctx.lineTo(x, y + h - 6);
  ctx.quadraticCurveTo(x, y + h, x + 8, y + h);
  ctx.lineTo(x + w - 8, y + h);
  ctx.quadraticCurveTo(x + w, y + h, x + w, y + h - 6);
  ctx.lineTo(x + w, y + 5);
  ctx.lineTo(x + w + 4, y);
  ctx.stroke();
  ctx.restore();
}

function drawPaperStrip(ctx, c, x, y, w, h, yFront, yBase, colFront) {
  ctx.save();
  // Strip shadow lip.
  rr(ctx, x + 2, y + 2, w, h, 3);
  ctx.fillStyle = alpha(c.stroke, 0.22);
  ctx.fill();
  // Paper body.
  rr(ctx, x, y, w, h, 3);
  ctx.fillStyle = c.bgSurface;
  ctx.fill();
  // Wet solvent region up to solvent front.
  ctx.save();
  rr(ctx, x, y, w, h, 3);
  ctx.clip();
  ctx.fillStyle = alpha(colFront, 0.14);
  ctx.fillRect(x, yFront, w, y + h - yFront);
  // Wavy solvent front line.
  ctx.strokeStyle = colFront;
  ctx.lineWidth = 3;
  ctx.beginPath();
  const segs = 6;
  for (let i = 0; i <= segs; i++) {
    const px = x + (w * i) / segs;
    const py = yFront + (i % 2 === 0 ? -1.5 : 1.5);
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.stroke();
  ctx.restore();
  // Paper outline.
  rr(ctx, x, y, w, h, 3);
  ctx.strokeStyle = mix(c.bgSurface, c.stroke, 0.8);
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

function drawBaseline(ctx, c, x, w, yBase) {
  ctx.save();
  ctx.strokeStyle = alpha(c.label, 0.85);
  ctx.lineWidth = 2.5;
  ctx.setLineDash([5, 4]);
  ctx.beginPath();
  ctx.moveTo(x + 2, yBase);
  ctx.lineTo(x + w - 2, yBase);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

function drawPigmentSpot(ctx, c, cx, cy, col, sc) {
  if (sc <= 0.05) return;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(sc, sc);
  // Soft halo.
  ctx.beginPath();
  ctx.ellipse(0, 0, 15, 9, 0, 0, Math.PI * 2);
  ctx.fillStyle = alpha(col, 0.25);
  ctx.fill();
  // Main dye spot.
  ctx.beginPath();
  ctx.ellipse(0, 0, 11, 6.5, 0, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = darken(col, 0.3);
  ctx.stroke();
  // Specular highlight.
  ctx.beginPath();
  ctx.ellipse(-3, -2, 3.5, 1.8, -0.2, 0, Math.PI * 2);
  ctx.fillStyle = alpha(lighten(col, 0.65), 0.8);
  ctx.fill();
  ctx.restore();
}

function drawRuler(ctx, c, x, y, w, h, maxCm, toY, step, fontSize) {
  ctx.save();
  rr(ctx, x, y, w, h, 5);
  ctx.fillStyle = mix(c.bgSurface, c.stroke, 0.12);
  ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.7);
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.font = font(c, 700, fontSize, true);
  ctx.fillStyle = c.label;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';

  let lastLabelY = Infinity;
  for (let cm = 0; cm <= maxCm; cm += step) {
    const ty = toY(cm);
    if (ty < y + 6 || ty > y + h - 4) continue;
    ctx.strokeStyle = alpha(c.label, 0.7);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + w - 10, ty);
    ctx.lineTo(x + w, ty);
    ctx.stroke();
    if (Math.abs(lastLabelY - ty) >= fontSize + 5) {
      ctx.fillText(String(cm), x + w - 13, ty + 1);
      lastLabelY = ty;
    }
  }
  ctx.font = font(c, 700, Math.max(14, fontSize - 1), true);
  ctx.fillStyle = c.labelMuted;
  ctx.textAlign = 'center';
  ctx.fillText('cm', x + w / 2, y + 12);
  ctx.restore();
}

function drawBracket(ctx, c, x, y1, y2, col, dashed) {
  ctx.save();
  ctx.strokeStyle = col;
  ctx.lineWidth = dashed ? 2.5 : 3.5;
  ctx.lineCap = 'round';
  if (dashed) ctx.setLineDash([6, 4]);
  ctx.beginPath();
  ctx.moveTo(x - 5, y1);
  ctx.lineTo(x + 4, y1);
  ctx.moveTo(x, y1);
  ctx.lineTo(x, y2);
  ctx.moveTo(x - 5, y2);
  ctx.lineTo(x + 4, y2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

/** Solid-backed overlay pill, right-clamped strictly inside availRight. */
function drawTagPill(ctx, c, text, x, y, availRight, size, col, dashed) {
  ctx.save();
  ctx.font = font(c, 800, size);
  const tw = ctx.measureText(text).width;
  const padX = 8;
  const pw = tw + padX * 2;
  const ph = size + 10;
  const px = Math.min(x, availRight - pw);
  const py = y - ph / 2;
  rr(ctx, px, py, pw, ph, ph / 2);
  ctx.fillStyle = alpha(c.bgSurface, 0.94);
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = col;
  if (dashed) ctx.setLineDash([5, 3]);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = dashed ? c.label : col;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, px + pw / 2, py + ph / 2 + 1);
  ctx.restore();
}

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

function workLine(ctx, c, it, num, x, y, w, textX, size, lineH, bub, a) {
  const kc = { s1: c.s1, s2: c.s2, lawn: c.s2, bad: c.bad, muted: c.stroke, cmp: c.s5ink }[it.k] || c.stroke;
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
  const bx = x + 4 + bub;
  const by = y + 7 + size / 2;
  if (it.k === 'really') {
    ctx.setLineDash([5, 4]);
    ctx.lineWidth = 2;
    ctx.strokeStyle = c.label;
    ctx.beginPath();
    ctx.arc(bx, by, bub - 2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  } else {
    ctx.beginPath();
    ctx.arc(bx, by + 3, bub, 0, Math.PI * 2);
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

function metricTile(ctx, c, x, y, w, h, tl, size, valSz) {
  const base = tl.tone === 'bad' ? c.bad : tl.tone === 'good' ? c.s2 : tl.tone === 'cmp' ? c.s5ink : null;
  const fill = base ? mix(c.bgSurface, base, 0.2) : c.raised;
  const rim = base ? darken(base, 0.1) : c.stroke;
  const bh = h - 6;
  ctx.save();
  rr(ctx, x, y + 6, w, bh, 12);
  ctx.fillStyle = mix(fill, rim, 0.6);
  ctx.fill();
  rr(ctx, x, y, w, bh, 12);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = rim;
  ctx.stroke();
  ctx.strokeStyle = alpha(lighten(fill, 0.6), 0.8);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x + 12, y + 5);
  ctx.lineTo(x + w * 0.35, y + 5);
  ctx.stroke();

  ctx.font = font(c, 700, Math.max(14, size - 1));
  ctx.fillStyle = c.labelMuted;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(tl.title, x + w / 2, y + bh * 0.3);

  ctx.font = font(c, 800, valSz, true);
  ctx.fillStyle = tl.tone === 'cmp' ? c.s5ink : (tl.tone === 'bad' ? c.bad : c.label);
  ctx.fillText(tl.val, x + w / 2, y + bh * 0.68);
  ctx.restore();
}

function pillsFor(v) {
  const { P, truth: t, claim: cl, draw: dr } = v;
  const out = [];
  const add = (text, k, prio = 2) => out.push({ t: text, k, prio });

  if (v.cmp && !v.cmp.method && v.shown === 'end') {
    add('what if: ds = ' + fmt(t.dSpot) + ' cm, Rf = ' + fmt(t.rf), 'cmp', 9);
    add('what if: pred. = ' + fmt(t.newSpotDist) + ' cm', 'cmp', 9);
  }

  switch (dr) {
    case 'subBaseline':
      add('spot from edge: ' + fmt(P.spotEdge) + ' cm', 's1');
      add('subtract baseline: ' + fmt(P.spotEdge) + MINUS + fmt(P.base) + ' = ' + fmt(t.dSpot) + ' cm', 'lawn', 3);
      break;
    case 'useBottomEdge':
      add('read from paper edge: ' + fmt(cl.dSpot) + ' cm', 'bad');
      add('includes ' + fmt(P.base) + ' cm below baseline', 'bad');
      add('really ' + fmt(P.spotEdge) + MINUS + fmt(P.base) + ' = ' + fmt(t.dSpot) + ' cm', 'really', 1);
      break;
    case 'spotToFrontGap':
      add('front minus spot: ' + fmt(P.frontEdge) + MINUS + fmt(P.spotEdge) + ' = ' + fmt(cl.dSpot) + ' cm', 'bad');
      add('that is the lag behind the front', 'bad');
      add('really ' + fmt(P.spotEdge) + MINUS + fmt(P.base) + ' = ' + fmt(t.dSpot) + ' cm', 'really', 1);
      break;
    case 'ratioTrue':
      add('front travel: ' + fmt(P.frontEdge) + MINUS + fmt(P.base) + ' = ' + fmt(t.dFront) + ' cm', 'muted');
      add('Rf = ' + fmt(t.dSpot) + DIV + fmt(t.dFront) + ' = ' + fmt(t.rf), 'lawn', 3);
      break;
    case 'invertRf':
      add('front travel: ' + fmt(P.frontEdge) + MINUS + fmt(P.base) + ' = ' + fmt(t.dFront) + ' cm', 'muted');
      add('inverted: ' + fmt(t.dFront) + DIV + fmt(t.dSpot) + ' = ' + fmt(cl.rf) + ' > 1', 'bad');
      add('really ' + fmt(t.dSpot) + DIV + fmt(t.dFront) + ' = ' + fmt(t.rf), 'really', 1);
      break;
    case 'divideByFrontEdge':
      add('used raw front: ' + fmt(P.frontEdge) + ' cm', 'bad');
      add('Rf = ' + fmt(t.dSpot) + DIV + fmt(P.frontEdge) + ' = ' + fmt(cl.rf), 'bad');
      add('really divide by ' + fmt(t.dFront) + ': Rf = ' + fmt(t.rf), 'really', 1);
      break;
    case 'scaleByRf':
      add('keep Rf = ' + fmt(t.rf) + ' constant', 's1');
      add('spot = ' + fmt(t.rf) + TIMES + fmt(P.longFrontDist) + ' = ' + fmt(t.newSpotDist) + ' cm', 'lawn', 3);
      break;
    case 'addFrontIncrease':
      add('extra front: ' + fmt(P.longFrontDist) + MINUS + fmt(t.dFront) + ' = ' + fmt(t.frontExtra) + ' cm', 'bad');
      add('add directly: ' + fmt(t.dSpot) + ' + ' + fmt(t.frontExtra) + ' = ' + fmt(cl.newSpotDist) + ' cm', 'bad');
      add('really ' + fmt(t.rf) + TIMES + fmt(P.longFrontDist) + ' = ' + fmt(t.newSpotDist) + ' cm', 'really', 1);
      break;
    case 'divideByRf':
      add('divide: ' + fmt(P.longFrontDist) + DIV + fmt(t.rf) + ' = ' + fmt(cl.newSpotDist) + ' cm', 'bad');
      add('overshoots the ' + fmt(P.longFrontDist) + ' cm front', 'bad');
      add('really multiply: ' + fmt(t.newSpotDist) + ' cm', 'really', 1);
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

function worldOf(params) {
  const P = { ...ChromatoRfScene.PARAMS };
  if (isObj(params)) {
    for (const k of Object.keys(ChromatoRfScene.PARAMS)) {
      if (Number.isFinite(Number(params[k]))) P[k] = Number(params[k]);
    }
  }
  return P;
}

function safe(p) { try { return ChromatoRfScene.outcome(p); } catch (e) { return null; } }
const idx = (s) => STEPS.indexOf(s);

function buildView(S) {
  const st = isObj(S) ? S : {};
  let P = worldOf(st.params);
  let truth = safe(P);
  if (!truth) { P = worldOf(null); truth = safe(P); }
  const upTo = STEPS.includes(st.upTo) ? st.upTo : 'start';
  const method = isObj(st.run) && ChromatoRfScene.METHODS[st.run.method] ? st.run.method : null;
  const mstep = method ? ChromatoRfScene.METHODS[method].step : null;
  const shown = mstep || ({ start: null, s1: null, s2: 's1', s3: 's2', end: 'end' })[upTo];
  const solved = Math.max(0, method ? Math.min(idx(upTo) - 1, idx(mstep) - 1) : idx(upTo) - 1);
  const draw = method || (shown ? RIGHT[shown] : null);
  const wrong = !!method && !['subBaseline', 'ratioTrue', 'scaleByRf'].includes(method);

  let cmp = null;
  let ghost = null;
  const changed = {};
  const cs = isObj(st.compare) ? st.compare : null;
  const cstep = shown || 's1';
  if (cs && ChromatoRfScene.METHODS[cs.method]) {
    const cl = safe({ ...P, method: cs.method });
    if (cl) cmp = { method: cs.method, P, t: cl, step: ChromatoRfScene.METHODS[cs.method].step };
  } else if (cs && isObj(cs.params)) {
    const Pc = worldOf({ ...P, ...cs.params });
    const tc = safe(Pc);
    if (tc) {
      ghost = { P, t: truth };
      for (const k of Object.keys(Pc)) if (Pc[k] !== P[k]) changed[k] = true;
      P = Pc;
      truth = tc;
      cmp = { method: null, P: Pc, t: tc, step: cstep };
    }
  }
  const claim = method ? safe({ ...P, method }) || truth : truth;
  const dur = method ? 1.4 : 0;
  return { P, truth, upTo, method, mstep, shown, solved, draw, claim, wrong, cmp, ghost, changed, dur };
}
