/**
 * OctetShareScene - q-l01-p01, valence electron budget and octet counting for a single-bonded covalent molecule.
 * One central atom X (vc outer electrons) bonds to n identical outer atoms Y (vo outer electrons each) by n single bonds:
 *   s1  total valence electrons: totalV = vc + n * vo.
 *       Traps: addOnceOnly (vc + vo, misses n - 1 outer atoms), multiplyCentralToo (n * (vc + vo), duplicates X).
 *   s2  total lone-pair electrons: loneTotal = totalV - 2 * n.
 *       Traps: onePerBond (totalV - n, leaves 1 empty slot in each bond), addBondPairs (totalV + 2 * n, phantom dots).
 *   s3  electrons counted around central atom: centralLone = loneTotal - n * (vo - 1); centralCount = centralLone + 2 * n.
 *       Traps: countOnePerBond (centralLone + n, halo cuts each shared pair in half),
 *              allLonePlusShared (loneTotal + 2 * n, halo grabs outer atoms' lone pairs too).
 * The decision-problem@1 plugin drives it by a plain state: applyState({ params, upTo, run, compare, play }).
 * 3-zone responsive layout:
 *   - Hero (left/top): Lewis dot / valence shell electron-sharing bench on graph-paper mat with 3D rimmed atom discs,
 *     tactile valence dots, shared bonding pair capsules, and central-shell count halo.
 *   - Working (right): rimmed notebook card with numbered 3D step badges and dashed "really" truth row on traps.
 *   - Bottom strip: setup shows 3 rimmed given-data tiles (zero answer leaks); active steps show a rimmed Electron
 *     Budget Meter bar with strictly clipped hatched --sim-bad error regions and dashed truth/orig outline tracks.
 */
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  drawBackdrop, pill, chipSize, rr, font, alpha, inkOn,
  darken, lighten, mix, outBack, drawBadge, clamp01,
} from 'simulations/base/kit/SimLook.js';
import { reducedMotion } from 'simulations/base/kit/SimAnim.js';
import { stateKey, emitState } from 'simulations/base/SceneWorlds.js';

const TIMES = ' ' + String.fromCharCode(215) + ' ';
const MINUS = ' ' + String.fromCharCode(8722) + ' ';
const STEPS = ['start', 's1', 's2', 's3', 'end'];
const RIGHT = { s1: 'sumAllValence', s2: 'subBondPairs', s3: 'lonePlusShared', end: 'lonePlusShared' };

const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
const r9 = (x) => (typeof x === 'number' ? Math.round(x * 1e9) / 1e9 : x);
const fmt = (x) => {
  if (x == null) return '?';
  const r = Math.round(Number(x) * 1e4) / 1e4;
  return String(Object.is(r, -0) ? 0 : r);
};
const easeOut = (x) => 1 - Math.pow(1 - x, 3);

export class OctetShareScene extends SimScene {
  static CONTINUOUS = false;
  static SETTING = 'lab';
  static BEAT_STEP_MAP = [[{ idx: 0, dwellMs: null }]];
  static DRAGGABLE = false;
  static NOTE_STAGE = -1;
  static CONTROLS = [];
  static ARIA_LABEL = 'A Lewis dot valence electron sharing bench on graph paper. A central atom disc sits beside bonded outer atom discs carrying outer valence dots, shared bonding pair capsules, and a central shell count ring. On the right, a working card lists the chosen counting method step by step. When a method differs from the truth, hatched error markers and dashed ghost outlines marked really show the true electron count beside it. A budget meter bar at the bottom splits the active electron total into bonding and lone-pair electrons. A what-if choice redraws the molecule for the changed numbers in the what-if colour with the original world shown as dashed outlines.';

  static METHODS = {
    addOnceOnly: { step: 's1' },
    multiplyCentralToo: { step: 's1' },
    sumAllValence: { step: 's1' },
    subBondPairs: { step: 's2' },
    onePerBond: { step: 's2' },
    addBondPairs: { step: 's2' },
    countOnePerBond: { step: 's3' },
    lonePlusShared: { step: 's3' },
    allLonePlusShared: { step: 's3' },
  };

  static PARAMS = { vc: 5, n: 3, vo: 7 };

  static UNITS = {
    ePerBond: 'electrons',
    oneE: 'electrons',
    outerTotal: 'electrons',
    onePairSum: 'electrons',
    totalV: 'electrons',
    bondE: 'electrons',
    loneTotal: 'electrons',
    outerLonePer: 'electrons',
    outerLone: 'electrons',
    centralLone: 'electrons',
    centralCount: 'electrons',
  };

  static LABELS = {
    totalV: 'total outer electrons',
    bondE: 'shared bonding electrons',
    loneTotal: 'total lone-pair electrons',
    centralLone: 'central lone-pair electrons',
    centralCount: 'electrons around central atom',
  };

  /**
   * Pure. No method: true valence, lone-pair, and central-atom electron counts.
   * method: what that method claims.
   * from: { totalV, loneTotal } supports error-carried-forward (ECF) from earlier parts.
   */
  static outcome(params = {}) {
    const p = { ...OctetShareScene.PARAMS, ...(params || {}) };
    const method = typeof p.method === 'string' ? p.method : null;
    const from = isObj(p.from) ? p.from : {};
    const num = (k) => {
      const v = Number(p[k]);
      if (!Number.isFinite(v)) throw new Error('octet share outcome: param ' + k + ' is not a number');
      return v;
    };
    const vc = num('vc'), n = num('n'), vo = num('vo');
    if (!(vc > 0) || !(n >= 1) || !(vo >= 1)) {
      throw new Error('octet share outcome: vc, n, vo must be positive');
    }
    if (method && !OctetShareScene.METHODS[method]) {
      throw new Error('octet share outcome: unknown method ' + method);
    }
    const fin = (k) => (from[k] !== null && from[k] !== '' && from[k] !== undefined && Number.isFinite(Number(from[k])) ? Number(from[k]) : null);

    const t = {};
    t.ePerBond = 2;
    t.oneE = 1;
    t.outerTotal = n * vo;
    t.onePairSum = vc + vo;
    t.totalV = vc + t.outerTotal;

    const fTotal = fin('totalV');
    if (fTotal != null) t.totalV = fTotal;

    t.bondE = 2 * n;
    t.loneTotal = t.totalV - t.bondE;

    const fLone = fin('loneTotal');
    if (fLone != null) t.loneTotal = fLone;

    t.outerLonePer = vo - 1;
    t.outerLone = n * t.outerLonePer;
    t.centralLone = t.loneTotal - t.outerLone;
    t.centralCount = t.centralLone + t.bondE;

    const c = { ...t };
    if (method === 'addOnceOnly') {
      c.totalV = vc + vo;
    } else if (method === 'multiplyCentralToo') {
      c.totalV = n * (vc + vo);
    } else if (method === 'onePerBond') {
      c.bondE = n;
      c.loneTotal = t.totalV - n;
    } else if (method === 'addBondPairs') {
      c.loneTotal = t.totalV + t.bondE;
    } else if (method === 'countOnePerBond') {
      c.centralCount = t.centralLone + n;
    } else if (method === 'allLonePlusShared') {
      c.centralCount = t.loneTotal + t.bondE;
    }

    const out = {};
    for (const key of Object.keys(c)) out[key] = r9(c[key]);
    return out;
  }

