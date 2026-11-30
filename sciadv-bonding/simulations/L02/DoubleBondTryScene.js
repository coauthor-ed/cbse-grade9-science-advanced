/**
 * DoubleBondTryScene - Quill-look SVG scene for L02 blk-l02-s02 (3 beats).
 *
 * Shows finished BF3 with ALL 18 F lone-pair dots intact on every beat, pool = 0 / 24,
 * B = 6, every F = 8.
 *  - b0: Outside-pair chip glides toward the B-F gap, bounces gently off empty pool = 0,
 *        and rests back. Replay button: Offer outside pair (>=44px).
 *  - b1 (PM Q-63b): 2 gold dots from top F's lone pair glide via gapParkSvg to gap-edge
 *        and park behind the stop-bar dock. NO counter drops (B stays 6, all F stay 8,
 *        all 18 F lone dots intact). Replay button: Test lone pair (>=44px).
 *  - b2: BF3 shifts left; compact short-table card slides in showing Li (1->2), Be (2->4),
 *        and B (3->6) mini dot pairs animating into place, ending at rest.
 *
 * Exact data-narr IDs: pool, b-count, f-lones, gap-edge, short-table.
 */
import { SvgScene, fill, shade } from 'simulations/base/kit/SimSvg.js';
import { clamp01 } from 'simulations/base/kit/SimLook.js';
import {
  BOND_CSS, depthFieldSvg, atomDiscSvg, bondingPairSvg,
  lonePairSvg, emptySeatSvg, gapParkSvg, countBadgeSvg, electronDotSvg,
} from '../shared/BondingAtoms.js';
import { budgetCounterSvg } from '../shared/BudgetCounter.js';
import { QUILL_HOST_CSS, focusGroup, wireNarrationFocus } from '../shared/QuillHost.js';

const MAP3 = [{ idx: 0, dwellMs: null }, { idx: 1, dwellMs: null }, { idx: 2, dwellMs: null }];
const f1 = (v) => (Number.isFinite(v) ? v : 0).toFixed(1);
const easeOut = (t) => 1 - Math.pow(1 - clamp01(t), 3);
const easeInOut = (t) => {
  const x = clamp01(t);
  return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
};

const SHORT_ROWS = [
  { sym: 'Li', own: 1, count: 2, pairs: 1 },
  { sym: 'Be', own: 2, count: 4, pairs: 2 },
  { sym: 'B', own: 3, count: 6, pairs: 3 },
];

function mountBar(parent) {
  const el = document.createElement('div');
  el.className = 'dbt-bar';
  parent.appendChild(el);
  return el;
}

function outsideChipSvg(x, y, o = {}) {
  const w = o.w ?? 144;
  const h = o.h ?? 38;
  const dotR = o.dotR ?? 5.2;
  const rx = h / 2;
  const accent = o.hit ? 'var(--sim-warning)' : 'var(--sim-stroke)';
  return `<g transform="translate(${f1(x)} ${f1(y)})">`
    + `<rect x="${f1(-w / 2)}" y="${f1(-h / 2 + 3.5)}" width="${f1(w)}" height="${f1(h)}" rx="${f1(rx)}" ${fill(shade(accent, 55), 'opacity:0.65')}/>`
    + `<rect x="${f1(-w / 2)}" y="${f1(-h / 2)}" width="${f1(w)}" height="${f1(h)}" rx="${f1(rx)}" ${fill('var(--sim-bg-surface)', `stroke:${accent};stroke-width:2.2`)}/>`
    + electronDotSvg(-w / 2 + 20, 0, { kind: 'bond', r: dotR })
    + electronDotSvg(-w / 2 + 34, 0, { kind: 'bond', r: dotR })
    + `<text x="14" y="1" text-anchor="middle" dominant-baseline="central" `
    + `style="font-family:var(--sim-font);font-weight:800;font-size:${o.fontSize ?? 15}px;fill:var(--sim-label)">Outside pair</text>`
    + `</g>`;
}

