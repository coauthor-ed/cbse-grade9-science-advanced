/**
 * ManyAtomsScene - Why localised shared pairs run out as atoms multiply
 * (sciadv-bonding L02, blk-l02-s07, 3 beats; 1 outer electron per atom).
 *
 * Beat 0: Animates 2 atoms (1 dot each) sharing 1 pair across 1 edge -> expands smoothly to
 *         2x2 (4 atoms, 4 edges); dots leave atoms into 2 solid shared edges while 2 edges stay
 *         dashed empty; edge-tally ticks Pairs: 2 / Edges: 4 (2 empty).
 * Beat 1: Animates 2x2 expanding to 4x4 (16 atoms, 24 edges); 16 dots leave atoms into 8 solid
 *         edges while 16 empty-edges pulse dashed empty; tally ticks Pairs: 8 / Edges: 24 (16 empty).
 * Beat 2: Animates 4x4 expanding to full 4x6 = 24 atoms (38 edges); 24 dots leave atoms into 12
 *         solid edges while 26 dashed empty edges dominate (Pairs: 12 / Edges: 38 (26 empty)).
 *
 * Zero forward references: no metal, no sea, no cation '+' signs, no element symbols.
 */
import { SvgScene, stroke, fill } from 'simulations/base/kit/SimSvg.js';
import { reducedMotion } from 'simulations/base/kit/SimAnim.js';
import { na } from 'simulations/base/kit/SimNarration.js';
import {
  BOND_CSS,
  depthFieldSvg,
  cushionDiscSvg,
  bondingPairSvg,
  electronDotSvg,
  liveElectron,
} from '../shared/BondingAtoms.js';
import { budgetDrainValue } from '../shared/BudgetCounter.js';
import { wireNarrationFocus } from '../shared/QuillHost.js';

const MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
];

// Four grid configurations, each with 1 valence electron per atom -> floor(n/2) disjoint pairs.
const GRIDS = {
  pair: { rows: 1, cols: 2, n: 2, pairs: 1, edges: 1, empty: 0, label: '1 × 2' },
  g2x2: { rows: 2, cols: 2, n: 4, pairs: 2, edges: 4, empty: 2, label: '2 × 2' },
  g4x4: { rows: 4, cols: 4, n: 16, pairs: 8, edges: 24, empty: 16, label: '4 × 4' },
  g4x6: { rows: 4, cols: 6, n: 24, pairs: 12, edges: 38, empty: 26, label: '4 × 6' },
};
const STAGE_KEYS = ['g2x2', 'g4x4', 'g4x6'];
const STAGE_DUR = [1.85, 1.75, 1.85];

const f1 = (v) => Number(v).toFixed(1);
const clamp01 = (v) => (v <= 0 ? 0 : v >= 1 ? 1 : v);
const easeOut = (u) => 1 - (1 - clamp01(u)) ** 3;

function buildGridGeo(box, spec, portrait) {
  const { rows, cols } = spec;
  const padX = cols >= 6 ? (portrait ? 22 : 34) : cols >= 4 ? (portrait ? 30 : 48) : (portrait ? 54 : 140);
  const padY = rows >= 4 ? (portrait ? 22 : 26) : (portrait ? 46 : 44);
  const maxW = Math.max(80, box.w - padX * 2);
  const innerH = Math.max(60, box.h - padY * 2);
  const innerW = cols === 2 ? Math.min(maxW, innerH * 1.18) : maxW;
  const dx = cols > 1 ? innerW / (cols - 1) : 0;
  const dy = rows > 1 ? innerH / (rows - 1) : 0;
  const ox = box.x + (box.w - (cols - 1) * dx) / 2;
  const oy = box.y + (box.h - (rows - 1) * dy) / 2;

  const rBase = cols >= 6 ? (portrait ? 11.5 : 14.5)
    : cols >= 4 ? (portrait ? 13.5 : 16.5)
    : (portrait ? 22 : 26);

  const atoms = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      atoms.push({ idx: r * cols + c, r, c, x: ox + c * dx, y: oy + r * dy });
    }
  }

  // Disjoint matching: pair (r, 2k) with (r, 2k+1) -> each atom spends its 1 outer electron in 1 shared pair.
  const filledEdges = [];
  const emptyEdges = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const a = atoms[r * cols + c];
      if (c + 1 < cols) {
        const b = atoms[r * cols + c + 1];
        if (c % 2 === 0) filledEdges.push({ a, b, orient: 'h' });
        else emptyEdges.push({ a, b, orient: 'h' });
      }
      if (r + 1 < rows) {
        const b = atoms[(r + 1) * cols + c];
        emptyEdges.push({ a, b, orient: 'v' });
      }
    }
  }

  const dotR = cols >= 6 ? (portrait ? 3.5 : 4.2) : cols >= 4 ? (portrait ? 4.0 : 4.8) : (portrait ? 5.2 : 6.0);
  const spread = dotR * 2.15;
  return { spec, atoms, filledEdges, emptyEdges, r: rBase, dotR, spread };
}