  constructor(container, config) {
    super(container, config);
    this._osView = buildView(null);
    this._osT = this._osView.dur;
    this._osKey = null;
    this._osSent = true;
    this._osLay = null;
  }

  applyState(state) {
    const v = buildView(state);
    this._osView = v;
    const play = !!state?.play && !reducedMotion() && v.dur > 0;
    this._osT = play ? 0 : v.dur;
    this._osKey = stateKey(state || {});
    this._osSent = false;
    if (!play) this._osSettle();
    this.animateFor?.(play ? v.dur * 1000 + 600 : 400);
  }

  busy() { return !!this._osView && this._osT < this._osView.dur; }

  heroPoint() {
    const l = this._osLay;
    if (l && l.heroX != null && l.heroY != null) return { x: l.heroX, y: l.heroY };
    return { x: 220, y: 220 };
  }

  update(d) {
    if (!this._osView || this._osT >= this._osView.dur) return;
    this._osT = Math.min(this._osView.dur, this._osT + d);
    if (this._osT >= this._osView.dur) this._osSettle();
  }

  _osSettle() {
    if (this._osSent || this._osKey == null) return;
    this._osSent = true;
    emitState(this, this._osKey);
  }

  _osLayout(v) {
    const shownW = this._canvas?.clientWidth || 680;
    const narrow = !!this.portrait || shownW < 460;
    const need = Math.ceil((13.0 * 680) / Math.max(200, shownW));
    const hasCol = pillsFor(v).length > 0;
    if (narrow) {
      const px = Math.min(24, Math.max(22, need));
      return {
        narrow, px, hasCol,
        board: { x: 12, y: 12, w: hasCol ? 364 : 656, h: 386 },
        col: { x: 386, y: 12, w: 282, h: 386 },
        strip: { x: 12, y: 408, w: 656, h: 98 },
      };
    }
    const px = Math.min(19, Math.max(15, need));
    return {
      narrow, px, hasCol,
      board: { x: 16, y: 14, w: hasCol ? 410 : 648, h: 384 },
      col: { x: 436, y: 14, w: 228, h: 384 },
      strip: { x: 16, y: 410, w: 648, h: 96 },
    };
  }

  draw(ctx, c) {
    const v = this._osView;
    const u = v.dur > 0 ? Math.min(1, this._osT / v.dur) : 1;
    const Ly = this._osLayout(v);
    this._osLay = Ly;
    drawBackdrop(ctx, c, 'dots');
    this._osBoard(ctx, c, v, Ly, u);
    this._osColumn(ctx, c, v, Ly, u);
    this._osMeter(ctx, c, v, Ly, u);
  }

  /** Hero: Lewis dot / valence shell electron-sharing bench. */
  _osBoard(ctx, c, v, Ly, u) {
    const { P, truth: t, claim: cl, draw: dr, solved } = v;
    const B = Ly.board;
    const size = Ly.px;
    const playing = v.dur > 0 && u < 1;
    const popAt = (at) => (playing ? outBack(clamp01((u - at) / 0.25)) : 1);
    const chg = v.changed || {};
    const gh = v.ghost;
    const isSetup = !v.method && solved === 0;

    sheet(ctx, c, B.x, B.y, B.w, B.h, 16, c.bgSurface);

    // Top legend bar: central X valence chip + outer Y valence chip + 'orig (dashed)'/'orig' in what-if
    const ch = chipSize(ctx, c, 'Xy', size).h;
    const legItems = [
      { text: 'X: ' + fmt(P.vc) + ' e-', col: chg.vc ? c.s5ink : c.s1 },
      { text: fmt(P.n) + ' Y: ' + fmt(P.vo) + ' e- ea', col: chg.n ? c.s5ink : c.s2 },
    ];
    if (gh) {
      legItems.push({ text: Ly.narrow ? 'orig' : 'orig (dashed)', col: c.labelMuted, outline: true });
    }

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

    // Graph-paper lab mat
    const matX = B.x + 10, matW = B.w - 20;
    const matY = hy + ch / 2 + 8;
    const matH = B.y + B.h - 10 - matY;

    ctx.save();
    rr(ctx, matX, matY, matW, matH, 12);
    ctx.fillStyle = c.raised;
    ctx.fill();
    ctx.clip();
    ctx.strokeStyle = alpha(c.stroke, 0.2);
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let gx = matX + 22; gx < matX + matW; gx += 22) { ctx.moveTo(gx, matY); ctx.lineTo(gx, matY + matH); }
    for (let gy = matY + 22; gy < matY + matH; gy += 22) { ctx.moveTo(matX, gy); ctx.lineTo(matX + matW, gy); }
    ctx.stroke();
    ctx.restore();

    ctx.save();
    rr(ctx, matX, matY, matW, matH, 12);
    ctx.lineWidth = 2;
    ctx.strokeStyle = alpha(c.stroke, 0.65);
    ctx.stroke();
    ctx.restore();

    // Determine molecule stage from active step
    const showBonds = !isSetup && (dr === 'subBondPairs' || dr === 'onePerBond' || dr === 'addBondPairs'
      || dr === 'lonePlusShared' || dr === 'countOnePerBond' || dr === 'allLonePlusShared'
      || (!v.method && solved >= 2));
    const showCentralHalo = !isSetup && (dr === 'lonePlusShared' || dr === 'countOnePerBond' || dr === 'allLonePlusShared'
      || (!v.method && solved >= 3));
    const bondK = (dr === 'subBondPairs' || dr === 'onePerBond' || dr === 'addBondPairs')
      ? easeOut(clamp01((u - 0.14) / 0.36)) : 1;
    const haloK = (dr === 'lonePlusShared' || dr === 'countOnePerBond' || dr === 'allLonePlusShared')
      ? easeOut(clamp01((u - 0.22) / 0.36)) : 1;
    const ghostK = v.wrong ? popAt(0.58) : 1;

