/**
 * GravityRatioScene - q-l07-p01, the probe and its gauge, up and down (L07 decision problem, gravitation-frames).
 * Earth of radius R km with surface gravity g. A probe with a gravity gauge is lifted h km above the surface
 * (step s1), lowered d km below it (s2), and the depth where the gauge reads the s1 value again is found (s3).
 * The decision-problem@1 plugin drives it by a plain state: applyState({ params, upTo, run, compare, play }).
 *   shaft (left)    Earth to scale (100 km per px) on a vertical shaft through its centre; the probe up (s1),
 *                   the probe down (s2) and the twin probe (s3); dimension ticks with the given pills h and d.
 *   gauge (middle)  0 .. g in m/s2, to scale. The shown method's reading fills it (a reading past g runs over
 *                   the top, hatched). The true reading is a dashed tick when the method is wrong.
 *   column (right)  the working of the method being played: one pill per number the sheet names, the claim's
 *                   reading as the last pill, an outlined "really" pill when the method is wrong.
 * No method: the setup of the open step only (givens, earlier steps' answers, gauge blank for the open step).
 * A step never shows a later step's answer. Answer form (final world, upTo s1, no run): givens only.
 * compare (what-if): that world BECOMES the drawn world, its changed pills in --sim-series-5-ink; the given
 * world is only a dashed outline (probe place, gauge tick), no numbers.
 * Structure after examples/decision-problem PathGardenScene (P-140).
 */
import { SimScene } from 'simulations/base/kit/SimScene.js';
import { drawBackdrop, pill, chipSize, rr, font, alpha, inkOn, darken, clamp01, inOutSine, lerp } from 'simulations/base/kit/SimLook.js';
import { reducedMotion } from 'simulations/base/kit/SimAnim.js';
import { stateKey, emitState } from 'simulations/base/SceneWorlds.js';

const SQ = String.fromCharCode(178);
const TIMES = ' ' + String.fromCharCode(215) + ' ';
const MINUS = ' ' + String.fromCharCode(8722) + ' ';
const DIV = ' ' + String.fromCharCode(247) + ' ';
const NEG = String.fromCharCode(8722);          // a negative number's sign
const NB = String.fromCharCode(160);                 // no-break space between a number and its unit
const MS2 = NB + 'm/s' + SQ;
const KM = NB + 'km';
const SQRT = String.fromCharCode(8730);
const STEPS = ['start', 's1', 's2', 's3', 'end'];
const RIGHT = { s1: 'inverseSquare', s2: 'linearInside', s3: 'solveLinear', end: 'solveLinear' };

const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
const r4 = (x) => (typeof x === 'number' && Number.isFinite(x) ? Math.round(x * 1e4) / 1e4 : x);
/** Pill number format: up to 4 decimals, trailing zeros dropped. */
const fmt = (x) => { const r = Math.round(Number(x) * 1e4) / 1e4; return String(Object.is(r, -0) ? 0 : r); };
const num = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null);

export class GravityRatioScene extends SimScene {
  static WIDTH = 680;
  static HEIGHT = 520;
  static CONTINUOUS = false;
  static BEAT_STEP_MAP = [[{ idx: 0, dwellMs: null }]];
  static DRAGGABLE = false;
  static NOTE_STAGE = -1;
  static CONTROLS = [];
  static ARIA_LABEL = 'Earth drawn as a disc with a vertical shaft through its centre, to scale. A small probe with a gravity gauge sits above the surface on the shaft, and a second probe sits below the surface. The given height and depth are marked beside the shaft. A tall gauge beside Earth shows the pull in metres per second squared from zero at the bottom to its surface value at the top. The method you pick moves the probe and fills the gauge; a wrong method shows a dashed tick with the real reading. A reading larger than the surface value runs over the top of the gauge. On the right, the working of the chosen method appears as pills, one per number. A what-if choice moves the probe to the new distance and outlines the first place with a dashed circle.';

  static METHODS = {
    linearAbove: { step: 's1' }, inverseSquare: { step: 's1' }, ratioOnce: { step: 's1' }, shellCancel: { step: 's1' },
    inverseSquareBelow: { step: 's2' }, ratioOnceBelow: { step: 's2' }, linearInside: { step: 's2' },
    solveLinear: { step: 's3' }, sameDistance: { step: 's3' }, solveInverseSquare: { step: 's3' },
  };

  static PARAMS = { R: 6400, g: 9.8, h: 1600, d: 1600 };

  static UNITS = { rTop: 'km', gAbove: 'm/s^2', target: 'm/s^2', dLeft: 'km', rLeft: 'km', gBelow: 'm/s^2', dTwin: 'km', gAtClaim: 'm/s^2', rMinus: 'km' };

  static LABELS = {
    gAbove: 'reading at the height', gBelow: 'reading at the depth', dTwin: 'depth with the same reading', ratio: 'distance ratio', factor: 'fraction of g',
  };

