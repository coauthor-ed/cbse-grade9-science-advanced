/**
 * PairModelScene - Quill-look SVG predict-setup scene for L03 blk-l03-s02 (role: "setup").
 *
 * Shows a 4x4 grid of neutral metal atoms held by fixed horizontal and vertical shared
 * covalent pairs (MetalLattice.js: neutralAtoms: true, showPairs: true, showSea: false),
 * with a hammer poised cleanly beside the top layer below the top margin.
 *
 * ZERO outcome leak (no crack, no slide arrows, no sea, no '+' charges). ZERO action buttons.
 * Exact data-narr IDs: pair-lattice, pair-marks, poised-hammer.
 * Theme tokens only (zero hex, zero rgb/rgba). Portrait SVG text >= 18px design font-size.
 */
import { SvgScene, fill, shade } from 'simulations/base/kit/SimSvg.js';
import { BOND_CSS, depthFieldSvg } from '../shared/BondingAtoms.js';
import { METAL_CSS, latticeLayout, metalLatticeSvg, hammerSvg } from '../shared/MetalLattice.js';
import { wireNarrationFocus } from '../shared/QuillHost.js';

const MAP0 = [[{ idx: 0, dwellMs: null }]];
const f1 = (v) => (Number.isFinite(v) ? v : 0).toFixed(1);

function neutralBannerSvg(cx, y, text, portrait, maxW) {
  const fs = portrait ? 18 : 16;
  const h = portrait ? 36 : 32;
  const cap = Number.isFinite(maxW) ? maxW : (portrait ? 312 : 536);
  const w = Math.min(cap, Math.max(portrait ? 200 : 226, text.length * (portrait ? 10.2 : 9.4) + 28));
  const x = cx - w / 2;
  return `<g>`
    + `<rect x="${f1(x)}" y="${f1(y + 3)}" width="${f1(w)}" height="${f1(h)}" rx="999" ${fill(shade('var(--sim-stroke)', 56), 'opacity:0.45')}/>`
    + `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" rx="999" ${fill('var(--sim-bg-surface)', 'stroke:var(--sim-stroke);stroke-width:2.2')}/>`
    + `<text x="${f1(cx)}" y="${f1(y + h / 2 + 0.5)}" text-anchor="middle" dominant-baseline="central" `
    + `style="font-family:var(--sim-font-display,var(--sim-font));font-weight:800;font-size:${fs}px;fill:var(--sim-label)">${text}</text>`
    + `</g>`;
}

export class PairModelScene extends SvgScene {
  static CONTINUOUS = false;
  static BEAT_STEP_MAP = MAP0;
  static BEAT_MAPS = { 0: MAP0, 1: MAP0 };
  static CONTROLS = [];
  static WIDTH = 600;
  static HEIGHT = 414;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 414;
  static ARIA_LABEL = 'A four by four grid of neutral metal atoms joined by fixed horizontal and vertical shared pairs, with a hammer poised beside the top layer. Nothing moves and no outcome is shown.';

  async setup() {
    this._narrCss = wireNarrationFocus(this, ['pair-lattice', 'pair-marks', 'poised-hammer']);
    await super.setup();
    this.repaint();
  }

  onBeatChange() {
    this.stepIndex = 0;
    if (this.root) this.root.dataset.step = '0';
    this.repaint();
    this.requestUiUpdate?.();
  }

  stageHeight(st) {
    return st.portrait ? 386 : 386;
  }

  paint(st) {
    const P = st.portrait;
    const W = st.W;
    const H = st.H;
    const cx = W / 2;

    // Neutral top banner sits at y=10..46; lattice and hammer sit cleanly below y=74 (zero overlap!)
    const banner = neutralBannerSvg(cx, 10, P ? '4 × 4 pair model' : '4 × 4 fixed-pair model', P, W - 36);
    const latRect = P
      ? { x: 80, y: 76, w: 240, h: 278, cationR: 13.5 }
      : { x: 174, y: 80, w: 342, h: 282, cationR: 17 };

    const layout = latticeLayout(latRect.x, latRect.y, latRect.w, latRect.h, {
      rows: 4,
      cols: 4,
      cationR: latRect.cationR,
      padX: P ? 20 : 30,
      padY: 24,
    });

    const lattice = metalLatticeSvg(layout, {
      neutralAtoms: true,
      showPairs: true,
      showSea: false,
      showPlus: false,
      latticeNarr: 'pair-lattice',
      pairsNarr: 'pair-marks',
    });

    // Poised hammer cleanly left of the top layer, well below top margin & banner
    const topRowY = layout.cations[0].y;
    const hx = P ? layout.box.x - 12 : layout.box.x - 20;
    const hy = topRowY + (P ? 12 : 16);
    const hammer = hammerSvg(hx, hy, {
      strike: 0,
      angle: -22,
      scale: P ? 0.66 : 0.92,
      narr: 'poised-hammer',
    });

    const svg = depthFieldSvg(W, H, { pad: 6, rx: 16 })
      + banner
      + lattice
      + hammer;

    return { svg, over: '', head: '' };
  }

  testState() {
    return {
      step: 0,
      rows: 4,
      cols: 4,
      atoms: 16,
      pairs: 24,
      neutralAtoms: true,
      outcomeMarks: 0,
      setupMode: true,
    };
  }

  css() {
    return BOND_CSS + METAL_CSS + (this._narrCss || '');
  }
}