    // Reserve bottom strip inside mat for result pill(s) so molecule never collides with pills
    const pillRowH = (!isSetup) ? (ch + (v.wrong ? 10 : 8)) : 0;
    const molX = matX + matW * 0.5;
    const molAreaH = matH - pillRowH - 8;
    const molY = matY + molAreaH * (P.n === 3 ? 0.44 : 0.5);

    Ly.heroX = molX;
    Ly.heroY = molY;

    const rAtom = Math.min(28, Math.max(20, Math.floor(Math.min(matW, molAreaH) * 0.125)));
    const rDistX = Math.min(matW * 0.31, rAtom * 4.3);
    const rDistY = Math.min(molAreaH * 0.34, rAtom * 3.7);

    // Compute outer atom positions
    const anglesFor = (count) => {
      if (count === 1) return [0];
      if (count === 2) return [Math.PI, 0];
      if (count === 3) return [Math.PI, 0, Math.PI * 0.5];
      return [-Math.PI * 0.5, 0, Math.PI * 0.5, Math.PI];
    };
    const angles = anglesFor(Math.round(P.n));
    const outerPts = angles.map((ang) => ({
      ang,
      x: molX + Math.cos(ang) * rDistX,
      y: molY + Math.sin(ang) * rDistY,
    }));

    // 1. Draw dashed ghost outer atom(s) FIRST if what-if reduced n
    if (gh && gh.P.n > P.n) {
      const ghAngles = anglesFor(Math.round(gh.P.n));
      for (let i = Math.round(P.n); i < ghAngles.length; i++) {
        const ang = ghAngles[i];
        const gx = molX + Math.cos(ang) * rDistX;
        const gy = molY + Math.sin(ang) * rDistY;
        ctx.save();
        ctx.setLineDash([6, 4]);
        ctx.lineWidth = 2;
        ctx.strokeStyle = c.labelMuted;
        ctx.beginPath();
        ctx.moveTo(molX + Math.cos(ang) * (rAtom + 6), molY + Math.sin(ang) * (rAtom + 6));
        ctx.lineTo(gx - Math.cos(ang) * (rAtom + 6), gy - Math.sin(ang) * (rAtom + 6));
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(gx, gy, rAtom * 0.85, 0, Math.PI * 2);
        ctx.fillStyle = alpha(c.bgSurface, 0.7);
        ctx.fill();
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.font = font(c, 700, Math.max(13, size - 2));
        ctx.fillStyle = c.labelMuted;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('Y', gx, gy + 1);
        ctx.restore();
      }
    }

    // 2. Step 1 trap multiplyCentralToo: draw phantom duplicate X atoms in --sim-bad hatched outlines
    if (dr === 'multiplyCentralToo') {
      const extraK = popAt(0.22);
      for (let i = 1; i < outerPts.length; i++) {
        const pt = outerPts[i];
        const ex = (molX + pt.x) * 0.5;
        const ey = (molY + pt.y) * 0.5 - (Math.abs(Math.sin(pt.ang)) < 0.2 ? rAtom * 1.15 : 0);
        drawBadPhantomAtom(ctx, c, ex, ey, rAtom * 0.68, 'X?', size - 2, extraK);
      }
    }