function filledEdgeSvg(edge, r, dotR, spread, progress = 1) {
  const { a, b } = edge;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.max(1, Math.hypot(dx, dy));
  const ux = dx / len;
  const uy = dy / len;
  const pad = r + 2;
  const bridge = len > pad * 2 + 4
    ? `<line x1="${f1(a.x + ux * pad)}" y1="${f1(a.y + uy * pad)}" x2="${f1(b.x - ux * pad)}" y2="${f1(b.y - uy * pad)}" `
      + `${stroke('var(--sim-electron)', 3.2, `opacity:${(0.85 * clamp01(progress)).toFixed(2)}`)}/>`
    : '';
  return bridge + bondingPairSvg(a.x, a.y, b.x, b.y, {
    order: 1,
    mode: 'dots',
    dotR,
    spread,
    progress,
  });
}

function emptyEdgeSvg(edge, r, pulse, alphaVal = 1) {
  const { a, b } = edge;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.max(1, Math.hypot(dx, dy));
  const ux = dx / len;
  const uy = dy / len;
  const pad = r + 3;
  if (len <= pad * 2 + 2) return '';
  const x0 = a.x + ux * pad;
  const y0 = a.y + uy * pad;
  const x1 = b.x - ux * pad;
  const y1 = b.y - uy * pad;
  const cls = pulse ? ' class="ma-empty-pulse"' : '';
  return `<line${cls} x1="${f1(x0)}" y1="${f1(y0)}" x2="${f1(x1)}" y2="${f1(y1)}" `
    + `${stroke('var(--sim-annot)', 2.4, `stroke-dasharray:6 5;opacity:${alphaVal.toFixed(2)}`)}/>`;
}

function tallyCardSvg(x, y, w, h, data, portrait) {
  const { atoms, pairs, edges, empty, gridLabel } = data;
  const hasShortage = empty > 0;
  const rimCol = hasShortage ? 'var(--sim-annot)' : 'var(--sim-good)';
  const pillBg = hasShortage ? 'var(--sim-annot)' : 'var(--sim-good)';
  const pillText = hasShortage ? `${empty} empty` : '0 empty';
  const mainFs = portrait ? 15 : 16;
  const subFs = 14;
  const pillW = portrait ? 86 : 96;
  const pillH = 28;
  const pillX = x + w - pillW - 10;
  const pillY = y + (h - pillH) / 2;

  return `<g${na('edge-tally')}>`
    + `<rect x="${f1(x)}" y="${f1(y + 3.5)}" width="${f1(w)}" height="${f1(h)}" rx="14" ${fill('color-mix(in oklab, var(--sim-stroke) 45%, var(--sim-bg-deep))', 'opacity:0.7')}/>`
    + `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" rx="14" ${fill('var(--sim-bg-surface)', `stroke:${rimCol};stroke-width:2.2`)}/>`
    + `<text x="${f1(x + 12)}" y="${f1(y + (portrait ? 20 : 22))}" `
    + `style="font-family:var(--sim-font-display,var(--sim-font));font-weight:800;font-size:${mainFs}px;font-variant-numeric:tabular-nums;fill:var(--sim-label)">`
    + `Pairs: ${pairs} / Edges: ${edges}</text>`
    + `<text x="${f1(x + 12)}" y="${f1(y + (portrait ? 39 : 42))}" `
    + `style="font-family:var(--sim-font);font-weight:700;font-size:${subFs}px;fill:var(--sim-label-muted)">`
    + `${gridLabel} grid (${atoms} atoms, 1 e each)</text>`
    + `<rect x="${f1(pillX)}" y="${f1(pillY + 2)}" width="${f1(pillW)}" height="${f1(pillH)}" rx="14" ${fill('color-mix(in oklab, var(--sim-stroke) 55%, black)', 'opacity:0.45')}/>`
    + `<rect x="${f1(pillX)}" y="${f1(pillY)}" width="${f1(pillW)}" height="${f1(pillH)}" rx="14" ${fill(pillBg)}/>`
    + `<text x="${f1(pillX + pillW / 2)}" y="${f1(pillY + pillH / 2 + 1)}" text-anchor="middle" dominant-baseline="central" `
    + `style="font-family:var(--sim-font-display,var(--sim-font));font-weight:800;font-size:${portrait ? 14 : 15}px;font-variant-numeric:tabular-nums;fill:var(--sim-bg-surface)">`
    + `${pillText}</text>`
    + `</g>`;
}