function shortTableCardSvg(x, y, w, h, prog, o = {}) {
  const P = !!o.portrait;
  const p = clamp01(prog);
  const slideX = (1 - easeOut(Math.min(1, p * 2.2))) * (P ? 0 : 28);
  const slideY = (1 - easeOut(Math.min(1, p * 2.2))) * (P ? 18 : 0);
  const parts = [];

  parts.push(`<rect x="${f1(x)}" y="${f1(y + 4.5)}" width="${f1(w)}" height="${f1(h)}" rx="16" ${fill(shade('var(--sim-stroke)', 62), 'opacity:0.65')}/>`);
  parts.push(`<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" rx="16" ${fill('var(--sim-bg-surface)', 'stroke:var(--sim-stroke);stroke-width:2.4')}/>`);

  // Header
  const headH = P ? 32 : 36;
  parts.push(
    `<rect x="${f1(x + 12)}" y="${f1(y + 10)}" width="${f1(w - 24)}" height="${f1(headH - 6)}" rx="12" `
    + `${fill('color-mix(in oklab, var(--sim-warning) 18%, var(--sim-bg-surface))', 'stroke:var(--sim-warning);stroke-width:1.6')}/>`
  );
  parts.push(
    `<text x="${f1(x + w / 2)}" y="${f1(y + 10 + (headH - 6) / 2 + 1)}" text-anchor="middle" dominant-baseline="central" `
    + `style="font-family:var(--sim-font-display,var(--sim-font));font-weight:800;font-size:${P ? 16 : 18}px;fill:var(--sim-label)">Incomplete octets</text>`
  );

  const rowTop = y + headH + (P ? 14 : 18);
  const rowGap = P ? 46 : 64;
  const discR = P ? 16 : 18;
  const fontSz = P ? 17 : 19;

  SHORT_ROWS.forEach((row, idx) => {
    const ry = rowTop + idx * rowGap + discR;
    const rowStart = 0.16 + idx * 0.22;
    const rowProg = easeOut((p - rowStart) / 0.36);

    parts.push(atomDiscSvg(x + (P ? 32 : 38), ry, row.sym, { r: discR, fontSize: P ? 15 : 17 }));

    // Own -> Total reading
    const txtX = x + (P ? 96 : 114);
    parts.push(
      `<text x="${f1(txtX)}" y="${f1(ry + 1)}" text-anchor="middle" dominant-baseline="central" `
      + `style="font-family:var(--sim-font-display,var(--sim-font));font-weight:800;font-size:${fontSz}px;fill:var(--sim-label)">`
      + `<tspan style="fill:var(--sim-gold)">${row.own}</tspan>`
      + `<tspan style="fill:var(--sim-label-muted)"> \u2192 </tspan>`
      + `<tspan style="fill:var(--sim-warning)">${row.count}</tspan></text>`
    );

    // Mini shared dot pairs animating into place
    const pairsBaseX = x + (P ? 156 : 176);
    const pairStep = P ? 32 : 34;
    for (let k = 0; k < row.pairs; k++) {
      const kp = easeOut((rowProg * row.pairs) - k * 0.65);
      const px = pairsBaseX + k * pairStep + (1 - kp) * 18;
      const py = ry;
      const op = kp <= 0.02 ? 0 : Math.min(1, kp * 1.3);
      if (op > 0.01) {
        parts.push(
          `<g style="opacity:${op.toFixed(2)}">`
          + `<rect x="${f1(px - 12)}" y="${f1(py - 8)}" width="24" height="16" rx="8" `
          + `${fill('color-mix(in oklab, var(--sim-electron) 22%, transparent)', 'stroke:var(--sim-electron);stroke-width:1.4')}/>`
          + electronDotSvg(px - 5, py, { kind: 'bond', r: 4.2 })
          + electronDotSvg(px + 5, py, { kind: 'bond', r: 4.2 })
          + `</g>`
        );
      }
    }
  });

  return focusGroup('short-table', parts.join(''), {
    transform: `translate(${f1(slideX)} ${f1(slideY)})`,
  });
}