  /**
   * Pure. No method: the true world. method: what that method claims (same keys; keys the method does not
   * touch copy the truth). from: { gAbove } runs step s3 from the learner's (a) (ECF). Regime keys are true or
   * null: hasBelow (d <= R), inGround (d < R), atCentre (d = R), hWithinR (h <= R), hasTwin. gBelow, rLeft and
   * belowFactor are null beyond the centre (no value, never 0). shellCancel: { dead }.
   */
  static outcome(params = {}) {
    const p = { ...GravityRatioScene.PARAMS, ...(params || {}) };
    const method = typeof p.method === 'string' ? p.method : null;
    const from = isObj(p.from) ? p.from : {};
    const n = (k) => {
      const v = Number(p[k]);
      if (!Number.isFinite(v)) throw new Error('gravity ratio outcome: param ' + k + ' is not a number');
      return v;
    };
    const R = n('R'), g = n('g'), h = n('h'), d = n('d');
    if (!(R > 0) || !(g > 0) || h < 0 || d < 0) throw new Error('gravity ratio outcome: R and g must be positive, h and d not negative');
    if (method && !GravityRatioScene.METHODS[method]) throw new Error('gravity ratio outcome: unknown method ' + method);
    const fin = (k) => (from[k] !== null && from[k] !== '' && from[k] !== undefined && Number.isFinite(Number(from[k])) ? Number(from[k]) : null);

    const t = {};
    t.rTop = R + h; t.ratio = R / t.rTop; t.hFrac = h / R;
    t.gAbove = g * t.ratio * t.ratio;
    const fg = fin('gAbove');
    t.target = fg != null ? fg : t.gAbove;
    t.factor = t.target / g;
    t.dFrac = d / R; t.dLeft = R - d;
    const hasBelow = d <= R;
    t.hasBelow = hasBelow ? true : null;
    t.inGround = d < R ? true : null;
    t.atCentre = d === R ? true : null;
    t.hWithinR = h <= R ? true : null;
    t.rLeft = hasBelow ? t.dLeft : null;
    t.belowFactor = hasBelow ? 1 - t.dFrac : null;
    t.gBelow = hasBelow ? g * (1 - t.dFrac) : null;
    t.ratioLeft = t.inGround ? R / t.rLeft : null;      // the distance ratio the s2 traps use
    const f = t.factor;
    t.hasTwin = f >= 0 && f <= 1 ? true : null;
    t.twinFrac = 1 - f;
    t.dTwin = t.hasTwin ? R * (1 - f) : null;
    t.gAtClaim = t.hasTwin ? t.target : null;           // the gauge at the twin depth: the target, by construction
    t.rootFrac = f > 0 ? Math.sqrt(f) : null;           // the s3 height-rule route: R / sqrt(f) = R + h
    t.rMinus = t.rootFrac != null ? R / t.rootFrac : null;

    const c = { ...t };
    if (method === 'linearAbove') { c.factor = 1 - t.hFrac; c.gAbove = g * c.factor; }
    else if (method === 'ratioOnce') { c.factor = t.ratio; c.gAbove = g * t.ratio; }
    else if (method === 'shellCancel') return { dead: 'noShellOutside' };
    else if (method === 'inverseSquareBelow' || method === 'ratioOnceBelow') {
      if (t.inGround) {
        // each step of the trap's working is found from the ROUNDED step before it, so the sheet's chain of
        // displayed numbers multiplies out exactly (9.8 x 1.7778 = 17.4224)
        c.ratioLeft = r4(R / t.rLeft);
        c.factor = r4(method === 'inverseSquareBelow' ? c.ratioLeft * c.ratioLeft : c.ratioLeft);
        c.gBelow = r4(g * c.factor);
      } else { c.ratioLeft = null; c.factor = null; c.gBelow = null; }
    }
    else if (method === 'sameDistance') { c.dTwin = h; c.twinFrac = t.hFrac; c.gAtClaim = t.hWithinR ? g * (1 - t.hFrac) : null; }
    else if (method === 'solveInverseSquare') { c.rMinus = t.rootFrac != null ? R / t.rootFrac : null; c.dTwin = c.rMinus != null ? R - c.rMinus : null; }
    if (method === 'linearAbove' || method === 'ratioOnce') {
      // the method's own twin of its own (a): consistent with the claim (not drawn, not in the sheet)
      c.target = c.gAbove; c.hasTwin = c.factor >= 0 && c.factor <= 1 ? true : null; c.twinFrac = 1 - c.factor; c.dTwin = c.hasTwin ? R * (1 - c.factor) : null;
    }
    const out = {};
    for (const k of Object.keys(c)) out[k] = r4(c[k]);
    return out;
  }

  constructor(container, config) {
    super(container, config);
    this._grView = buildView(null);
    this._grT = this._grView.dur;
    this._grKey = null;
    this._grSent = true;
    this._grLay = null;
  }

  /** Deterministic: the frame after applyState(S) depends on S only. */
  applyState(state) {
    const v = buildView(state);
    this._grView = v;
    const play = !!state?.play && !reducedMotion() && v.dur > 0;
    this._grT = play ? 0 : v.dur;
    this._grKey = stateKey(state || {});
    this._grSent = false;
    if (!play) this._grSettle();
    this.animateFor?.(play ? v.dur * 1000 + 600 : 400);
  }

  busy() { return !!this._grView && this._grT < this._grView.dur; }

  /** The shown step's probe (else Earth's centre), in scene units, for the plugin's celebrate ring. */
  heroPoint() {
    const l = this._grLay;
    if (l && l.hero) return l.hero;
    return { x: 150, y: 396 };
  }

  update(d) {
    if (!this._grView || this._grT >= this._grView.dur) return;
    this._grT = Math.min(this._grView.dur, this._grT + d);
    if (this._grT >= this._grView.dur) this._grSettle();
  }