export class ManyAtomsScene extends SvgScene {
  static CONTINUOUS = false;
  static BEAT_STEP_MAP = MAP;
  static CONTROLS = [];
  static WIDTH = 680;
  static HEIGHT = 470;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 530;
  static ARIA_LABEL = 'Identical atoms each carrying 1 outer electron grow from 2 to 4 (2 by 2), 16 (4 by 4), and 24 (4 by 6); localised shared pairs fill at most half as many edges as atoms, leaving 2, 16, and then 26 neighbour edges empty.';

  _stage = 0;
  _animating = false;
  _animDur = 1.85;
  _focusCss = '';
  _btnGrow = null;
  _btnReplay = null;

  stageHeight(st) {
    return st.portrait ? 392 : 374;
  }

  async setup() {
    this._focusCss = wireNarrationFocus(
      this,
      ['atom-grid', 'edge-tally', 'empty-edges'],
      '[data-narr]',
    );
    await super.setup();
    const bar = document.createElement('div');
    bar.className = 'ma-bar';
    bar.innerHTML = ''
      + '<button type="button" class="ma-btn ma-btn--primary" data-act="grow">Grow grid</button>'
      + '<button type="button" class="ma-btn" data-act="replay">Replay</button>';
    this.root.appendChild(bar);
    this._btnGrow = bar.querySelector('[data-act="grow"]');
    this._btnReplay = bar.querySelector('[data-act="replay"]');
    bar.addEventListener('click', (e) => {
      const btn = e.target?.closest?.('[data-act]');
      if (!btn) return;
      if (btn.dataset.act === 'grow') this._growStage();
      else if (btn.dataset.act === 'replay') this._replayStage();
    });
    this._syncButtons();
  }

  enter(stepIdx) {
    const s = Math.max(0, Math.min(2, stepIdx | 0));
    this._stage = s;
    this._startMotion(s);
    this._syncButtons();
  }

  _startMotion(stageIdx) {
    this._animDur = STAGE_DUR[stageIdx] ?? 1.8;
    if (reducedMotion()) {
      this._animating = false;
      return;
    }
    this._animating = true;
    this.clockReset();
    this.play(this._animDur + 0.08);
  }

  _growStage() {
    this._stage = (this._stage + 1) % 3;
    this._startMotion(this._stage);
    this._syncButtons();
    this.repaint();
    if (this._animating) this.play(this._animDur + 0.08);
  }

  _replayStage() {
    this._startMotion(this._stage);
    this._syncButtons();
    this.repaint();
    if (this._animating) this.play(this._animDur + 0.08);
  }

  _syncButtons() {
    if (!this._btnGrow) return;
    const labels = ['Grow to 4 × 4', 'Grow to 4 × 6', 'Reset to 2 × 2'];
    this._btnGrow.textContent = labels[this._stage] ?? 'Grow grid';
  }

  layoutBoxes(st) {
    const P = st.portrait;
    const W = st.W;
    const H = st.H;
    const tallyH = P ? 54 : 58;
    const tally = { x: 10, y: 8, w: W - 20, h: tallyH };
    const board = { x: 10, y: tally.y + tally.h + 10, w: W - 20, h: H - (tally.y + tally.h + 18) };
    return { P, W, H, tally, board };
  }