    // 3. Draw central-shell count halo (behind atoms/dots or carefully layered)
    if (showCentralHalo && haloK > 0.05) {
      ctx.save();
      ctx.globalAlpha *= haloK;
      if (dr === 'allLonePlusShared') {
        // Wrongly stretches over the whole molecule (including outer lone pairs!) with hatched --sim-bad ring
        const rx = rDistX + rAtom + 18;
        const ry = (P.n >= 3 ? rDistY : rAtom * 1.4) + rAtom + 14;
        const cyHalo = P.n === 3 ? molY + rDistY * 0.28 : molY;
        ctx.beginPath();
        ctx.ellipse(molX, cyHalo, Math.min(rx, matW * 0.47), Math.min(ry, molAreaH * 0.46), 0, 0, Math.PI * 2);
        ctx.fillStyle = alpha(c.bad, 0.14);
        ctx.fill();
        ctx.save();
        ctx.clip();
        hatch(ctx, alpha(c.bad, 0.35), matX, matY, matW, matH, 10);
        ctx.restore();
        ctx.beginPath();
        ctx.ellipse(molX, cyHalo, Math.min(rx, matW * 0.47), Math.min(ry, molAreaH * 0.46), 0, 0, Math.PI * 2);
        ctx.setLineDash([7, 5]);
        ctx.lineWidth = 3;
        ctx.strokeStyle = c.bad;
        ctx.stroke();
        ctx.setLineDash([]);
      } else {
        // Proper central halo (or cut-short halo on countOnePerBond)
        const haloR = dr === 'countOnePerBond' ? (rAtom + (rDistX - 2 * rAtom) * 0.46) : (rAtom + (rDistX - 2 * rAtom) * 0.68);
        const haloCol = dr === 'countOnePerBond' ? c.bad : (gh ? c.s5ink : c.s3);
        ctx.beginPath();
        ctx.arc(molX, molY, Math.min(haloR, rDistX - rAtom - 6), 0, Math.PI * 2);
        ctx.fillStyle = alpha(haloCol, 0.12);
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.setLineDash(dr === 'countOnePerBond' ? [7, 5] : []);
        ctx.strokeStyle = haloCol;
        ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.restore();
    }

    // 4. Draw shared bonding pair capsules between X and each Y (Step 2, Step 3, End)
    if (showBonds) {
      for (let i = 0; i < outerPts.length; i++) {
        const pt = outerPts[i];
        const mx = (molX + pt.x) * 0.5;
        const my = (molY + pt.y) * 0.5;
        drawBondCapsule(ctx, c, {
          mx, my, ang: pt.ang,
          rDot: Math.max(4.5, rAtom * 0.21),
          dr, bondK,
          col: gh ? c.s5ink : c.s3,
        });
      }
    }

    // 5. Draw central atom X + its dots
    const xCol = chg.vc ? c.s5ink : c.s1;
    drawAtomDisc(ctx, c, molX, molY, rAtom, 'X', xCol, size, {
      ringR: rAtom + 9,
      showOctetRing: true,
    });

    if (!showBonds) {
      // Unbonded setup / s1: draw vc outer dots around X
      const dotR = Math.max(4.2, rAtom * 0.2);
      const orbitR = rAtom + 9;
      const nDots = Math.max(0, Math.round(P.vc));
      for (let i = 0; i < nDots; i++) {
        const a = -Math.PI * 0.5 + (i * Math.PI * 2) / Math.max(1, nDots);
        drawDot(ctx, c, molX + Math.cos(a) * orbitR, molY + Math.sin(a) * orbitR, dotR, xCol);
      }
    } else {
      // Bonded: draw central atom's remaining lone-pair dots on the open side(s) of X (top when n=3, top+bottom when n=2)
      const nCLone = Math.max(0, Math.round(t.centralLone));
      const dotR = Math.max(4.5, rAtom * 0.21);
      const orbitR = rAtom + 10;
      const openAngles = P.n === 3 ? [-Math.PI * 0.5] : [-Math.PI * 0.5, Math.PI * 0.5];
      let placed = 0;
      for (const oa of openAngles) {
        if (placed >= nCLone) break;
        const pairHere = Math.min(2, nCLone - placed);
        if (pairHere === 2) {
          const off = 0.26;
          drawDot(ctx, c, molX + Math.cos(oa - off) * orbitR, molY + Math.sin(oa - off) * orbitR, dotR, xCol);
          drawDot(ctx, c, molX + Math.cos(oa + off) * orbitR, molY + Math.sin(oa + off) * orbitR, dotR, xCol);
        } else {
          drawDot(ctx, c, molX + Math.cos(oa) * orbitR, molY + Math.sin(oa) * orbitR, dotR, xCol);
        }
        placed += pairHere;
      }
    }

    // 6. Draw outer atoms Y + their dots
    const yCol = chg.n ? c.s5ink : c.s2;
    outerPts.forEach((pt, idxO) => {
      const missed = dr === 'addOnceOnly' && idxO > 0;
      drawAtomDisc(ctx, c, pt.x, pt.y, rAtom * 0.88, 'Y', yCol, size - 1, {
        dim: missed,
        badRim: missed,
        hatchBad: missed,
      });

      const dotR = Math.max(4.0, rAtom * 0.19);
      const orbitR = rAtom * 0.88 + 8;
      if (!showBonds) {
        // Show all vo outer dots around Y
        const nDots = Math.max(0, Math.round(P.vo));
        for (let i = 0; i < nDots; i++) {
          const a = pt.ang + Math.PI + ((i + 0.5) * Math.PI * 2) / Math.max(1, nDots);
          drawDot(ctx, c, pt.x + Math.cos(a) * orbitR, pt.y + Math.sin(a) * orbitR, dotR, missed ? c.bad : yCol, missed);
        }
      } else {
        // Show outerLonePer (e.g., 6 -> 3 lone pairs) on the 3 non-bond sides of Y
        const nOLone = Math.max(0, Math.round(t.outerLonePer));
        const sides = [pt.ang - Math.PI * 0.5, pt.ang, pt.ang + Math.PI * 0.5];
        let placed = 0;
        for (const sa of sides) {
          if (placed >= nOLone) break;
          const cnt = Math.min(2, nOLone - placed);
          const dCol = dr === 'allLonePlusShared' ? c.bad : yCol;
          if (cnt === 2) {
            const off = 0.25;
            drawDot(ctx, c, pt.x + Math.cos(sa - off) * orbitR, pt.y + Math.sin(sa - off) * orbitR, dotR, dCol);
            drawDot(ctx, c, pt.x + Math.cos(sa + off) * orbitR, pt.y + Math.sin(sa + off) * orbitR, dotR, dCol);
          } else {
            drawDot(ctx, c, pt.x + Math.cos(sa) * orbitR, pt.y + Math.sin(sa) * orbitR, dotR, dCol);
          }
          placed += cnt;
        }
      }
    });

    // 7. Overlay result pill(s) at the bottom of the mat (drawn LAST, highest z-order, collision-proof)
    if (!isSetup) {
      let mainTxt = '', ghostTxt = null;
      const isBad = v.wrong;
      const pillCol = isBad ? c.bad : (gh ? c.s5ink : c.s3);

      if (dr === 'sumAllValence' || dr === 'addOnceOnly' || dr === 'multiplyCentralToo' || (!v.method && solved === 1)) {
        mainTxt = 'total = ' + fmt(cl.totalV) + ' e-';
        if (isBad) ghostTxt = 'really ' + fmt(t.totalV) + ' e-';
        else if (gh && gh.t.totalV !== t.totalV) ghostTxt = 'orig ' + fmt(gh.t.totalV) + ' e-';
      } else if (dr === 'subBondPairs' || dr === 'onePerBond' || dr === 'addBondPairs' || (!v.method && solved === 2)) {
        mainTxt = 'lone = ' + fmt(cl.loneTotal) + ' e-';
        if (isBad) ghostTxt = 'really ' + fmt(t.loneTotal) + ' e-';
        else if (gh && gh.t.loneTotal !== t.loneTotal) ghostTxt = 'orig ' + fmt(gh.t.loneTotal) + ' e-';
      } else {
        mainTxt = 'central = ' + fmt(cl.centralCount) + ' e-';
        if (!isBad && t.centralCount === 8) mainTxt += ' (octet)';
        if (isBad) ghostTxt = 'really ' + fmt(t.centralCount) + ' e-';
        else if (gh && gh.t.centralCount !== t.centralCount) ghostTxt = 'orig ' + fmt(gh.t.centralCount) + ' e-';
      }

      const m1 = chipSize(ctx, c, mainTxt, size);
      const m2 = ghostTxt ? chipSize(ctx, c, ghostTxt, size) : { w: 0, h: 0 };
      const py = matY + matH - ch / 2 - 6;
      const availW = matW - 16;

      if (ghostTxt && m1.w + m2.w + 10 <= availW) {
        const totW = m1.w + m2.w + 10;
        const startX = matX + (matW - totW) / 2;
        pill(ctx, c, mainTxt, startX, py, { bg: pillCol, size, align: 'left' });
        if (ghostK > 0.05) {
          ctx.save();
          ctx.globalAlpha *= ghostK;
          outlineChip(ctx, c, ghostTxt, startX + m1.w + 10, py, size, isBad ? c.label : c.labelMuted);
          ctx.restore();
        }
      } else if (ghostTxt) {
        // Stack vertically if too narrow for side-by-side
        pill(ctx, c, mainTxt, matX + matW / 2, py - ch - 4, { bg: pillCol, size, align: 'center' });
        if (ghostK > 0.05) {
          ctx.save();
          ctx.globalAlpha *= ghostK;
          outlineChip(ctx, c, ghostTxt, matX + (matW - m2.w) / 2, py, size, isBad ? c.label : c.labelMuted);
          ctx.restore();
        }
      } else {
        pill(ctx, c, mainTxt, matX + matW / 2, py, { bg: pillCol, size, align: 'center' });
      }
    }
  }