export class DoubleBondTryScene extends SvgScene {
  static CONTINUOUS = false;
  static BEAT_STEP_MAP = MAP3;
  static CONTROLS = [];
  static WIDTH = 660;
  static HEIGHT = 448;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 548;
  static ARIA_LABEL = 'Boron trifluoride with an empty electron pool reading 0 of 24. Boron counts 6 and every fluorine counts 8 with all 18 lone dots shown. An outside-pair offer bounces off the empty pool, a fluorine lone pair tests the gap edge behind a stop-bar without changing any count, and a table compares Li, Be, and B incomplete octets.';

  async setup() {
    this._animKind = null; // 'offer' | 'park' | 'table' | null
    this._animDur = 0.9;
    this._animGen = 0;
    this._parked = false;
    this._narrCss = wireNarrationFocus(this, ['pool', 'b-count', 'f-lones', 'gap-edge', 'short-table']);
    await super.setup();
    this._bar = mountBar(this.root);
    this._onClick = (e) => {
      const btn = e.target instanceof Element ? e.target.closest('[data-region]') : null;
      if (!btn || btn.disabled) return;
      const reg = btn.dataset.region;
      if (reg === 'offer') this._runAnim('offer', 0.96);
      else if (reg === 'park') this._runAnim('park', 0.88);
      else if (reg === 'table') this._runAnim('table', 0.95);
    };
    this.root?.addEventListener('click', this._onClick);
    this.repaint();
  }

  destroy() {
    this.root?.removeEventListener('click', this._onClick);
    super.destroy();
  }

  enter(idx) {
    this._animGen += 1;
    this._animKind = null;
    if (idx === 0) {
      this._parked = false;
      this._runAnim('offer', 0.96, false);
    } else if (idx === 1) {
      this._parked = true;
      this._runAnim('park', 0.88, false);
    } else {
      this._parked = false;
      this._runAnim('table', 0.95, false);
    }
  }

  _runAnim(kind, durSec, shouldRepaint = true) {
    const gen = ++this._animGen;
    this._animKind = kind;
    this._animDur = durSec;
    if (kind === 'park') this._parked = true;
    if (shouldRepaint) this.repaint();
    this.play(durSec);
    this.after(durSec + 0.05, () => {
      if (this._animGen !== gen) return;
      this._animKind = null;
      this.repaint();
    });
  }

  stageHeight(st) {
    if (st.portrait) return this.stepIndex === 2 ? 454 : 408;
    return 356;
  }