  _renderSettledGrid(boxes, gridKey) {
    const spec = GRIDS[gridKey];
    const gg = buildGridGeo(boxes.board, spec, boxes.P);
    const parts = [];

    // Background field
    parts.push(depthFieldSvg(boxes.W, boxes.H, {
      x: boxes.board.x,
      y: boxes.board.y,
      w: boxes.board.w,
      h: boxes.board.h,
      rx: 18,
    }));

    // Empty dashed edges (data-narr="empty-edges")
    const emptyInner = gg.emptyEdges.map((e) => emptyEdgeSvg(e, gg.r, false, 0.92)).join('');

    // Filled shared pairs (full-span bond bridge + cyan shared pair capsule)
    const filledInner = gg.filledEdges.map((e) => filledEdgeSvg(e, gg.r, gg.dotR, gg.spread, 1)).join('');

    // Identical generic atom discs (NO element symbol, NO '+' sign, NO faces)
    const atomInner = gg.atoms.map((a) => cushionDiscSvg(a.x, a.y, gg.r, 'var(--sim-series-1)', {
      lift: Math.max(1.5, gg.r * 0.14),
      rimW: Math.max(1.8, gg.r * 0.12),
    })).join('');

    // Wrap atom-grid and nested empty-edges so both Focus cues resolve cleanly
    parts.push(
      `<g${na('atom-grid')}>`
      + `<g${na('empty-edges')}>${emptyInner}</g>`
      + filledInner
      + atomInner
      + `</g>`
    );

    // Top edge-tally card
    parts.push(tallyCardSvg(boxes.tally.x, boxes.tally.y, boxes.tally.w, boxes.tally.h, {
      atoms: spec.n,
      pairs: spec.pairs,
      edges: spec.edges,
      empty: spec.empty,
      gridLabel: spec.label,
    }, boxes.P));

    return parts.join('');
  }

  paint(st) {
    const boxes = this.layoutBoxes(st);
    const key = STAGE_KEYS[this._stage];
    if (!this._animating) {
      return { svg: this._renderSettledGrid(boxes, key) };
    }
    // During animation: render clean field + empty Focus anchors while live layer animates every atom/edge/dot.
    const svg = depthFieldSvg(boxes.W, boxes.H, {
      x: boxes.board.x,
      y: boxes.board.y,
      w: boxes.board.w,
      h: boxes.board.h,
      rx: 18,
    })
      + `<g${na('atom-grid')}><g${na('empty-edges')}></g></g>`
      + `<g${na('edge-tally')}></g>`;
    return { svg };
  }