  /** Working: rimmed notebook card with numbered 3D step badges and dashed "really" row. */
  _osColumn(ctx, c, v, Ly, u) {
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
      const a = playing ? clamp01((u - (0.16 + (0.56 * i) / n)) / 0.14) : 1;
      if (it.k !== 'really') num += 1;
      if (a > 0) workLine(ctx, c, it, num, x + 8, y, cw - 16, textX, size, lineH, bub, a);
      y += it.h + gap;
    });
  }

  /** Bottom zone: setup shows 3 given-data tiles (no answer leaks); active steps show Electron Budget Meter. */
  _osMeter(ctx, c, v, Ly, u) {
    const S = Ly.strip;
    const size = Ly.px;
    const { P } = v;

    if (!v.method && v.solved === 0) {
      const gap = 10;
      const tileW = Math.floor((S.w - gap * 2) / 3);
      const tileH = S.h - 6;
      const cards = [
        { title: 'Central X', val: fmt(P.vc) + ' outer e-', col: c.s1 },
        { title: 'Outer Y (' + fmt(P.n) + ')', val: fmt(P.vo) + ' outer e- ea', col: c.s2 },
        { title: 'Single bonds', val: fmt(P.n) + ' pairs', col: c.s3 },
      ];
      cards.forEach((cd, i) => {
        const cx0 = S.x + i * (tileW + gap);
        sheet(ctx, c, cx0, S.y, tileW, tileH, 14, mix(c.bgSurface, cd.col, 0.14));
        ctx.font = font(c, 700, size - 1);
        ctx.fillStyle = c.labelMuted;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(cd.title, cx0 + tileW / 2, S.y + tileH * 0.33);
        ctx.font = font(c, 800, size, true);
        ctx.fillStyle = c.label;
        ctx.fillText(cd.val, cx0 + tileW / 2, S.y + tileH * 0.72);
      });
      return;
    }

    const L = meterOf(v, c);
    const playing = v.dur > 0 && u < 1;
    const grow = playing ? easeOut(clamp01((u - 0.38) / 0.38)) : 1;
    const ghostA = playing ? clamp01((u - 0.62) / 0.22) : 1;

    sheet(ctx, c, S.x, S.y, S.w, S.h - 6, 14, c.bgSurface);

    // Header summary line (right-clamped inside S.x + S.w - 12)
    const hy = S.y + 8 + size * 0.55;
    ctx.font = font(c, 800, size);
    ctx.textBaseline = 'middle';
    const rightCol = L.rightBad ? c.bad : (L.rightCmp ? c.s5ink : c.label);
    const rw = L.rightText ? ctx.measureText(L.rightText).width : 0;
    if (L.rightText) {
      ctx.fillStyle = rightCol;
      ctx.textAlign = 'right';
      ctx.fillText(L.rightText, S.x + S.w - 12, hy);
    }
    const maxLeftW = S.w - 24 - (rw ? rw + 12 : 0);
    let leftTxt = L.leftText;
    if (ctx.measureText(leftTxt).width > maxLeftW && L.leftShort) leftTxt = L.leftShort;
    ctx.fillStyle = L.leftBad ? c.bad : c.label;
    ctx.textAlign = 'left';
    ctx.fillText(leftTxt, S.x + 12, hy);

    // Segmented budget bar
    const bx = S.x + 12, bw = S.w - 24;
    const hasGhostTrack = !!(L.trueSegs && L.trueSegs.length);
    const by = S.y + (hasGhostTrack ? 42 : 47);
    const bh = hasGhostTrack ? 24 : 28;

    const sum = L.segs.reduce((s, q) => s + Math.max(0, q.val), 0);
    const tsum = hasGhostTrack ? L.trueSegs.reduce((s, q) => s + Math.max(0, q.val), 0) : 0;
    const denom = Math.max(L.cap, sum, tsum, 1);
    const k = bw / denom;

    // Recessed track
    rr(ctx, bx, by, bw, bh, 8);
    ctx.fillStyle = c.raised;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = alpha(c.stroke, 0.7);
    ctx.stroke();

    // Active segments
    let curX = bx;
    for (const q of L.segs) {
      const sw = Math.max(0, q.val) * k * grow;
      if (sw < 1) continue;
      ctx.save();
      rr(ctx, curX, by + 2, sw, bh, 7);
      ctx.fillStyle = darken(q.col, 0.35);
      ctx.fill();
      rr(ctx, curX, by, sw, bh - 2, 7);
      ctx.fillStyle = q.col;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = darken(q.col, 0.35);
      ctx.stroke();
      if (sw > 14) {
        ctx.strokeStyle = alpha(lighten(q.col, 0.55), 0.7);
        ctx.beginPath();
        ctx.moveTo(curX + 6, by + 4);
        ctx.lineTo(curX + Math.min(sw - 6, 44), by + 4);
        ctx.stroke();
      }
      ctx.restore();
      curX += sw;
    }

    // Overflow past target cap: strictly clipped hatched --sim-bad region
    if (L.capMark && sum * grow > L.cap + 1e-9) {
      const xo = bx + L.cap * k;
      const xe = bx + sum * grow * k;
      if (xe - xo > 2) {
        ctx.save();
        rr(ctx, xo, by, xe - xo, bh - 2, 6);
        ctx.clip();
        ctx.fillStyle = alpha(c.bad, 0.38);
        ctx.fillRect(xo, by, xe - xo, bh);
        hatch(ctx, darken(c.bad, 0.25), xo, by, xe - xo, bh, 8);
        ctx.restore();
      }
    }

    // Shortfall below target cap on traps: strictly clipped hatched --sim-bad gap
    if (L.showShortfall && sum * grow < L.cap - 1e-9) {
      const xs = bx + sum * grow * k;
      const xe = bx + L.cap * k;
      if (xe - xs > 2) {
        ctx.save();
        rr(ctx, xs, by, xe - xs, bh - 2, 6);
        ctx.clip();
        ctx.fillStyle = alpha(c.bad, 0.16);
        ctx.fillRect(xs, by, xe - xs, bh);
        hatch(ctx, c.bad, xs, by, xe - xs, bh, 8);
        ctx.restore();
      }
    }

    // Dashed ghost track underneath (truth on traps, orig on what-if)
    if (hasGhostTrack && ghostA > 0.02) {
      ctx.save();
      ctx.globalAlpha *= ghostA;
      let tx0 = bx;
      const gy = by + bh + 4, ghH = 10;
      for (const q of L.trueSegs) {
        const sw = Math.max(0, q.val) * k;
        if (sw >= 2) dashRect(ctx, L.ghostMuted ? c.labelMuted : c.label, tx0, gy, sw, ghH);
        tx0 += sw;
      }
      ctx.restore();
    }

    // Target goalpost pin
    if (L.capMark) {
      const xm = Math.min(bx + bw, Math.max(bx, bx + L.cap * k));
      ctx.save();
      ctx.strokeStyle = c.label;
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(xm, by - 4);
      ctx.lineTo(xm, by + bh + (hasGhostTrack ? 15 : 4));
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(xm, by - 5, 4, 0, Math.PI * 2);
      ctx.fillStyle = c.label;
      ctx.fill();
      ctx.restore();

      if ((sum * grow > L.cap + 1e-9 || (L.showShortfall && sum * grow < L.cap - 1e-9)) && grow > 0.7) {
        drawBadge(ctx, c, 'cross', xm, by + bh / 2, 10, c.bad);
      }
    }
  }
}