  geo(st) {
    const P = st.portrait;
    const W = st.W;
    const H = st.H;
    const isTable = this.stepIndex === 2;

    const bR = P ? 21 : (isTable ? 22 : 25);
    const fR = P ? 19 : (isTable ? 19 : 22);
    const dotR = P ? 4.6 : (isTable ? 4.6 : 5.2);
    const spread = P ? 10 : (isTable ? 10 : 11.5);
    const loneDist = P ? 29 : (isTable ? 29 : 33);
    const arm = P ? (isTable ? 74 : 84) : (isTable ? 84 : 96);

    const bx = P ? W / 2 : (isTable ? 166 : 206);
    const by = P ? (isTable ? 140 : 162) : 190;

    const aTop = -Math.PI / 2;
    const aBL = (150 * Math.PI) / 180;
    const aBR = (30 * Math.PI) / 180;

    const fTop = {
      id: 'top',
      x: bx + Math.cos(aTop) * arm,
      y: by + Math.sin(aTop) * arm,
      lones: [aTop, Math.PI, 0], // index 2 (0 rad = right) glides to gap-edge on b1
      badge: { x: bx - (P ? 74 : (isTable ? 74 : 82)), y: by + Math.sin(aTop) * arm },
    };
    const fBL = {
      id: 'bl',
      x: bx + Math.cos(aBL) * arm,
      y: by + Math.sin(aBL) * arm,
      lones: [aBL - 1.08, aBL, aBL + 1.08],
      badge: { x: bx + Math.cos(aBL) * arm - (P ? 56 : (isTable ? 54 : 60)), y: by + Math.sin(aBL) * arm - (P ? 42 : 44) },
    };
    const fBR = {
      id: 'br',
      x: bx + Math.cos(aBR) * arm,
      y: by + Math.sin(aBR) * arm,
      lones: [aBR - 1.08, aBR, aBR + 1.08],
      badge: { x: bx + Math.cos(aBR) * arm + (P ? 56 : (isTable ? 54 : 60)), y: by + Math.sin(aBR) * arm - (P ? 42 : 44) },
    };

    const atomsF = [fTop, fBL, fBR];
    const bBadge = { x: bx, y: by + (P ? 50 : (isTable ? 50 : 56)) };

    // Top F right lone pair anchor -> gap-edge park position beside top B-F bond
    const parkFrom = { x: fTop.x + loneDist, y: fTop.y };
    const topMidY = (by + fTop.y) / 2;
    const parkTo = { x: bx + (P ? 36 : 40), y: topMidY - 2 };

    // Pool box (strictly inside inner depthField right edge W - 18)
    const poolW = P ? W - 32 : 216;
    const pool = P
      ? { x: 16, y: 282, w: poolW }
      : { x: W - 18 - poolW, y: 30, w: poolW };

    // Outside-pair chip home & bounce barrier
    const offerHome = P
      ? { x: W / 2, y: 376 }
      : { x: pool.x + pool.w / 2, y: 204 };
    const offerBounce = P
      ? { x: bx + 38, y: topMidY + 16 }
      : { x: bx + 100, y: topMidY + 12 };

    // Short-table card rect (b2, strictly inside inner depthField right edge W - 18)
    const tableW = P ? W - 32 : 284;
    const table = P
      ? { x: 16, y: 250, w: tableW, h: 192 }
      : { x: W - 18 - tableW, y: 42, w: tableW, h: 266 };

    const badgeFont = P ? 17 : 18;
    return {
      P, W, H, isTable, bx, by, bR, fR, dotR, spread, loneDist, arm,
      atomsF, fTop, bBadge, parkFrom, parkTo, pool, offerHome, offerBounce, table, badgeFont,
    };
  }