  animate(st, t) {
    if (!this._animating) return;
    const live = this.live;
    if (live.skipping || t >= this._animDur) {
      this._animating = false;
      live.reset();
      this.repaint();
      return;
    }

    const boxes = this.layoutBoxes(st);
    const stage = this._stage;

    if (stage === 0) {
      // Beat 0: Phase A (0..0.55s) 1x2 atoms share 1 pair; Phase B (0.55..1.20s) expand 1x2 -> 2x2;
      // Phase C (1.20..1.80s) 4 dots leave atoms into 2 solid edges while 2 empty edges draw dashed.
      const gPair = buildGridGeo(boxes.board, GRIDS.pair, boxes.P);
      const g2 = buildGridGeo(boxes.board, GRIDS.g2x2, boxes.P);

      if (t < 0.55) {
        const u = easeOut(t / 0.50);
        const e0 = gPair.filledEdges[0];
        const mx = (e0.a.x + e0.b.x) / 2;
        const my = (e0.a.y + e0.b.y) / 2;
        const body = live.shape('ma-body', 'g');
        body.innerHTML = ''
          + filledEdgeSvg(e0, gPair.r, gPair.dotR, gPair.spread, u)
          + gPair.atoms.map((a) => cushionDiscSvg(a.x, a.y, gPair.r, 'var(--sim-series-1)')).join('')
          + tallyCardSvg(boxes.tally.x, boxes.tally.y, boxes.tally.w, boxes.tally.h, {
              atoms: 2, pairs: u > 0.5 ? 1 : 0, edges: 1, empty: 0, gridLabel: '1 × 2',
            }, boxes.P);
        // 2 dots sliding from atoms into the shared pair
        const dA = { x: e0.a.x + (mx - e0.a.x) * u, y: e0.a.y + (my - gPair.spread / 2 - e0.a.y) * u };
        const dB = { x: e0.b.x + (mx - e0.b.x) * u, y: e0.b.y + (my + gPair.spread / 2 - e0.b.y) * u };
        liveElectron(live, 'm0', dA.x, dA.y, { kind: 'bond', r: gPair.dotR, alpha: u > 0.9 ? 0 : 1 });
        liveElectron(live, 'm1', dB.x, dB.y, { kind: 'bond', r: gPair.dotR, alpha: u > 0.9 ? 0 : 1 });
        live.more();
        return;
      }

      const uExp = easeOut((t - 0.55) / 0.62);
      const uShare = easeOut((t - 1.18) / 0.60);
      const rNow = gPair.r + (g2.r - gPair.r) * uExp;
      const curAtoms = g2.atoms.map((dst, i) => {
        const src = i < 2 ? gPair.atoms[i] : { x: dst.x, y: boxes.board.y + boxes.board.h - 14 };
        return { x: src.x + (dst.x - src.x) * uExp, y: src.y + (dst.y - src.y) * uExp };
      });
      const body = live.shape('ma-body', 'g');
      let inner = '';
      if (uShare > 0.02) {
        inner += g2.emptyEdges.map((e) => emptyEdgeSvg(e, rNow, true, uShare * 0.92)).join('');
        inner += g2.filledEdges.map((e) => filledEdgeSvg(e, rNow, g2.dotR, g2.spread, uShare)).join('');
      }
      inner += curAtoms.map((a) => cushionDiscSvg(a.x, a.y, rNow, 'var(--sim-series-1)')).join('');
      if (uShare < 0.15) {
        inner += curAtoms.map((a) => electronDotSvg(a.x, a.y - rNow - 6, { kind: 'bond', r: g2.dotR * 0.9 })).join('');
      }
      inner += tallyCardSvg(boxes.tally.x, boxes.tally.y, boxes.tally.w, boxes.tally.h, {
        atoms: budgetDrainValue(2, 4, uExp),
        pairs: budgetDrainValue(1, 2, uShare),
        edges: budgetDrainValue(1, 4, uExp),
        empty: budgetDrainValue(0, 2, uShare),
        gridLabel: '2 × 2',
      }, boxes.P);
      body.innerHTML = inner;
      if (uShare >= 0.15 && uShare < 0.95) {
        g2.filledEdges.forEach((e, idx) => {
          const mx = (e.a.x + e.b.x) / 2;
          const my = (e.a.y + e.b.y) / 2;
          const p0 = { x: e.a.x + (mx - e.a.x) * uShare, y: (e.a.y - rNow - 6) + (my - g2.spread / 2 - (e.a.y - rNow - 6)) * uShare };
          const p1 = { x: e.b.x + (mx - e.b.x) * uShare, y: (e.b.y - rNow - 6) + (my + g2.spread / 2 - (e.b.y - rNow - 6)) * uShare };
          liveElectron(live, `b0a-${idx}`, p0.x, p0.y, { kind: 'bond', r: g2.dotR });
          liveElectron(live, `b0b-${idx}`, p1.x, p1.y, { kind: 'bond', r: g2.dotR });
        });
      }
      live.more();
      return;
    }

    // Beats 1 (2x2 -> 4x4) and 2 (4x4 -> 4x6): Phase 1 expand grid; Phase 2 dots leave atoms into solid edges while empty edges pulse dashed
    const fromKey = stage === 1 ? 'g2x2' : 'g4x4';
    const toKey = stage === 1 ? 'g4x4' : 'g4x6';
    const gFrom = buildGridGeo(boxes.board, GRIDS[fromKey], boxes.P);
    const gTo = buildGridGeo(boxes.board, GRIDS[toKey], boxes.P);
    const splitT = 0.85;
    const uExp = easeOut(t / splitT);
    const uShare = easeOut((t - splitT) / (this._animDur - splitT - 0.05));
    const rNow = gFrom.r + (gTo.r - gFrom.r) * uExp;
    const cx = boxes.board.x + boxes.board.w / 2;
    const cy = boxes.board.y + boxes.board.h / 2;

    const curAtoms = gTo.atoms.map((dst, i) => {
      const src = i < gFrom.atoms.length
        ? gFrom.atoms[i]
        : { x: cx + (dst.x - cx) * 0.45, y: cy + (dst.y - cy) * 0.45 };
      return { x: src.x + (dst.x - src.x) * uExp, y: src.y + (dst.y - src.y) * uExp };
    });

    const body = live.shape('ma-body', 'g');
    let inner = '';
    if (uShare > 0.02) {
      inner += gTo.emptyEdges.map((e) => emptyEdgeSvg(e, rNow, true, uShare * 0.92)).join('');
      inner += gTo.filledEdges.map((e) => filledEdgeSvg(e, rNow, gTo.dotR, gTo.spread, uShare)).join('');
    }
    inner += curAtoms.map((a) => cushionDiscSvg(a.x, a.y, rNow, 'var(--sim-series-1)', {
      lift: Math.max(1.5, rNow * 0.14),
      rimW: Math.max(1.8, rNow * 0.12),
    })).join('');

    // Show 1 outer dot per atom while expanding, then fly dots into shared edges during Phase 2
    if (uShare < 0.08) {
      inner += curAtoms.map((a) => electronDotSvg(a.x, a.y - rNow - 4, { kind: 'bond', r: gTo.dotR })).join('');
    } else if (uShare < 0.94) {
      gTo.filledEdges.forEach((e, idx) => {
        const mx = (e.a.x + e.b.x) / 2;
        const my = (e.a.y + e.b.y) / 2;
        const x0 = e.a.x + (mx - e.a.x) * uShare;
        const y0 = (e.a.y - rNow - 4) + (my - gTo.spread / 2 - (e.a.y - rNow - 4)) * uShare;
        const x1 = e.b.x + (mx - e.b.x) * uShare;
        const y1 = (e.b.y - rNow - 4) + (my + gTo.spread / 2 - (e.b.y - rNow - 4)) * uShare;
        liveElectron(live, `dA-${idx}`, x0, y0, { kind: 'bond', r: gTo.dotR });
        liveElectron(live, `dB-${idx}`, x1, y1, { kind: 'bond', r: gTo.dotR });
      });
    }

    const fromSpec = GRIDS[fromKey];
    const toSpec = GRIDS[toKey];
    inner += tallyCardSvg(boxes.tally.x, boxes.tally.y, boxes.tally.w, boxes.tally.h, {
      atoms: budgetDrainValue(fromSpec.n, toSpec.n, uExp),
      pairs: budgetDrainValue(fromSpec.pairs, toSpec.pairs, uShare),
      edges: budgetDrainValue(fromSpec.edges, toSpec.edges, uExp),
      empty: budgetDrainValue(fromSpec.empty, toSpec.empty, uShare),
      gridLabel: toSpec.label,
    }, boxes.P);
    body.innerHTML = inner;
    live.more();
  }