/** Rimmed 3D sheet / card. */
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

/** Dashed outline chip for 'orig (dashed)' / 'really' tags, backed by solid surface pill. */
function outlineChip(ctx, c, text, x, y, size, col) {
  const { w, h } = chipSize(ctx, c, text, size);
  ctx.save();
  rr(ctx, x, y - h / 2, w, h, h / 2);
  ctx.fillStyle = alpha(c.bgSurface, 0.94);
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

/** 3D tactile atom disc with optional dashed shell ring and hatched error overlay. */
function drawAtomDisc(ctx, c, cx, cy, r, label, col, size, opt = {}) {
  ctx.save();
  if (opt.showOctetRing) {
    ctx.beginPath();
    ctx.arc(cx, cy, opt.ringR || (r + 9), 0, Math.PI * 2);
    ctx.setLineDash([5, 4]);
    ctx.lineWidth = 2;
    ctx.strokeStyle = alpha(c.stroke, 0.6);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  if (opt.dim) ctx.globalAlpha *= 0.48;
  const fillCol = opt.hatchBad ? mix(c.bgSurface, c.bad, 0.25) : col;
  const rimCol = opt.badRim ? c.bad : darken(col, 0.38);

  // Cushion shadow lip
  ctx.beginPath();
  ctx.arc(cx, cy + 3, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(fillCol, 0.38);
  ctx.fill();

  // Disc body
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = fillCol;
  ctx.fill();

  if (opt.hatchBad) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.clip();
    hatch(ctx, alpha(c.bad, 0.55), cx - r, cy - r, r * 2, r * 2, 7);
    ctx.restore();
  }

  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.lineWidth = opt.badRim ? 3 : 2;
  ctx.strokeStyle = rimCol;
  ctx.stroke();

  // Top highlight arc
  ctx.beginPath();
  ctx.arc(cx, cy, r - 4, Math.PI * 1.15, Math.PI * 1.65);
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.strokeStyle = alpha(lighten(fillCol, 0.55), 0.7);
  ctx.stroke();

  // Element label
  ctx.font = font(c, 800, size, true);
  ctx.fillStyle = opt.hatchBad ? c.label : inkOn(c, fillCol);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, cx, cy + 1);
  ctx.restore();
}

/** Phantom duplicate atom for multiplyCentralToo trap. */
function drawBadPhantomAtom(ctx, c, cx, cy, r, label, size, sc) {
  if (sc <= 0.05) return;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(sc, sc);
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fillStyle = alpha(c.bad, 0.22);
  ctx.fill();
  ctx.save();
  ctx.clip();
  hatch(ctx, alpha(c.bad, 0.55), -r, -r, r * 2, r * 2, 6);
  ctx.restore();
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.setLineDash([5, 3]);
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = c.bad;
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.font = font(c, 800, Math.max(12, size), true);
  ctx.fillStyle = c.label;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 0, 1);
  ctx.restore();
}

/** Tactile 3D valence electron dot. */
function drawDot(ctx, c, x, y, r, col, dim = false) {
  ctx.save();
  if (dim) ctx.globalAlpha *= 0.45;
  ctx.beginPath();
  ctx.arc(x, y + 1.5, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.4);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = darken(col, 0.42);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x - r * 0.28, y - r * 0.28, Math.max(1.2, r * 0.28), 0, Math.PI * 2);
  ctx.fillStyle = alpha(lighten(col, 0.7), 0.85);
  ctx.fill();
  ctx.restore();
}