  paint(st) {
    const g = this.geo(st);
    const stepIdx = this.stepIndex;
    const isParkBeat = stepIdx === 1;
    const isOfferAnim = this._animKind === 'offer';
    const isParkAnim = this._animKind === 'park';
    const isTableAnim = this._animKind === 'table';

    const parts = [];
    parts.push(depthFieldSvg(g.W, g.H, { pad: 6, rx: 18 }));

    // 3 shared B-F bonding pairs (6 bonding dots)
    for (const fa of g.atomsF) {
      parts.push(bondingPairSvg(g.bx, g.by, fa.x, fa.y, {
        mode: 'dots', dotR: g.dotR, spread: g.spread,
      }));
    }

    // All 18 F lone-pair dots wrapped in data-narr="f-lones"
    const loneParts = [];
    for (const fa of g.atomsF) {
      fa.lones.forEach((ang, li) => {
        // On b1, top F's right lone pair (li === 2) glides via gapParkSvg (still a gold lone pair, 18 total!)
        if (isParkBeat && fa.id === 'top' && li === 2) return;
        loneParts.push(lonePairSvg(fa.x, fa.y, ang, g.loneDist, { r: g.dotR * 0.94, spread: g.spread }));
      });
    }
    // On b1 settled (after animation), render the parked lone pair inside gap-edge AND preserve all 18 lone dots
    if (isParkBeat && !isParkAnim) {
      loneParts.push(gapParkSvg(g.parkFrom, g.parkTo, {
        progress: 1,
        r: g.dotR * 0.94,
        spread: g.spread,
        narr: 'gap-edge',
        label: g.P ? 'Gap edge' : 'Parks here',
        labelDx: g.P ? 46 : 54,
        labelDy: 4,
      }));
    } else if (!isParkBeat) {
      // Subtle gap-edge anchor on non-park beats so the target region stays clean
      parts.push(focusGroup('gap-edge', emptySeatSvg(g.parkTo.x, g.parkTo.y, {
        count: 2, r: g.dotR * 0.9, spread: g.spread, ang: Math.PI / 2, color: 'var(--sim-annot)',
      }), { dim: 0.45 }));
    }
    parts.push(focusGroup('f-lones', loneParts.join('')));

    // 3 F discs + their 8 count badges (NEVER drop from 8!)
    for (const fa of g.atomsF) {
      parts.push(atomDiscSvg(fa.x, fa.y, 'F', { r: g.fR }));
      parts.push(countBadgeSvg(fa.badge.x, fa.badge.y, 8, {
        status: 'ok', fontSize: g.badgeFont,
      }));
    }

    // Boron disc + B=6 count badge (data-narr="b-count")
    parts.push(atomDiscSvg(g.bx, g.by, 'B', { r: g.bR }));
    parts.push(countBadgeSvg(g.bBadge.x, g.bBadge.y, 6, {
      status: 'short', fontSize: g.badgeFont, narr: 'b-count',
    }));

    // Right / lower panel by beat
    if (stepIdx < 2) {
      const poolWidget = budgetCounterSvg(g.pool.x, g.pool.y, {
        total: 24,
        remaining: 0,
        width: g.pool.w,
        title: 'Electron pool',
        formula: g.P ? '' : '3 + 3\u00d77 = 24',
        narr: 'pool',
      });
      parts.push(poolWidget.svg);

      if (stepIdx === 0 && !isOfferAnim) {
        parts.push(outsideChipSvg(g.offerHome.x, g.offerHome.y, {
          w: g.P ? 148 : 156, h: 38, dotR: g.dotR * 0.9, fontSize: g.P ? 15 : 16,
        }));
      }

      if (stepIdx === 1 && !g.P) {
        // Compact PM Q-63b status card below pool on desktop (no prose repetition, just readings)
        const sx = g.pool.x;
        const sy = g.pool.y + 132;
        const sw = g.pool.w;
        const sh = 76;
        parts.push(`<rect x="${f1(sx)}" y="${f1(sy + 4)}" width="${f1(sw)}" height="${f1(sh)}" rx="14" ${fill(shade('var(--sim-warning)', 55), 'opacity:0.5')}/>`);
        parts.push(`<rect x="${f1(sx)}" y="${f1(sy)}" width="${f1(sw)}" height="${f1(sh)}" rx="14" ${fill('var(--sim-bg-surface)', 'stroke:var(--sim-warning);stroke-width:2.2')}/>`);
        parts.push(
          `<text x="${f1(sx + sw / 2)}" y="${f1(sy + 28)}" text-anchor="middle" `
          + `style="font-family:var(--sim-font-display,var(--sim-font));font-weight:800;font-size:18px;fill:var(--sim-label)">B = 6  \u00b7  F = 8</text>`
        );
        parts.push(
          `<text x="${f1(sx + sw / 2)}" y="${f1(sy + 54)}" text-anchor="middle" `
          + `style="font-family:var(--sim-font);font-weight:800;font-size:15px;fill:var(--sim-warning)">Counts stay unchanged</text>`
        );
      }
    } else if (!isTableAnim) {
      parts.push(shortTableCardSvg(g.table.x, g.table.y, g.table.w, g.table.h, 1, { portrait: g.P }));
    }

    // Inline control bar (>=44px tap targets)
    if (this._bar) {
      if (stepIdx === 0) {
        this._bar.innerHTML = `<button type="button" class="dbt-act dbt-act--primary" data-region="offer">Offer outside pair</button>`;
      } else if (stepIdx === 1) {
        this._bar.innerHTML = `<button type="button" class="dbt-act dbt-act--primary" data-region="park">Test lone pair</button>`;
      } else {
        this._bar.innerHTML = `<button type="button" class="dbt-act dbt-act--quiet" data-region="table">Replay table</button>`;
      }
    }

    return { svg: parts.join(''), over: '', head: '' };
  }