  _grSettle() {
    if (this._grSent || this._grKey == null) return;
    this._grSent = true;
    emitState(this, this._grKey);
  }

  // -- layout ------------------------------------------------------------------------------

  /** Layout for this screen: landscape (1280) or narrow (portrait / phone, the 680 frame shown at about 390). */
  _grLayout(v) {
    const shownW = this._canvas?.clientWidth || 680;
    const narrow = !!this.portrait || shownW < 460;
    // scene px so the SHOWN text is >= 13 px: 13.5 x 680 / shown width; labels and pills never under
    // 13 px shown either (the clamps can pull px - 1 / px - 2 under the floor at in-between widths)
    const need = Math.ceil((13.5 * 680) / Math.max(200, shownW));
    const labFloor = Math.ceil((13 * 680) / Math.max(200, shownW));
    if (narrow) {
      const px = Math.min(30, Math.max(24, need));
      return { narrow, px, lab: Math.max(px - 1, labFloor), labFloor, ax: 104, cy: 396, rp: 64, kP: 0.01, tickX: 118, pillX: 126, tagX: 234,
        gauge: { x: 296, w: 30, y0: 470, kG: 39 }, col: { x: 340, w: 332, y0: 84, rowH: px + 16 } };
    }
    const px = Math.min(22, Math.max(16, need));
    return { narrow, px, lab: Math.max(px - 1, labFloor), labFloor, ax: 150, cy: 396, rp: 64, kP: 0.01, tickX: 166, pillX: 174, tagX: 280,
      gauge: { x: 318, w: 34, y0: 470, kG: 39 }, col: { x: 392, w: 276, y0: 64, rowH: px + 16 } };
  }

  draw(ctx, c) {
    const v = this._grView;
    const u = v.dur > 0 ? Math.min(1, this._grT / v.dur) : 1;
    const Ly = this._grLayout(v);
    this._grLay = Ly;
    drawBackdrop(ctx, c, 'dots');
    this._grShaft(ctx, c, v, Ly, u);
    this._grGauge(ctx, c, v, Ly, u);
    this._grColumn(ctx, c, v, Ly, u);
  }

  // -- shaft: Earth, probes, given pills -----------------------------------------------------