  testState() {
    const spec = GRIDS[STAGE_KEYS[this._stage]];
    return {
      stage: this._stage,
      stepIndex: this.stepIndex,
      rows: spec.rows,
      cols: spec.cols,
      atoms: spec.n,
      pairs: spec.pairs,
      edges: spec.edges,
      emptyEdges: spec.empty,
      animating: this._animating,
    };
  }

  css() {
    return BOND_CSS + this._focusCss + `
      .ma-empty-pulse {
        animation: ma-dash-pulse 0.7s ease-in-out infinite;
      }
      @keyframes ma-dash-pulse {
        0%, 100% { opacity: 0.95; }
        50% { opacity: 0.35; }
      }
      .ma-bar {
        display: flex;
        flex-wrap: wrap;
        justify-content: center;
        align-items: center;
        gap: var(--sim-space-2);
        margin-top: var(--sim-space-2);
      }
      .ma-btn {
        min-height: 44px;
        padding: 10px 18px;
        border-radius: var(--sim-radius-pill, 999px);
        border: 2px solid var(--sim-stroke);
        background: var(--sim-bg-surface);
        color: var(--sim-label);
        font-family: var(--sim-font);
        font-size: 15px;
        font-weight: 800;
        line-height: 1.1;
        cursor: pointer;
        box-shadow: 0 3px 0 var(--sim-stroke);
      }
      .ma-btn--primary {
        border-color: var(--sim-accent);
        background: var(--sim-accent);
        color: var(--sim-bg-surface);
        box-shadow: 0 3px 0 color-mix(in oklab, var(--sim-accent) 55%, black);
      }
      .ma-btn:focus-visible {
        outline: 3px solid var(--sim-accent);
        outline-offset: 2px;
      }
      @media (prefers-reduced-motion: reduce) {
        .ma-empty-pulse { animation: none !important; }
      }
    `;
  }
}