  animate(st, t) {
    if (!this._animKind) return;
    const g = this.geo(st);
    const p = clamp01(t / Math.max(0.01, this._animDur));

    if (this._animKind === 'offer') {
      // Glide toward B-F gap (0..0.44), bounce off empty pool = 0 barrier (0.44..0.56), return home (0.56..1)
      let frac;
      let hit = false;
      if (p < 0.44) {
        frac = easeInOut(p / 0.44);
      } else if (p < 0.56) {
        hit = true;
        const bp = (p - 0.44) / 0.12;
        frac = 1 - Math.sin(bp * Math.PI) * 0.12;
      } else {
        frac = 1 - easeOut((p - 0.56) / 0.44);
      }
      const arc = Math.sin(frac * Math.PI) * -22;
      const cx = g.offerHome.x + (g.offerBounce.x - g.offerHome.x) * frac;
      const cy = g.offerHome.y + (g.offerBounce.y - g.offerHome.y) * frac + arc;

      const chipEl = this.live.shape('offer-chip', 'g', {
        html: outsideChipSvg(0, 0, {
          w: g.P ? 148 : 156, h: 38, dotR: g.dotR * 0.9, fontSize: g.P ? 15 : 16, hit,
        }),
      });
      this.live.attrs(chipEl, { transform: `translate(${f1(cx)} ${f1(cy)})` });

      if (p > 0.34 && p < 0.68) {
        const ringP = clamp01((p - 0.34) / 0.34);
        const rad = 14 + ringP * 22;
        const op = Math.max(0, 1 - ringP);
        const ring = this.live.shape('bounce-ring', 'circle');
        this.live.attrs(ring, {
          cx: f1(g.offerBounce.x),
          cy: f1(g.offerBounce.y),
          r: f1(rad),
          style: `fill:none;stroke:var(--sim-warning);stroke-width:3;stroke-dasharray:5 4;opacity:${op.toFixed(2)}`,
        });
      }
      return;
    }

    if (this._animKind === 'park') {
      const moveP = easeOut(p / 0.88);
      const parkEl = this.live.shape('gap-park-live', 'g', {
        html: gapParkSvg(g.parkFrom, g.parkTo, {
          progress: moveP,
          r: g.dotR * 0.94,
          spread: g.spread,
          narr: 'gap-edge',
          label: moveP > 0.72 ? (g.P ? 'Gap edge' : 'Parks here') : '',
          labelDx: g.P ? 46 : 54,
          labelDy: 4,
        }),
      });
      this.live.attrs(parkEl, { opacity: '1' });
      return;
    }

    if (this._animKind === 'table') {
      const tblEl = this.live.shape('short-table-live', 'g', {
        html: shortTableCardSvg(g.table.x, g.table.y, g.table.w, g.table.h, p, { portrait: g.P }),
      });
      this.live.attrs(tblEl, { opacity: '1' });
    }
  }

  testState() {
    return {
      step: this.stepIndex,
      pool: 0,
      totalDots: 24,
      sharedDots: 6,
      loneDots: 18,
      b: 6,
      f: [8, 8, 8],
      parkedAtEdge: this._parked,
      shortTable: this.stepIndex === 2,
      animating: !!this._animKind,
    };
  }

  css() {
    return BOND_CSS + QUILL_HOST_CSS + (this._narrCss || '') + `
.dbt-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: var(--sim-space-2, 8px);
  padding: var(--sim-space-2, 8px) var(--sim-space-2, 8px) var(--sim-space-1, 4px);
}
.dbt-act {
  min-height: 44px;
  min-width: 148px;
  padding: 0 20px;
  border-radius: 999px;
  border: 2.5px solid var(--sim-stroke);
  font: 800 16px/1 var(--sim-font);
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
.dbt-act--primary {
  background: var(--sim-accent);
  color: var(--sim-ink-on-accent, var(--sim-bg-surface));
  box-shadow: 0 4px 0 color-mix(in oklab, var(--sim-accent) 55%, black);
}
.dbt-act--quiet {
  background: var(--sim-bg-surface);
  color: var(--sim-label);
  box-shadow: 0 4px 0 var(--sim-stroke);
}
.dbt-act:focus-visible {
  outline: 3px solid var(--sim-accent);
  outline-offset: 2px;
}
`;
  }
}