  /** Earth on its shaft, the probes of the steps shown so far (the shown step's probe follows its method). */
  _grShaft(ctx, c, v, Ly, u) {
    const { P, truth: t, claim: cl } = v;
    const { ax, cy, rp, kP, tickX, pillX, tagX, px, lab } = Ly;
    const surfY = cy - rp;
    const ease = inOutSine(clamp01(u / 0.45));
    const given = (k, base) => (v.changed && v.changed[k] ? c.s5ink : base);
    // the shaft through the centre, the surface line, the centre dot
    ctx.lineWidth = 2; ctx.strokeStyle = alpha(c.label, 0.3); ctx.setLineDash([5, 5]);
    ctx.beginPath(); ctx.moveTo(ax, 36); ctx.lineTo(ax, cy + rp + 10); ctx.stroke();
    ctx.setLineDash([]);
    // Earth: disc, crust, the mine shaft inside it
    ctx.beginPath(); ctx.arc(ax, cy, rp, 0, Math.PI * 2);
    ctx.fillStyle = alpha(c.s1, 0.22); ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = c.s1ink; ctx.stroke();
    ctx.save();
    ctx.beginPath(); ctx.arc(ax, cy, rp, 0, Math.PI * 2); ctx.clip();
    ctx.fillStyle = alpha(c.bgDeep, 0.35); ctx.fillRect(ax - 3, surfY, 6, rp);
    ctx.restore();
    ctx.lineWidth = 2; ctx.strokeStyle = alpha(c.label, 0.55);
    ctx.beginPath(); ctx.moveTo(ax - 26, surfY); ctx.lineTo(ax + 26, surfY); ctx.stroke();
    ctx.beginPath(); ctx.arc(ax, cy, 3.5, 0, Math.PI * 2); ctx.fillStyle = c.label; ctx.fill();
    ctx.font = font(c, 700, lab); ctx.textBaseline = 'middle';
    ctx.fillStyle = c.label; ctx.textAlign = 'right';
    ctx.fillText('surface', Ly.narrow ? ax - 6 : ax - 32, Ly.narrow ? surfY - 13 : surfY - 1);
    ctx.fillText('centre', Ly.narrow ? ax - 10 : ax - 12, cy + 14);
    // step s1: the probe above the surface (setup of s1: at the given height, no reading yet)
    // the up probe with its given h is the setup of s1 (always); the down probe from s2 on; the twin probe only
    // once s3 is solved or its method plays (it is s3's answer)
    const at = idx(v.upTo);
    const showDown = at >= 2 || v.mstep === 's2' || v.mstep === 's3';
    const showTwin = at >= 4 || v.mstep === 's3';
    const hero = {};
    {
      const hPx = P.h * kP;
      const yProbe = surfY - hPx * (v.mstep === 's1' ? ease : 1);
      this._grBracket(ctx, c, tickX, surfY, surfY - hPx, v.changed.h ? c.s5ink : c.s1ink);
      // narrow: a tall lever h puts the pill low and wide - right-align it clear of the gauge and keep it
      // below the column's rows (they reach further left than the column at this width)
      const hLab = 'h = ' + fmt(P.h) + KM;
      // narrow: right-align the (wide) given pill at 288 so it clears the gauge, and keep it below
      // the column's rows (they reach further left than the column at this width)
      const hx = Ly.narrow ? 288 : pillX;
      const hy = Ly.narrow ? Math.max(Math.min(surfY - hPx / 2, surfY - 24), 220) : Math.min(surfY - hPx / 2, surfY - 24);
      pill(ctx, c, hLab, hx, hy, { bg: given('h', c.s1), size: lab, align: Ly.narrow ? 'right' : 'left' });
      this._grProbe(ctx, c, ax, yProbe, c.s7, 1);
      hero.s1 = { x: ax, y: yProbe };
      // solveInverseSquare (s3) sends its "twin" back up: a hollow probe beside the up probe
      if (v.mstep === 's3' && v.method === 'solveInverseSquare' && cl.dTwin != null && cl.dTwin < 0) {
        const up = surfY + cl.dTwin * kP;
        const yy = lerp(surfY, up, ease);
        this._grProbe(ctx, c, ax - 22, yy, c.s3, 0.9, true);
        pill(ctx, c, NEG + fmt(-cl.dTwin) + KM + ' up', tagX, Math.min(yy, surfY - hPx) - (Ly.narrow ? 58 : 44), { bg: c.bad, size: lab, align: 'right', alpha: u >= 0.45 ? 1 : 0 });
        hero.s3 = { x: ax - 22, y: yy };
      }
    }
    // step s2: the probe below the surface
    if (showDown) {
      const dPx = P.d * kP;
      const yProbe = surfY + dPx * (v.mstep === 's2' ? ease : 1);
      const beyond = !t.hasBelow;
      if (v.mstep === 's2' && v.method !== 'linearInside') {
        // the trap's picture: a smaller Earth of radius R - d (dashed), as if the probe stood outside it
        if (t.inGround) {
          const rr2 = t.rLeft * kP * ease;
          ctx.save(); ctx.lineWidth = 2; ctx.setLineDash([6, 5]); ctx.strokeStyle = c.bad;
          ctx.beginPath(); ctx.arc(ax, cy, Math.max(2, rr2), 0, Math.PI * 2); ctx.stroke(); ctx.restore();
          ctx.font = font(c, 700, lab); ctx.fillStyle = c.bad; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText('smaller Earth', ax, cy + rp + 14);
        }
      } else {
        // the sphere of rock beneath the probe that still pulls
        const rr2 = (t.hasBelow ? t.rLeft : rp) * kP * (v.mstep === 's2' ? ease : 1);
        ctx.beginPath(); ctx.arc(ax, cy, Math.max(0, rr2), 0, Math.PI * 2);
        ctx.fillStyle = alpha(c.s3, 0.42); ctx.fill();
        ctx.lineWidth = 2; ctx.strokeStyle = darken(c.s3, 0.2); ctx.stroke();
      }
      this._grBracket(ctx, c, tickX, surfY, surfY + dPx, v.changed.d ? c.s5ink : c.s2ink);
      pill(ctx, c, 'd = ' + fmt(P.d) + KM, pillX, Math.max(surfY + dPx / 2, surfY + 26), { bg: given('d', c.s2), size: lab, align: 'left' });
      this._grProbe(ctx, c, ax, yProbe, beyond ? c.labelMuted : c.s7, 1, beyond);
      hero.s2 = { x: ax, y: yProbe };
    }
    // step s3: the twin probe, where the gauge reads the (a) value again (never past the centre: a twin
    // depth beyond R has no place on the shaft - the column's regime pill says why)
    if (showTwin && v.method !== 'solveInverseSquare') {
      const dt = v.mstep === 's3' ? cl.dTwin : t.dTwin;
      if (dt != null && dt >= 0 && dt <= P.R) {
        const yProbe = surfY + dt * kP * (v.mstep === 's3' ? ease : 1);
        if (v.mstep === 's3' && v.method === 'sameDistance') {
          // the clear band below the centre label at every width (the d pill owns the band just under
          // the probe); narrow: x is the right edge, so push it right enough to keep 4 px on canvas
          const label = 'the same distance';
          const tx = Ly.narrow ? Math.max(tagX, chipSize(ctx, c, label, lab).w + 4) : tagX;
          pill(ctx, c, label, tx, Ly.narrow ? 449 : Math.max(yProbe + 34, 444), { bg: c.bad, size: lab, align: 'right', alpha: u >= 0.45 ? 1 : 0 });
        }
        this._grProbe(ctx, c, ax + (showDown ? 22 : 0), yProbe, c.s3, 1);
        // its depth bracket on the left of the shaft (the h and d brackets are on the right)
        this._grBracket(ctx, c, ax - 16, surfY, yProbe, c.s3ink);
        hero.s3 = { x: ax + (showDown ? 22 : 0), y: yProbe };
      }
    }
    // the true twin, outlined, when the method's twin is wrong
    if (v.mstep === 's3' && v.wrong && t.dTwin != null && t.dTwin >= 0) {
      const yT = surfY + t.dTwin * kP;
      this._grProbe(ctx, c, ax - 36, yT, c.label, u >= 0.6 ? 1 : 0, true);
    }
    // what-if: the given world's probe place for the shown step, dashed, no numbers
    if (v.ghost) this._grGhost(ctx, c, v, Ly, ax, surfY, kP, rp);
    Ly.hero = hero[v.mstep || (v.shown === 'end' ? 's3' : v.shown) || 's1'] || hero.s3 || hero.s2 || hero.s1 || { x: ax, y: cy };
    // the given R (never changed by a lever); landscape: lifted clear of the smaller-Earth caption,
    // narrow: bottom-right under the gauge (the caption owns the bottom-left at this width)
    pill(ctx, c, 'R = ' + fmt(P.R) + KM, Ly.narrow ? 340 : 12, Ly.narrow ? 490 : 497, { bg: c.s1, size: lab, align: 'left' });
  }