/** Shared bonding pair capsule between central atom and outer atom. */
function drawBondCapsule(ctx, c, o) {
  const { mx, my, ang, rDot, dr, bondK, col } = o;
  if (bondK <= 0.05) return;
  ctx.save();
  ctx.translate(mx, my);
  ctx.rotate(ang);
  ctx.scale(bondK, bondK);

  const w = rDot * 4.4;
  const h = rDot * 2.7;
  const isBad = dr === 'onePerBond' || dr === 'addBondPairs' || dr === 'countOnePerBond';
  const capCol = isBad ? c.bad : col;

  // Capsule track
  rr(ctx, -w / 2, -h / 2, w, h, h / 2);
  ctx.fillStyle = mix(c.bgSurface, capCol, 0.22);
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = capCol;
  ctx.stroke();

  const dx = rDot * 1.15;
  if (dr === 'onePerBond') {
    // 1 real dot + 1 empty hatched --sim-bad missing electron slot!
    drawDot(ctx, c, -dx, 0, rDot, col);
    ctx.save();
    ctx.beginPath();
    ctx.arc(dx, 0, rDot, 0, Math.PI * 2);
    ctx.fillStyle = alpha(c.bad, 0.25);
    ctx.fill();
    ctx.setLineDash([3, 2]);
    ctx.lineWidth = 2;
    ctx.strokeStyle = c.bad;
    ctx.stroke();
    ctx.restore();
  } else if (dr === 'countOnePerBond') {
    // Left dot counted, right dot ringed in --sim-bad (ignored!)
    drawDot(ctx, c, -dx, 0, rDot, col);
    drawDot(ctx, c, dx, 0, rDot, c.bad);
    ctx.beginPath();
    ctx.moveTo(0, -h * 0.65);
    ctx.lineTo(0, h * 0.65);
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = c.bad;
    ctx.stroke();
  } else if (dr === 'addBondPairs') {
    // 2 dots plus 2 extra phantom --sim-bad dots above/below
    drawDot(ctx, c, -dx, 0, rDot, col);
    drawDot(ctx, c, dx, 0, rDot, col);
    drawDot(ctx, c, -dx, -h * 0.72, rDot * 0.85, c.bad);
    drawDot(ctx, c, dx, -h * 0.72, rDot * 0.85, c.bad);
  } else {
    drawDot(ctx, c, -dx, 0, rDot, col);
    drawDot(ctx, c, dx, 0, rDot, col);
  }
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

/** Electron budget meter specification across steps 1, 2, 3, and what-if. */
function meterOf(v, c) {
  const { P, truth: t, claim: cl, method, mstep, solved, ghost: gh } = v;
  const seg = (val, col) => ({ val, col });

  // Step 1: Total outer valence electrons split into central (vc) + outer (n * vo)
  if ((method && mstep === 's1') || (!method && solved === 1)) {
    const truePair = [seg(P.vc, c.s1), seg(t.outerTotal, c.s2)];
    if (!v.wrong) {
      return {
        cap: t.totalV, capMark: true, segs: truePair, trueSegs: null,
        leftText: 'X (' + fmt(P.vc) + ') + ' + fmt(P.n) + 'Y (' + fmt(t.outerTotal) + ')',
        leftShort: fmt(P.vc) + ' + ' + fmt(t.outerTotal) + ' = ' + fmt(t.totalV),
        rightText: 'total = ' + fmt(t.totalV) + ' e-',
      };
    }
    const diff = cl.totalV - t.totalV;
    return {
      cap: t.totalV, capMark: true,
      segs: [seg(cl.totalV, c.bad)],
      trueSegs: truePair,
      showShortfall: diff < 0,
      leftText: 'claimed ' + fmt(cl.totalV) + ' e-',
      leftShort: fmt(cl.totalV) + ' e-',
      leftBad: true,
      rightText: 'really ' + fmt(t.totalV) + ' e-',
      rightBad: true,
    };
  }

  // Step 2: Total valence pool split into shared bonding electrons (2n) + lone-pair electrons
  if ((method && mstep === 's2') || (!method && solved === 2)) {
    const trueSplit = [seg(t.bondE, c.s3), seg(Math.max(0, t.loneTotal), c.s2)];
    if (!v.wrong) {
      return {
        cap: t.totalV, capMark: true, segs: trueSplit, trueSegs: null,
        leftText: 'bonds (' + fmt(t.bondE) + ') + lone (' + fmt(t.loneTotal) + ')',
        leftShort: fmt(t.bondE) + ' + ' + fmt(t.loneTotal) + ' = ' + fmt(t.totalV),
        rightText: 'lone = ' + fmt(t.loneTotal) + ' e-',
      };
    }
    const badSegs = method === 'onePerBond'
      ? [seg(P.n, c.s3), seg(cl.loneTotal, c.bad)]
      : [seg(t.bondE, c.s3), seg(cl.loneTotal, c.bad)];
    return {
      cap: t.totalV, capMark: true, segs: badSegs, trueSegs: trueSplit,
      leftText: 'claimed lone = ' + fmt(cl.loneTotal) + ' e-',
      leftShort: 'lone = ' + fmt(cl.loneTotal) + ' e-',
      leftBad: true,
      rightText: 'really ' + fmt(t.loneTotal) + ' e-',
      rightBad: true,
    };
  }

  // Step 3 / End / What-If: Central atom shell count (centralLone + bondE) against 8-electron octet goalpost
  const colLone = gh ? c.s5ink : c.s1;
  const colBond = gh ? lighten(c.s5ink, 0.22) : c.s3;
  const trueCentral = [seg(Math.max(0, t.centralLone), colLone), seg(t.bondE, colBond)];
  const origTrack = gh ? [seg(Math.max(0, gh.t.centralLone), c.labelMuted), seg(gh.t.bondE, c.labelMuted)] : null;

  if (!v.wrong) {
    const isOctet = t.centralCount === 8;
    return {
      cap: 8, capMark: true, segs: trueCentral, trueSegs: origTrack, ghostMuted: true,
      leftText: 'central lone (' + fmt(t.centralLone) + ') + shared (' + fmt(t.bondE) + ')',
      leftShort: fmt(t.centralLone) + ' + ' + fmt(t.bondE) + ' = ' + fmt(t.centralCount),
      rightText: isOctet ? '8 e- (octet)' : fmt(t.centralCount) + ' / 8 e-',
      rightCmp: !!gh,
    };
  }

  const badCentral = method === 'countOnePerBond'
    ? [seg(Math.max(0, t.centralLone), c.s1), seg(P.n, c.bad)]
    : [seg(cl.centralCount, c.bad)];
  return {
    cap: Math.max(8, t.centralCount), capMark: true,
    segs: badCentral, trueSegs: [seg(Math.max(0, t.centralLone), c.s1), seg(t.bondE, c.s3)],
    showShortfall: cl.centralCount < t.centralCount,
    leftText: 'claimed central = ' + fmt(cl.centralCount) + ' e-',
    leftShort: fmt(cl.centralCount) + ' e-',
    leftBad: true,
    rightText: 'really ' + fmt(t.centralCount) + ' e-',
    rightBad: true,
  };
}

function pillsFor(v) {
  const { P, truth: t, claim: cl, draw: dr } = v;
  const out = [];
  const add = (text, k, prio = 2) => out.push({ t: text, k, prio });

  if (v.cmp && !v.cmp.method && v.shown === 'end') {
    add('what if: total = ' + fmt(t.totalV) + ' e-', 'cmp', 9);
    add('what if: lone = ' + fmt(t.loneTotal) + ' e-', 'cmp', 9);
  }

  switch (dr) {
    case 'sumAllValence':
      add('outer: ' + fmt(P.n) + TIMES + fmt(P.vo) + ' = ' + fmt(t.outerTotal) + ' e-', 's2');
      add('central: ' + fmt(P.vc) + ' e-', 's1');
      add('total = ' + fmt(P.vc) + ' + ' + fmt(t.outerTotal) + ' = ' + fmt(t.totalV) + ' e-', 'lawn', 3);
      break;
    case 'addOnceOnly':
      add('1 outer + X: ' + fmt(P.vc) + ' + ' + fmt(P.vo) + ' = ' + fmt(cl.totalV), 'bad');
      add('missed ' + fmt(P.n - 1) + ' outer atoms', 'bad');
      add('really ' + fmt(P.vc) + ' + ' + fmt(t.outerTotal) + ' = ' + fmt(t.totalV) + ' e-', 'really', 2);
      break;
    case 'multiplyCentralToo':
      add('pair: ' + fmt(P.vc) + ' + ' + fmt(P.vo) + ' = ' + fmt(t.onePairSum), 'bad');
      add(fmt(P.n) + TIMES + fmt(t.onePairSum) + ' = ' + fmt(cl.totalV) + ' e-', 'bad');
      add('really 1 X: ' + fmt(P.vc) + ' + ' + fmt(t.outerTotal) + ' = ' + fmt(t.totalV), 'really', 2);
      break;
    case 'subBondPairs':
      add('bonds: ' + fmt(P.n) + TIMES + '2 = ' + fmt(t.bondE) + ' e-', 's1');
      add('lone = ' + fmt(t.totalV) + MINUS + fmt(t.bondE) + ' = ' + fmt(t.loneTotal) + ' e-', 'lawn', 3);
      break;
    case 'onePerBond':
      add('1 e- per bond: ' + fmt(P.n) + ' e-', 'bad');
      add('lone = ' + fmt(t.totalV) + MINUS + fmt(P.n) + ' = ' + fmt(cl.loneTotal) + ' e-', 'bad');
      add('really 2 per bond: ' + fmt(t.loneTotal) + ' e-', 'really', 2);
      break;
    case 'addBondPairs':
      add('bonds: ' + fmt(P.n) + TIMES + '2 = ' + fmt(t.bondE) + ' e-', 'muted');
      add('added: ' + fmt(t.totalV) + ' + ' + fmt(t.bondE) + ' = ' + fmt(cl.loneTotal), 'bad');
      add('really subtract: ' + fmt(t.loneTotal) + ' e-', 'really', 2);
      break;
    case 'lonePlusShared':
      add('outer lone: ' + fmt(P.n) + TIMES + fmt(t.outerLonePer) + ' = ' + fmt(t.outerLone), 's2');
      add('X lone: ' + fmt(t.loneTotal) + MINUS + fmt(t.outerLone) + ' = ' + fmt(t.centralLone), 's1');
      add('X shell: ' + fmt(t.centralLone) + ' + ' + fmt(t.bondE) + ' = ' + fmt(t.centralCount) + ' e-', 'lawn', 3);
      break;
    case 'countOnePerBond':
      add('X lone: ' + fmt(t.loneTotal) + MINUS + fmt(t.outerLone) + ' = ' + fmt(t.centralLone), 'muted');
      add('1 per bond: ' + fmt(t.centralLone) + ' + ' + fmt(P.n) + ' = ' + fmt(cl.centralCount), 'bad');
      add('really 2 per bond: ' + fmt(t.centralCount) + ' e-', 'really', 2);
      break;
    case 'allLonePlusShared':
      add('all lone: ' + fmt(t.loneTotal) + ' e-', 'bad');
      add('add bonds: ' + fmt(t.loneTotal) + ' + ' + fmt(t.bondE) + ' = ' + fmt(cl.centralCount), 'bad');
      add('really X only: ' + fmt(t.centralCount) + ' e-', 'really', 2);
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

/** Diagonal hatch helper with mandatory ctx.beginPath(); ctx.restore(); path hygiene. */
function hatch(ctx, col, x, y, w, h, gap = 8) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.strokeStyle = col;
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let s = -h; s < w; s += gap) {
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
  const P = { ...OctetShareScene.PARAMS };
  if (isObj(params)) {
    for (const k of Object.keys(OctetShareScene.PARAMS)) {
      if (Number.isFinite(Number(params[k]))) P[k] = Number(params[k]);
    }
  }
  return P;
}

function safe(p) { try { return OctetShareScene.outcome(p); } catch (e) { return null; } }
const idx = (s) => STEPS.indexOf(s);

function buildView(S) {
  const st = isObj(S) ? S : {};
  let P = worldOf(st.params);
  let truth = safe(P);
  if (!truth) { P = worldOf(null); truth = safe(P); }
  const upTo = STEPS.includes(st.upTo) ? st.upTo : 'start';
  const method = isObj(st.run) && OctetShareScene.METHODS[st.run.method] ? st.run.method : null;
  const mstep = method ? OctetShareScene.METHODS[method].step : null;
  const shown = mstep || ({ start: null, s1: null, s2: 's1', s3: 's2', end: 'end' })[upTo];
  const solved = Math.max(0, method ? Math.min(idx(upTo) - 1, idx(mstep) - 1) : idx(upTo) - 1);
  const draw = method || (shown ? RIGHT[shown] : null);
  const wrong = !!method && !['sumAllValence', 'subBondPairs', 'lonePlusShared'].includes(method);

  let cmp = null, ghost = null, changed = {};
  const cs = isObj(st.compare) ? st.compare : null;
  const cstep = shown || 's1';
  if (cs && OctetShareScene.METHODS[cs.method]) {
    const cl = safe({ ...P, method: cs.method });
    if (cl) cmp = { method: cs.method, P, t: cl, step: OctetShareScene.METHODS[cs.method].step };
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
  const dur = method ? 1.5 : 0;
  return { P, truth, upTo, method, mstep, shown, solved, draw, claim, wrong, cmp, ghost, changed, dur };
}