  _grBracket(ctx, c, x, y1, y2, col) {
    if (Math.abs(y2 - y1) < 3) return;
    ctx.save(); ctx.lineWidth = 2; ctx.strokeStyle = col;
    ctx.beginPath(); ctx.moveTo(x, y1); ctx.lineTo(x, y2);
    ctx.moveTo(x - 5, y1); ctx.lineTo(x + 5, y1); ctx.moveTo(x - 5, y2); ctx.lineTo(x + 5, y2); ctx.stroke();
    ctx.restore();
  }

  _grProbe(ctx, c, x, y, body, a, hollow) {
    ctx.save();
    ctx.globalAlpha *= a == null ? 1 : a;
    ctx.beginPath(); ctx.arc(x, y, 9, 0, Math.PI * 2);
    if (hollow) { ctx.lineWidth = 2; ctx.strokeStyle = body; ctx.setLineDash([4, 3]); ctx.stroke(); }
    else {
      ctx.fillStyle = body; ctx.fill();
      ctx.lineWidth = 2; ctx.strokeStyle = darken(body, 0.4); ctx.stroke();
      ctx.beginPath(); ctx.arc(x, y - 9, 3.5, 0, Math.PI * 2); ctx.fillStyle = c.gold; ctx.fill();
      ctx.beginPath(); ctx.moveTo(x, y - 9); ctx.lineTo(x, y - 13); ctx.strokeStyle = c.label; ctx.lineWidth = 2; ctx.stroke();
    }
    ctx.restore();
  }

  /** What-if: the given world's probe for the shown step, as a dashed outline (label colour, no numbers). */
  _grGhost(ctx, c, v, Ly, ax, surfY, kP, rp) {
    const g = v.ghost;
    let step = v.mstep || v.shown || 's1';
    let y = null;
    if (step === 's1') y = surfY - g.P.h * kP;
    else if (step === 's2') y = surfY + Math.min(g.P.d, rp / kP + 16) * kP;
    else if (v.changed.h && g.t.dTwin != null && g.t.dTwin >= 0) y = surfY + g.t.dTwin * kP;   // the twin moves only with h
    else if (step === 's3' && v.changed.d) { step = 's2'; y = surfY + g.P.d * kP; }              // d moved: the down probe moved
    if (y == null) return;
    // the down probe's ghost sits left of the shaft: right of it the lever world's own d pill is drawn
    ctx.save(); ctx.lineWidth = 2; ctx.setLineDash([5, 4]); ctx.strokeStyle = alpha(c.label, 0.7);
    ctx.beginPath(); ctx.arc(ax + (step === 's2' ? -22 : step === 's3' ? 22 : 0), y, 11, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }

  // -- gauge ----------------------------------------------------------------------------------

  _grGY(Ly, val) { return Ly.gauge.y0 - val * Ly.gauge.kG; }

  _grGauge(ctx, c, v, Ly, u) {
    const { P, truth: t, claim: cl } = v;
    const { px, lab } = Ly;
    const G = Ly.gauge, x = G.x, w = G.w, yG = this._grGY(Ly, P.g), y0 = G.y0;
    // track with quarter ticks
    rr(ctx, x, yG, w, y0 - yG, 8); ctx.fillStyle = alpha(c.track, 0.85); ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = alpha(c.stroke, 0.8); rr(ctx, x, yG, w, y0 - yG, 8); ctx.stroke();
    ctx.font = font(c, 700, lab); ctx.textBaseline = 'middle'; ctx.textAlign = 'right'; ctx.fillStyle = c.labelMuted;
    for (let q = 0; q <= 4; q++) {
      const y = this._grGY(Ly, (P.g * q) / 4);
      ctx.beginPath(); ctx.moveTo(x - 8, y); ctx.lineTo(x, y); ctx.lineWidth = 2; ctx.strokeStyle = alpha(c.labelMuted, 0.9); ctx.stroke();
      if (q === 0) { ctx.fillText(fmt((P.g * q) / 4), x - 12, y); }   // only zero is labelled: g sits in its pill
    }
    pill(ctx, c, fmt(P.g) + MS2, x - 10, yG, { bg: c.s1, size: lab, align: 'right' });
    // solved steps: a tick each in the step's colour (never a later step than the one shown)
    const solved = v.solved;
    const tick = (val, col, a) => {
      if (val == null || a <= 0) return;
      const y = this._grGY(Ly, val);
      ctx.save(); ctx.globalAlpha *= a; ctx.lineWidth = 3; ctx.strokeStyle = col;
      ctx.beginPath(); ctx.moveTo(x - 4, y); ctx.lineTo(x + w + 4, y); ctx.stroke(); ctx.restore();
    };
    if (solved >= 1 && !(v.mstep === 's1')) tick(t.gAbove, c.s1, 1);
    if (solved >= 2 && !(v.mstep === 's2')) tick(t.gBelow, c.s2, 1);
    if ((solved >= 3 || v.mstep === 's3') && !(v.mstep === 's1' || v.mstep === 's2')) {
      // the target reading: a level line in the twin colour, joined to the twin probe in the shaft
      const y = this._grGY(Ly, t.target);
      ctx.save(); ctx.lineWidth = 2; ctx.strokeStyle = c.s3ink; ctx.setLineDash([6, 5]);
      ctx.beginPath(); ctx.moveTo(Ly.ax + 60, y); ctx.lineTo(x + w + 6, y); ctx.stroke(); ctx.restore();
    }
    // the shown method's reading fills the gauge (the claim), the true reading dashed when they differ
    const m = v.mstep;
    const fillU = inOutSine(clamp01((u - 0.3) / 0.4));
    const bar = (val, col, a, hatchOver) => {
      if (val == null || a <= 0) return;
      if (val <= 0) {
        // zero is still a reading (the centre): a solid tick on the zero line, no fill to draw;
        // below zero is no reading at all - no bar (Chromium would fold a negative height into a
        // sliver or a bar hanging under the gauge), the column's pill carries the message
        if (val === 0) { ctx.save(); ctx.globalAlpha *= a; ctx.lineWidth = 3; ctx.strokeStyle = col; ctx.beginPath(); ctx.moveTo(x - 4, y0); ctx.lineTo(x + w + 4, y0); ctx.stroke(); ctx.restore(); }
        return;
      }
      const yv = this._grGY(Ly, Math.min(val, P.g));
      rr(ctx, x + 3, yv, w - 6, y0 - yv - 3, 5); ctx.fillStyle = alpha(col, 0.9 * a); ctx.fill();
      if (hatchOver && val > P.g) {
        // a reading past the surface value runs over the top of the gauge, hatched
        const over = Math.min(64, (val - P.g) * G.kG * 0.5);
        const hy = yG - over;
        ctx.save(); ctx.beginPath(); ctx.rect(x + 3, hy, w - 6, over); ctx.clip();
        ctx.strokeStyle = alpha(c.bad, 0.9 * a); ctx.lineWidth = 2;
        for (let o = -over; o < w + over; o += 9) { ctx.beginPath(); ctx.moveTo(x + o, yG); ctx.lineTo(x + o + over, hy); ctx.stroke(); }
        ctx.restore();
        rr(ctx, x + 3, hy, w - 6, over, 5); ctx.lineWidth = 2; ctx.strokeStyle = alpha(c.bad, a); ctx.stroke();
      }
    };
    if (m === 's1' && v.method !== 'shellCancel') {
      bar(cl.gAbove, c.s1, fillU, false);
      if (v.wrong) tick(t.gAbove, c.label, u >= 0.75 ? 1 : 0);
    } else if (m === 's1' && v.method === 'shellCancel') {
      // low on the empty track: the column's rows own the band beside the gauge top at every width
      if (u >= 0.5) pill(ctx, c, 'the method stops', x + w / 2, Ly.narrow ? y0 - 40 : yG + 115, { bg: c.bad, size: lab, alpha: clamp01((u - 0.5) / 0.15) });
    } else if (m === 's2') {
      if (v.method === 'linearInside') bar(cl.gBelow, c.s2, fillU, false);
      else if (cl.gBelow != null) { bar(cl.gBelow, c.s2, fillU, true); tick(t.gBelow, c.label, u >= 0.75 ? 1 : 0); }
      else if (u >= 0.45) pill(ctx, c, 'no reading', x + w / 2, Ly.narrow ? y0 - 40 : yG + 115, { bg: c.bad, size: lab, alpha: clamp01((u - 0.45) / 0.15) });
    }
    // compare (another option): its claim outlined dashed in the what-if colour
    if (v.cmp && v.cmp.method) {
      const oc = safe({ ...P, method: v.cmp.method });
      const ov = v.cmp.step === 's1' ? oc?.gAbove : v.cmp.step === 's2' ? oc?.gBelow : oc?.dTwin;
      if (oc && !oc.dead && ov != null && ov >= 0) {
        const y = this._grGY(Ly, ov);
        ctx.save(); ctx.lineWidth = 2.5; ctx.setLineDash([8, 5]); ctx.strokeStyle = c.s5ink;
        ctx.beginPath(); ctx.moveTo(x - 6, y); ctx.lineTo(x + w + 6, y); ctx.stroke(); ctx.restore();
      }
    }
    // what-if: the given world's gauge tick for the shown step, dashed
    if (v.ghost) {
      const step = v.mstep || v.shown || 's1';
      const gv = step === 's1' ? v.ghost.t.gAbove : step === 's2' ? v.ghost.t.gBelow : v.changed.h ? v.ghost.t.target : null;
      if (gv != null) {
        const y = this._grGY(Ly, gv);
        ctx.save(); ctx.lineWidth = 2; ctx.setLineDash([5, 4]); ctx.strokeStyle = alpha(c.label, 0.7);
        ctx.beginPath(); ctx.moveTo(x - 4, y); ctx.lineTo(x + w + 4, y); ctx.stroke(); ctx.restore();
      }
    }
  }

  // -- column: the working of the method being played -----------------------------------------

  /** The pills of the shown step in this world: one per number the sheet names; the claim's reading last. */
  static _grLines(v) {
    const { P, truth: t, claim: cl } = v, m = v.method, step = v.mstep || v.shown;
    const g = fmt(P.g), R = fmt(P.R), h = fmt(P.h), d = fmt(P.d);
    const L = [];
    const add = (text, kind) => L.push({ text, kind: kind || 'work' });
    if (!m) {
      if (v.solved >= 1 && step !== 's1') add('(a) ' + fmt(t.gAbove) + MS2, 'sum1');
      if (v.solved >= 2 && step !== 's2') add('(b) ' + fmt(t.gBelow != null ? t.gBelow : 'no value') + (t.gBelow != null ? MS2 : ''), 'sum2');
      return L;
    }
    const really = (text) => add(text, 'really');
    if (m === 'inverseSquare') {
      add('R + h = ' + fmt(t.rTop) + KM); add('R/(R+h) = ' + fmt(t.ratio)); add('(' + fmt(t.ratio) + ')' + SQ + ' = ' + fmt(t.factor));
      add(g + TIMES + fmt(t.factor) + ' = ' + fmt(cl.gAbove) + MS2, 'claim');
    } else if (m === 'linearAbove') {
      add('h/R = ' + fmt(t.hFrac));
      if (t.hWithinR) { add('1 ' + MINUS + fmt(t.hFrac) + ' = ' + fmt(cl.factor)); add(g + TIMES + fmt(cl.factor) + ' = ' + fmt(cl.gAbove) + MS2, 'claim'); }
      else add('1 ' + MINUS + fmt(t.hFrac) + ' = ' + fmt(cl.factor) + ': below zero, no reading', 'regime');
      really('really ' + fmt(t.gAbove) + MS2);
    } else if (m === 'ratioOnce') {
      add('R + h = ' + fmt(t.rTop) + KM); add('R/(R+h) = ' + fmt(t.ratio)); add(g + TIMES + fmt(t.ratio) + ' = ' + fmt(cl.gAbove) + MS2, 'claim');
      really('really ' + fmt(t.gAbove) + MS2);
    } else if (m === 'shellCancel') {
      add(h + KM + ' above the ground', 'given'); add('no rock outside the probe', 'regime'); add('the method stops', 'regime');
    } else if (m === 'linearInside') {
      add('d/R = ' + fmt(t.dFrac));
      if (t.hasBelow) { add('R ' + MINUS + 'd = ' + fmt(t.rLeft) + KM); add('1 ' + MINUS + fmt(t.dFrac) + ' = ' + fmt(t.belowFactor)); add(g + TIMES + fmt(t.belowFactor) + ' = ' + fmt(cl.gBelow) + MS2, 'claim'); }
      else add('past the centre: no reading, not zero', 'regime');
    } else if (m === 'inverseSquareBelow' || m === 'ratioOnceBelow') {
      add('R ' + MINUS + 'd = ' + fmt(t.dLeft) + KM);
      if (t.inGround) {
        add('R/(R' + MINUS + 'd) = ' + fmt(cl.ratioLeft));
        add(m === 'inverseSquareBelow' ? g + TIMES + '(' + fmt(cl.ratioLeft) + ')' + SQ + ' = ' + fmt(cl.gBelow) + MS2 : g + TIMES + fmt(cl.ratioLeft) + ' = ' + fmt(cl.gBelow) + MS2, 'claim');
        really('really ' + fmt(t.gBelow) + MS2);
      } else add(t.atCentre ? 'divides by zero: no reading' : 'a negative distance: no reading', 'regime');
    } else if (m === 'solveLinear') {
      add('target = ' + fmt(t.target) + MS2, 'given');
      if (t.hasTwin) { add('target ' + DIV + g + ' = ' + fmt(t.factor)); add('1 ' + MINUS + fmt(t.factor) + ' = ' + fmt(t.twinFrac)); add(fmt(t.twinFrac) + TIMES + R + ' = ' + fmt(cl.dTwin) + KM, 'claim'); }
      else add('not found below the surface', 'regime');
    } else if (m === 'sameDistance') {
      add('target = ' + fmt(t.target) + MS2, 'given'); add('d = h = ' + fmt(cl.dTwin) + KM, 'claim');
      if (t.hWithinR) add('gauge there: ' + fmt(cl.gAtClaim) + MS2); else add('past the centre: no reading', 'regime');
      really('really ' + fmt(t.dTwin) + KM + ' down');
    } else if (m === 'solveInverseSquare') {
      add('target ' + DIV + g + ' = ' + fmt(t.factor)); add(SQRT + fmt(t.factor) + ' = ' + fmt(cl.rootFrac));
      add(R + DIV + fmt(cl.rootFrac) + ' = ' + fmt(cl.rMinus) + KM);
      add(R + MINUS + fmt(cl.rMinus) + ' = ' + fmt(cl.dTwin) + KM, 'claim');
      really('really ' + fmt(t.dTwin) + KM + ' down');
    }
    return L;
  }

  _grColumn(ctx, c, v, Ly, u) {
    const { px } = Ly, C = Ly.col;
    let y = C.y0;
    if (v.cmp && v.cmp.params) {
      const ch = Object.keys(v.changed);
      const what = ch.length ? ch.map((k) => k + ' = ' + fmt(v.P[k]) + KM).join(', ') : 'another method';
      pill(ctx, c, 'what if ' + what, C.x, y, { bg: c.s5ink, size: Math.max(px - 2, Ly.labFloor), align: 'left' });
      y += C.rowH;
    } else if (v.cmp && v.cmp.method) {
      const oc = safe({ ...v.P, method: v.cmp.method });
      const ov = oc && !oc.dead ? (v.cmp.step === 's1' ? oc.gAbove : v.cmp.step === 's2' ? oc.gBelow : oc.dTwin) : null;
      pill(ctx, c, 'another option: ' + (ov != null ? fmt(ov) + (v.cmp.step === 's3' ? KM : MS2) : 'stops'), C.x, y, { bg: c.s5ink, size: Math.max(px - 2, Ly.labFloor), align: 'left' });
      y += C.rowH;
    }
    const lines = GravityRatioScene._grLines(v);
    const n = lines.length;
    lines.forEach((l, i) => {
      const at = v.dur > 0 ? 0.35 + (0.55 * (i + 1)) / Math.max(1, n) : 1;
      const a = l.kind === 'really' ? clamp01((u - 0.8) / 0.2) : clamp01((u - at + 0.12) / 0.12);
      if (a <= 0.02) return;
      const size = Math.max(px - 2, Ly.labFloor);
      const text = l.text;
      const wdt = chipSize(ctx, c, text, size).w;
      let x = C.x, txt = text;
      if (wdt > C.w) { x = Math.max(4, C.x - (wdt - C.w)); }
      const bg = l.kind === 'really' ? c.label : l.kind === 'regime' ? c.bad : l.kind === 'sum1' ? c.s1 : l.kind === 'sum2' ? c.s2 : l.kind === 'given' ? c.labelMuted : l.kind === 'claim' ? (v.mstep === 's1' ? c.s1 : v.mstep === 's2' ? c.s2 : c.s3) : c.raised;
      const ink = l.kind === 'work' ? c.label : inkOn(c, bg);
      const o = { bg, ink, size, align: 'left', alpha: a };
      if (l.kind === 'really') { o.bg = alpha(c.label, 0.08); o.ink = c.label; }
      pill(ctx, c, txt, x, y, o);
      if (l.kind === 'really') {
        const bx = x, bw = chipSize(ctx, c, txt, size).w, bh = size + 8;
        ctx.save(); ctx.globalAlpha *= a; ctx.lineWidth = 2; ctx.strokeStyle = c.label; rr(ctx, bx, y - bh / 2, bw, bh, 10); ctx.stroke(); ctx.restore();
      }
      y += C.rowH;
    });
  }
}

// -- view -------------------------------------------------------------------------------------

function worldOf(params) {
  const P = { ...GravityRatioScene.PARAMS };
  if (isObj(params)) for (const k of Object.keys(GravityRatioScene.PARAMS)) if (Number.isFinite(Number(params[k]))) P[k] = Number(params[k]);
  return P;
}
function safe(p) { try { return GravityRatioScene.outcome(p); } catch (e) { return null; } }
const idx = (s) => STEPS.indexOf(s);

/** The whole view for one state (layout-free; draw() lays it out for the screen). */
function buildView(S) {
  const st = isObj(S) ? S : {};
  let P = worldOf(st.params);
  const from = isObj(st.params) && isObj(st.params.from) ? st.params.from : null;
  let truth = safe(P);
  if (!truth) { P = worldOf(null); truth = safe(P); }
  const upTo = STEPS.includes(st.upTo) ? st.upTo : 'start';
  const method = isObj(st.run) && GravityRatioScene.METHODS[st.run.method] ? st.run.method : null;
  const mstep = method ? GravityRatioScene.METHODS[method].step : null;
  // the step this frame shows: the method's step, else the steps solved so far
  const shown = mstep || ({ start: null, s1: null, s2: 's1', s3: 's2', end: 'end' })[upTo];
  // steps solved: before upTo; a method replayed on an earlier step shows nothing past its own step
  const solved = Math.max(0, method ? Math.min(idx(upTo) - 1, idx(mstep) - 1) : idx(upTo) - 1);
  const wrong = !!method && !Object.values(RIGHT).includes(method);

  // what-if: a lever world is drawn AS the scene's world (shaft, gauge, pills all in that world; the given world
  // only as a dashed ghost outline, never a given number)
  let ghost = null, changed = {}, cmp = null;
  const cs = isObj(st.compare) ? st.compare : null;
  if (cs && isObj(cs.params)) {
    const Pc = worldOf({ ...P, ...cs.params });
    const tc = safe(Pc);
    if (tc) {
      ghost = { P, t: truth };
      for (const k of Object.keys(Pc)) if (Pc[k] !== P[k]) changed[k] = true;
      P = Pc; truth = tc;
      cmp = { params: true, step: shown || 's1' };
    }
  } else if (cs && GravityRatioScene.METHODS[cs.method]) {
    cmp = { method: cs.method, step: GravityRatioScene.METHODS[cs.method].step };
  }
  const claim = method ? safe({ ...P, method, from }) || truth : truth;
  const dur = method ? (method === 'shellCancel' ? 0.9 : mstep === 's3' ? 2.2 : 2) : 0;
  return { P, truth, upTo, method, mstep, shown, solved, wrong, cmp, ghost, changed, claim, dur };
}
