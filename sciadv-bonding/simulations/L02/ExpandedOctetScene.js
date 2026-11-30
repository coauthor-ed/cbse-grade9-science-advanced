/**
 * ExpandedOctetScene - Quill-look SVG scene for L02 blk-l02-s03 (3 beats),
 * blk-l02-d01 (1 beat, starts in limit-8), and companion setup on q-l02-s03 & q-l02-w01.
 *
 * Worlds (static WORLDS):
 *  - 'sf6-12': Row 3 Sulfur (SF6), up to 6 bonds -> centralCount 12 (all 36 F lone dots!).
 *  - 'limit-8': Row 2 Oxygen (OF2), capped at 2 bonds -> centralCount 8 (2 O lone pairs + 12 F lone dots).
 *
 * Implements applyWorldParams(rest, worldId) and worldValues() returning { row, bonds, centralCount }
 * so breakIt goal bi-break-eight ({ row: 3, centralCount: 12 }) completes cleanly.
 * Host WORLDS renders the visible Switch the world bar; scene keeps only a compact Share pair button.
 * Setup mode (hostRole === 'setup') hides rule-answer text to avoid spoiling q-l02-s03 / q-l02-w01.
 *
 * Exact data-narr IDs: s-center, f-ring, row-card.
 */
import { SvgScene, fill, stroke, shade } from 'simulations/base/kit/SimSvg.js';
import { clamp01 } from 'simulations/base/kit/SimLook.js';
import {
  BOND_CSS, depthFieldSvg, atomDiscSvg, electronDotSvg,
  bondingPairSvg, lonePairSvg, countBadgeSvg, liveElectron,
} from '../shared/BondingAtoms.js';
import { QUILL_HOST_CSS, focusGroup, wireNarrationFocus } from '../shared/QuillHost.js';

const MAP3 = [{ idx: 0, dwellMs: null }, { idx: 1, dwellMs: null }, { idx: 2, dwellMs: null }];
const MAP1 = [{ idx: 3, dwellMs: null }]; // blk-l02-d01 (1 beat)
const MAP0 = [{ idx: 4, dwellMs: null }]; // companion setup on q-l02-s03 & q-l02-w01

// Flat-top hexagon: 12 o'clock & 6 o'clock stay completely open for S badge!
const SF6_DEGS = [-120, -60, 0, 60, 120, 180];
const OF2_DEGS = [150, 30];
const RAD = Math.PI / 180;

const f1 = (v) => (Number.isFinite(v) ? v : 0).toFixed(1);
const easeOut = (t) => 1 - Math.pow(1 - clamp01(t), 3);

function mountBar(parent) {
  const el = document.createElement('div');
  el.className = 'eo-bar';
  parent.appendChild(el);
  return el;
}

export class ExpandedOctetScene extends SvgScene {
  static CONTINUOUS = false;
  static WORLDS = {
    'sf6-12': { label: { en: 'Row 3: Sulfur (SF\u2086)' }, params: { row: 3, bonds: 6 } },
    'limit-8': { label: { en: 'Row 2: Oxygen (OF\u2082)' }, params: { row: 2, bonds: 2 } },
  };
  static BEAT_STEP_MAP = MAP3;
  static BEAT_MAPS = { 3: MAP3, 1: MAP1, 0: MAP0 };
  static CONTROLS = [];
  static WIDTH = 600;
  static HEIGHT = 346;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 292;
  static ARIA_LABEL = 'Expanded octet comparison between Row 3 sulfur in SF6 and Row 2 oxygen in OF2. Sulfur shares six pairs with six fluorines to reach 12 electrons while every fluorine stays at 8 with three lone pairs. Oxygen in Row 2 stops at 8 electrons with two bonds and two lone pairs.';

  _isSetupConfig() {
    const cfg = this.config || {};
    return cfg.hostRole === 'setup' || cfg.role === 'setup';
  }

  async setup() {
    this._worldId = 'sf6-12';
    this._row = 3;
    this._bonds = 2;
    this._beatCount = 3;
    this._compareMode = false;
    this._anim = null; // { fromBonds, toBonds, bondIndices, dur, rowFlip, compare }
    this._animGen = 0;
    this._capPulse = false;
    this._narrCss = wireNarrationFocus(this, ['s-center', 'f-ring', 'row-card']);
    await super.setup();
    this._bar = mountBar(this.root);
    this._onClick = (e) => {
      const btn = e.target instanceof Element ? e.target.closest('[data-region]') : null;
      if (!btn || btn.disabled) return;
      if (btn.dataset.region === 'share') this._shareNext();
    };
    this.root?.addEventListener('click', this._onClick);
    if (this._isSetupConfig()) {
      this.stepIndex = 4;
      this._worldId = 'sf6-12';
      this._row = 3;
      this._bonds = 6;
      this._compareMode = false;
      this._anim = null;
    }
    this.repaint();
  }

  destroy() {
    this.root?.removeEventListener('click', this._onClick);
    super.destroy();
  }

  onBeatChange(beat, count) {
    if (typeof count === 'number') this._beatCount = count;
    if (this._isSetupConfig() || beat === Number.MAX_SAFE_INTEGER || count === 0) {
      this.stepIndex = 4;
      this.root.dataset.step = '4';
      this._animGen += 1;
      this.clockReset();
      this._compareMode = false;
      this._bonds = this._row === 2 ? 2 : 6;
      this._anim = null;
      this.repaint();
      this.requestUiUpdate?.();
      return;
    }
    super.onBeatChange(beat, count);
  }

  enter(idx) {
    this._animGen += 1;
    this._anim = null;
    this._capPulse = false;
    this._compareMode = false;
    if (idx === 0) {
      // blk-l02-s03 b0: S (6 dots) + 6 F -> animate first 2 S-F bonds (S: 6->7->8)
      this._worldId = 'sf6-12';
      this._row = 3;
      this._bonds = 2;
      this._startAnim(0, 2, [0, 1], 0.88, false, false);
      return;
    }
    if (idx === 1) {
      // blk-l02-s03 b1: bonds 3..6 snap smoothly into place (S: 8->9->10->11->12)
      this._worldId = 'sf6-12';
      this._row = 3;
      this._bonds = 6;
      this._startAnim(2, 6, [2, 3, 4, 5], 1.15, false, false);
      return;
    }
    if (idx === 2) {
      // blk-l02-s03 b2: unmistakable Row 3 SF6 (S=12) vs Row 2 OF2 (O=8) side-by-side comparison
      this._compareMode = true;
      this._worldId = 'sf6-12';
      this._row = 3;
      this._bonds = 6;
      this._startAnim(0, 2, [], 0.72, true, true);
      return;
    }
    if (idx === 3) {
      // blk-l02-d01 (1 beat): opens in limit-8 (Row 2 Oxygen, OF2, O=8)
      this._worldId = 'limit-8';
      this._row = 2;
      this._bonds = 2;
      this._startAnim(0, 2, [0, 1], 0.85, true, false);
      return;
    }
    // idx === 4: setup companion at rest (no spoiler rule pill)
    this._bonds = this._row === 2 ? 2 : 6;
  }

  applyWorldParams(rest, worldId) {
    const nextRow = (rest?.row === 2 || worldId === 'limit-8') ? 2 : 3;
    const nextId = nextRow === 2 ? 'limit-8' : 'sf6-12';
    const switched = this._worldId !== nextId;
    this._worldId = nextId;
    this._row = nextRow;
    this._capPulse = false;

    this._animGen += 1;
    this.clockReset();
    this._anim = null;

    if (nextRow === 2) {
      this._compareMode = false;
      this._bonds = 2;
      this._startAnim(0, 2, [0, 1], 0.82, true, false);
    } else if (!switched && this.stepIndex === 0 && this._beatCount === 3) {
      this._compareMode = false;
      this._bonds = 2;
      this._startAnim(0, 2, [0, 1], 0.88, false, false);
    } else if (!switched && this.stepIndex === 2 && this._beatCount === 3) {
      this._compareMode = true;
      this._bonds = 6;
      this._startAnim(0, 2, [], 0.72, true, true);
    } else {
      // Switched from limit-8 -> sf6-12 (including bi-break-eight & d01 switch) or setup
      this._compareMode = false;
      this._bonds = 6;
      const fromB = switched ? 0 : 2;
      const list = switched ? [0, 1, 2, 3, 4, 5] : [2, 3, 4, 5];
      this._startAnim(fromB, 6, list, switched ? 1.0 : 0.88, true, false);
    }
    this.repaint();
    this.requestUiUpdate?.();
  }

  worldValues() {
    return {
      ...super.worldValues(),
      row: this._row,
      bonds: this._bonds,
      centralCount: 6 + this._bonds,
    };
  }

  _startAnim(fromBonds, toBonds, bondIndices, durSec, rowFlip, compare = false) {
    const gen = ++this._animGen;
    this._anim = { fromBonds, toBonds, bondIndices, dur: durSec, rowFlip: !!rowFlip, compare: !!compare };
    this.play(durSec);
    this.after(durSec + 0.05, () => {
      if (this._animGen !== gen) return;
      this._anim = null;
      this.repaint();
    });
  }

  stageHeight(st) {
    if (st.portrait) return this._isSetupConfig() ? 262 : 206;
    return this._isSetupConfig() ? 302 : 258;
  }

  geo(st) {
    const P = st.portrait;
    const W = st.W;
    const H = st.H;
    const cx = W / 2;
    const isRow2 = this._row === 2;

    const card = P
      ? { x: 8, y: 5, w: W - 16, h: 32 }
      : { x: 14, y: 8, w: W - 28, h: 38 };

    const cy = P
      ? (isRow2 ? (H > 230 ? 134 : 116) : (H > 230 ? 152 : 131))
      : (isRow2 ? 146 : 156);
    const cR = P ? (isRow2 ? 17 : 15) : (isRow2 ? 23 : 20);
    const fR = P ? (isRow2 ? 15 : 13) : (isRow2 ? 19 : 16.5);
    const dotR = P ? (isRow2 ? 3.6 : 2.6) : (isRow2 ? 4.8 : 3.6);
    const spread = P ? (isRow2 ? 8.0 : 5.8) : (isRow2 ? 10.5 : 8.0);
    const loneDist = P ? (isRow2 ? 23 : 18) : (isRow2 ? 29 : 24);
    const cDotDist = P ? (isRow2 ? 26 : 22) : (isRow2 ? 33 : 28);

    const rx = P ? (isRow2 ? 94 : 94) : (isRow2 ? 132 : 148);
    const ry = P ? (isRow2 ? 44 : 43) : (isRow2 ? 58 : 64);

    const degs = isRow2 ? OF2_DEGS : SF6_DEGS;
    const atomsF = degs.map((deg, idx) => {
      const a = deg * RAD;
      const x = cx + rx * Math.cos(a);
      const y = cy + ry * Math.sin(a);
      const faceAng = a + Math.PI;
      const lones = [a - 1.10, a, a + 1.10];
      let bx, by;
      if (isRow2) {
        bx = x + (deg === 150 ? -(P ? 48 : 58) : (P ? 48 : 58));
        by = y - (P ? 32 : 38);
      } else if (P) {
        if (deg === -120) { bx = x - 48; by = y - 9; }
        else if (deg === -60) { bx = x + 48; by = y - 9; }
        else if (deg === 0) { bx = Math.min(W - 24, x + 46); by = y; }
        else if (deg === 180) { bx = Math.max(24, x - 46); by = y; }
        else if (deg === 60) { bx = x + 48; by = y + 10; }
        else { bx = x - 48; by = y + 10; }
      } else {
        if (deg === -120) { bx = x - 56; by = y - 8; }
        else if (deg === -60) { bx = x + 56; by = y - 8; }
        else if (deg === 0) { bx = x + 56; by = y; }
        else if (deg === 180) { bx = x - 56; by = y; }
        else if (deg === 60) { bx = x + 56; by = y + 8; }
        else { bx = x - 56; by = y + 8; }
      }
      return {
        idx, deg, ang: a, x, y, faceAng, lones,
        badge: { x: bx, y: by },
        cFrom: { x: cx + Math.cos(a) * cDotDist, y: cy + Math.sin(a) * cDotDist },
        fFrom: { x: x + Math.cos(faceAng) * loneDist, y: y + Math.sin(faceAng) * loneDist },
        mid: { x: (cx + x) / 2, y: (cy + y) / 2 },
      };
    });

    const cBadge = isRow2
      ? { x: cx, y: cy + (P ? 50 : 56) }
      : (P ? { x: cx, y: H > 230 ? 60 : 54 } : { x: cx, y: cy - 64 });

    const badgeFont = P ? 16 : 17;
    return {
      P, W, H, cx, cy, isRow2, card, cR, fR, dotR, spread, loneDist, cDotDist,
      atomsF, cBadge, badgeFont,
    };
  }

  _bondWindow(idxInAnim, totalInAnim, dur) {
    if (totalInAnim <= 1) return { start: 0, span: dur };
    const span = Math.max(0.26, dur * 0.44);
    const stepDelay = (dur - span) / (totalInAnim - 1);
    return { start: idxInAnim * stepDelay, span };
  }

  _rowCardSvg(g, flipProg = 1) {
    const crd = g.card;
    const midY = crd.y + crd.h / 2;
    const scaleY = 0.85 + 0.15 * easeOut(flipProg);
    const tr = flipProg < 0.999 ? `translate(0 ${f1(midY * (1 - scaleY))}) scale(1 ${scaleY.toFixed(3)})` : '';

    // Setup companion on q-l02-s03 & q-l02-w01: neutral molecule/row label only, zero answer rule text!
    if (this._isSetupConfig()) {
      const isRow2 = g.isRow2;
      const title = isRow2
        ? (g.P ? 'OF\u2082 (O)' : 'Oxygen difluoride (OF\u2082)')
        : (g.P ? 'SF\u2086 (S)' : 'Sulfur hexafluoride (SF\u2086)');
      const tag = isRow2 ? 'Oxygen \u00b7 Row 2' : 'Sulfur \u00b7 Row 3';
      const pillW = g.P ? 148 : 154;
      const pillPad = g.P ? 7 : 10;
      const inner =
        `<rect x="${f1(crd.x)}" y="${f1(crd.y + 3)}" width="${f1(crd.w)}" height="${f1(crd.h)}" rx="12" ${fill(shade('var(--sim-stroke)', 55), 'opacity:0.45')}/>`
        + `<rect x="${f1(crd.x)}" y="${f1(crd.y)}" width="${f1(crd.w)}" height="${f1(crd.h)}" rx="12" ${fill('var(--sim-bg-surface)', 'stroke:var(--sim-stroke);stroke-width:2')}/>`
        + `<text x="${f1(crd.x + 12)}" y="${f1(midY + 1)}" dominant-baseline="central" `
        + `style="font-family:var(--sim-font-display,var(--sim-font));font-weight:800;font-size:${g.P ? 16 : 17}px;fill:var(--sim-label)">${title}</text>`
        + `<rect x="${f1(crd.x + crd.w - pillW - pillPad)}" y="${f1(crd.y + 4)}" width="${f1(pillW)}" height="${f1(crd.h - 8)}" rx="999" `
        + `${fill('color-mix(in oklab, var(--sim-stroke) 14%, var(--sim-bg-surface))', 'stroke:var(--sim-stroke);stroke-width:1.6')}/>`
        + `<text x="${f1(crd.x + crd.w - pillW / 2 - pillPad)}" y="${f1(midY + 1)}" text-anchor="middle" dominant-baseline="central" `
        + `style="font-family:var(--sim-font);font-weight:800;font-size:${g.P ? 16 : 15}px;fill:var(--sim-label)">${tag}</text>`;
      return focusGroup('row-card', inner, { transform: tr });
    }

    // Beat 2 comparison banner: prominent Row 3+ vs Row 2 rule card
    if (this._compareMode) {
      const title = g.P ? 'Row 3+ vs 2' : 'Row 3+ vs Row 2 shell limit';
      const tag = g.P ? 'S: 12 vs O: 8' : 'Row 3+: 12  \u00b7  Row 2 max: 8';
      const pillW = g.P ? 138 : 218;
      const pillPad = g.P ? 7 : 10;
      const inner =
        `<rect x="${f1(crd.x)}" y="${f1(crd.y + 3)}" width="${f1(crd.w)}" height="${f1(crd.h)}" rx="12" ${fill(shade('var(--sim-series-5)', 55), 'opacity:0.5')}/>`
        + `<rect x="${f1(crd.x)}" y="${f1(crd.y)}" width="${f1(crd.w)}" height="${f1(crd.h)}" rx="12" ${fill('color-mix(in oklab, var(--sim-series-5) 14%, var(--sim-bg-surface))', 'stroke:var(--sim-series-5);stroke-width:2.2')}/>`
        + `<text x="${f1(crd.x + 12)}" y="${f1(midY + 1)}" dominant-baseline="central" `
        + `style="font-family:var(--sim-font-display,var(--sim-font));font-weight:800;font-size:${g.P ? 16 : 17}px;fill:var(--sim-label)">${title}</text>`
        + `<rect x="${f1(crd.x + crd.w - pillW - pillPad)}" y="${f1(crd.y + 4)}" width="${f1(pillW)}" height="${f1(crd.h - 8)}" rx="999" ${fill('var(--sim-series-5)')}/>`
        + `<text x="${f1(crd.x + crd.w - pillW / 2 - pillPad)}" y="${f1(midY + 1)}" text-anchor="middle" dominant-baseline="central" `
        + `style="font-family:var(--sim-font);font-weight:800;font-size:${g.P ? 16 : 15}px;fill:var(--sim-bg-surface)">${tag}</text>`;
      return focusGroup('row-card', inner, { transform: tr });
    }

    const isRow2 = g.isRow2;
    const accent = isRow2 ? 'var(--sim-warning)' : 'var(--sim-series-5)';
    const pillBg = isRow2
      ? 'color-mix(in oklab, var(--sim-warning) 20%, var(--sim-bg-surface))'
      : 'color-mix(in oklab, var(--sim-series-5) 18%, var(--sim-bg-surface))';
    const title = isRow2
      ? (g.P ? 'Row 2: OF\u2082' : 'Row 2: Oxygen (OF\u2082)')
      : (g.P ? 'Row 3: S' : 'Row 3: Sulfur (SF\u2086)');
    const rightTag = isRow2 ? 'Row 2 max: 8' : 'Row 3+ can exceed 8';
    const rightCol = isRow2 ? 'var(--sim-warning)' : 'var(--sim-series-5)';
    const pillW = g.P ? (isRow2 ? 138 : 196) : 186;
    const pillPad = g.P ? 7 : 10;
    const pulseCls = (isRow2 && (this._capPulse || this.stepIndex === 3)) ? ' ba-pulse' : '';

    const inner =
      `<rect x="${f1(crd.x)}" y="${f1(crd.y + 3)}" width="${f1(crd.w)}" height="${f1(crd.h)}" rx="12" ${fill(shade(accent, 55), 'opacity:0.55')}/>`
      + `<rect x="${f1(crd.x)}" y="${f1(crd.y)}" width="${f1(crd.w)}" height="${f1(crd.h)}" rx="12" ${fill(pillBg, `stroke:${accent};stroke-width:2.2`)}/>`
      + `<text x="${f1(crd.x + 12)}" y="${f1(midY + 1)}" dominant-baseline="central" `
      + `style="font-family:var(--sim-font-display,var(--sim-font));font-weight:800;font-size:${g.P ? 16 : 17}px;fill:var(--sim-label)">${title}</text>`
      + `<g class="${pulseCls}">`
      + `<rect x="${f1(crd.x + crd.w - pillW - pillPad)}" y="${f1(crd.y + 4)}" width="${f1(pillW)}" height="${f1(crd.h - 8)}" rx="999" ${fill(rightCol)}/>`
      + `<text x="${f1(crd.x + crd.w - pillW / 2 - pillPad)}" y="${f1(midY + 1)}" text-anchor="middle" dominant-baseline="central" `
      + `style="font-family:var(--sim-font);font-weight:800;font-size:${g.P ? 16 : 15}px;fill:var(--sim-bg-surface)">${rightTag}</text>`
      + `</g>`;

    return focusGroup('row-card', inner, { transform: tr });
  }

  _comparePanelsSvg(g, prog = 1) {
    const p = easeOut(prog);
    const P = g.P;
    const sParts = [];
    const fParts = [];
    const baseParts = [];

    // Left / top panel: Row 3 SF6 (S = 12, 6 bonds, 36 F lone dots)
    const lp = P
      ? { x: 8, y: 42, w: g.W - 16, h: 76 }
      : { x: 14, y: 52, w: Math.floor((g.W - 40) / 2), h: g.H - 60 };
    // Right / bottom panel: Row 2 OF2 (O = 8, 2 bonds, 2 O lone pairs, 12 F lone dots)
    const rp = P
      ? { x: 8, y: 124, w: g.W - 16, h: 76 }
      : { x: lp.x + lp.w + 12, y: 52, w: g.W - 28 - lp.w - 12, h: g.H - 60 };

    // Panel frames
    baseParts.push(
      `<rect x="${f1(lp.x)}" y="${f1(lp.y + 3)}" width="${f1(lp.w)}" height="${f1(lp.h)}" rx="14" ${fill(shade('var(--sim-series-5)', 55), 'opacity:0.4')}/>`
      + `<rect x="${f1(lp.x)}" y="${f1(lp.y)}" width="${f1(lp.w)}" height="${f1(lp.h)}" rx="14" ${fill('var(--sim-bg-surface)', 'stroke:var(--sim-series-5);stroke-width:2.2')}/>`
    );

    const slideR = (1 - p) * (P ? 0 : 22);
    const slideY = (1 - p) * (P ? 16 : 0);
    const rOp = Math.min(1, p * 1.4).toFixed(2);
    const rFrame =
      `<rect x="${f1(rp.x)}" y="${f1(rp.y + 3)}" width="${f1(rp.w)}" height="${f1(rp.h)}" rx="14" ${fill(shade('var(--sim-warning)', 55), 'opacity:0.45')}/>`
      + `<rect x="${f1(rp.x)}" y="${f1(rp.y)}" width="${f1(rp.w)}" height="${f1(rp.h)}" rx="14" ${fill('color-mix(in oklab, var(--sim-warning) 9%, var(--sim-bg-surface))', 'stroke:var(--sim-warning);stroke-width:2.4')}/>`;
    baseParts.push(`<g transform="translate(${f1(slideR)} ${f1(slideY)})" style="opacity:${rOp}">${rFrame}</g>`);

    // SF6 miniature inside left/top panel
    const scx = P ? lp.x + 76 : lp.x + lp.w / 2;
    const scy = P ? lp.y + 38 : lp.y + 108;
    const srx = P ? 36 : 64;
    const sry = P ? 20 : 40;
    const scR = P ? 11 : 15;
    const sfR = P ? 9.8 : 12;
    const sdR = P ? 1.8 : 2.7;
    const sSp = P ? 4.0 : 5.8;
    const sLd = P ? 11.5 : 17;

    for (const deg of SF6_DEGS) {
      const a = deg * RAD;
      const fx = scx + srx * Math.cos(a);
      const fy = scy + sry * Math.sin(a);
      baseParts.push(bondingPairSvg(scx, scy, fx, fy, { mode: 'dots', dotR: sdR, spread: sSp }));
      for (const la of [a - 1.1, a, a + 1.1]) {
        fParts.push(lonePairSvg(fx, fy, la, sLd, { r: sdR * 0.92, spread: sSp }));
      }
      fParts.push(atomDiscSvg(fx, fy, 'F', { r: sfR, fontSize: P ? 15 : undefined }));
    }
    sParts.push(atomDiscSvg(scx, scy, 'S', { r: scR, fontSize: P ? 15 : undefined }));

    if (P) {
      const tx = lp.x + lp.w - 90;
      baseParts.push(`<text x="${f1(tx)}" y="${f1(lp.y + 16)}" text-anchor="middle" style="font-family:var(--sim-font-display,var(--sim-font));font-weight:800;font-size:16px;fill:var(--sim-label)">Row 3: SF\u2086</text>`);
      sParts.push(countBadgeSvg(tx, lp.y + 39, 12, { status: 'expanded', prefix: 'S: ', fontSize: 16, height: 24 }));
      baseParts.push(`<text x="${f1(tx)}" y="${f1(lp.y + 65)}" text-anchor="middle" style="font-family:var(--sim-font);font-weight:800;font-size:16px;fill:var(--sim-label-muted)">6 bonds \u00b7 F: 8</text>`);
    } else {
      baseParts.push(`<text x="${f1(lp.x + 14)}" y="${f1(lp.y + 22)}" style="font-family:var(--sim-font-display,var(--sim-font));font-weight:800;font-size:16px;fill:var(--sim-label)">Row 3: SF\u2086</text>`);
      sParts.push(countBadgeSvg(lp.x + lp.w - 46, lp.y + 20, 12, { status: 'expanded', prefix: 'S: ', fontSize: 16, height: 28 }));
      baseParts.push(`<text x="${f1(lp.x + lp.w / 2)}" y="${f1(lp.y + lp.h - 12)}" text-anchor="middle" style="font-family:var(--sim-font);font-weight:800;font-size:14px;fill:var(--sim-series-5)">6 shared pairs \u00b7 all F = 8</text>`);
    }

    // OF2 miniature inside right/bottom panel
    const ocx = P ? rp.x + 76 : rp.x + rp.w / 2;
    const ocy = P ? rp.y + 36 : rp.y + 98;
    const orx = P ? 38 : 72;
    const ory = P ? 20 : 42;
    const ocR = P ? 12 : 19;
    const ofR = P ? 10.5 : 15.5;
    const odR = P ? 2.2 : 3.6;
    const oSp = P ? 4.6 : 8.0;
    const oLd = P ? 13 : 22;
    const ocLd = P ? 16 : 26;

    const rInner = [];
    const rFInner = [];
    const rCInner = [];
    for (const deg of OF2_DEGS) {
      const a = deg * RAD;
      const fx = ocx + orx * Math.cos(a);
      const fy = ocy + ory * Math.sin(a);
      rInner.push(bondingPairSvg(ocx, ocy, fx, fy, { mode: 'dots', dotR: odR, spread: oSp }));
      for (const la of [a - 1.1, a, a + 1.1]) {
        rFInner.push(lonePairSvg(fx, fy, la, oLd, { r: odR * 0.92, spread: oSp }));
      }
      rFInner.push(atomDiscSvg(fx, fy, 'F', { r: ofR, fontSize: P ? 15 : undefined }));
    }
    rCInner.push(lonePairSvg(ocx, ocy, -125 * RAD, ocLd, { r: odR * 0.92, spread: oSp }));
    rCInner.push(lonePairSvg(ocx, ocy, -55 * RAD, ocLd, { r: odR * 0.92, spread: oSp }));
    rCInner.push(atomDiscSvg(ocx, ocy, 'O', { r: ocR, fontSize: P ? 15 : undefined }));

    if (P) {
      const tx = rp.x + rp.w - 90;
      rInner.push(`<text x="${f1(tx)}" y="${f1(rp.y + 16)}" text-anchor="middle" style="font-family:var(--sim-font-display,var(--sim-font));font-weight:800;font-size:16px;fill:var(--sim-label)">Row 2: OF\u2082</text>`);
      rCInner.push(countBadgeSvg(tx, rp.y + 39, 8, { status: 'short', prefix: 'O: ', fontSize: 16, height: 24 }));
      rInner.push(`<text x="${f1(tx)}" y="${f1(rp.y + 65)}" text-anchor="middle" style="font-family:var(--sim-font);font-weight:800;font-size:16px;fill:var(--sim-warning)">Max 8 \u00b7 2 bonds</text>`);
    } else {
      rInner.push(`<text x="${f1(rp.x + 14)}" y="${f1(rp.y + 22)}" style="font-family:var(--sim-font-display,var(--sim-font));font-weight:800;font-size:16px;fill:var(--sim-label)">Row 2: OF\u2082</text>`);
      rCInner.push(countBadgeSvg(rp.x + rp.w - 46, rp.y + 20, 8, { status: 'short', prefix: 'O: ', fontSize: 16, height: 28 }));
      rInner.push(`<text x="${f1(rp.x + rp.w / 2)}" y="${f1(rp.y + rp.h - 12)}" text-anchor="middle" style="font-family:var(--sim-font);font-weight:800;font-size:14px;fill:var(--sim-warning)">Stops at 8 \u00b7 2 bonds + 2 lone pairs</text>`);
    }

    baseParts.push(`<g transform="translate(${f1(slideR)} ${f1(slideY)})" style="opacity:${rOp}">${rInner.join('')}</g>`);
    fParts.push(`<g transform="translate(${f1(slideR)} ${f1(slideY)})" style="opacity:${rOp}">${rFInner.join('')}</g>`);
    sParts.push(`<g transform="translate(${f1(slideR)} ${f1(slideY)})" style="opacity:${rOp}">${rCInner.join('')}</g>`);

    return baseParts.join('')
      + focusGroup('f-ring', fParts.join(''))
      + focusGroup('s-center', sParts.join(''));
  }

  paint(st) {
    const g = this.geo(st);
    const anim = this._anim;
    const isSetup = this._isSetupConfig();
    const parts = [];
    parts.push(depthFieldSvg(g.W, g.H, { pad: 5, rx: 16 }));

    // Row rule card (data-narr="row-card")
    if (!anim || !anim.rowFlip) {
      parts.push(this._rowCardSvg(g, 1));
    }

    if (this._compareMode) {
      if (!anim || !anim.compare) {
        parts.push(this._comparePanelsSvg(g, 1));
      }
    } else {
      const flyingSet = new Set(anim ? anim.bondIndices : []);
      const settledBonds = anim ? anim.fromBonds : this._bonds;
      const sym = g.isRow2 ? 'O' : 'S';

      // Bond slots & settled bonding pairs
      g.atomsF.forEach((fa, i) => {
        const bonded = i < settledBonds && !flyingSet.has(i);
        if (bonded) {
          parts.push(bondingPairSvg(g.cx, g.cy, fa.x, fa.y, {
            mode: 'dots', dotR: g.dotR, spread: g.spread,
          }));
        } else {
          const hl = !g.isRow2 && this.stepIndex === 0 && i >= 2;
          const slotCol = hl ? 'var(--sim-warning)' : 'var(--sim-stroke)';
          parts.push(
            `<circle cx="${f1(fa.mid.x)}" cy="${f1(fa.mid.y)}" r="${f1(g.P ? 10 : 12)}" `
            + `${fill('color-mix(in oklab, var(--sim-bg-surface) 50%, transparent)', `stroke:${slotCol};stroke-width:2;stroke-dasharray:4 4;opacity:${hl ? 0.95 : 0.6}`)}/>`
          );
        }
      });

      // Fluorine ring (data-narr="f-ring")
      const fParts = [];
      g.atomsF.forEach((fa, i) => {
        const bonded = i < settledBonds && !flyingSet.has(i);
        const inFlight = flyingSet.has(i);
        const highlightUnbonded = !g.isRow2 && this.stepIndex === 0 && i >= this._bonds;

        for (const ang of fa.lones) {
          fParts.push(lonePairSvg(fa.x, fa.y, ang, g.loneDist, { r: g.dotR * 0.94, spread: g.spread }));
        }
        if (!bonded && !inFlight) {
          fParts.push(electronDotSvg(fa.fFrom.x, fa.fFrom.y, { kind: 'lone', r: g.dotR }));
        }
        if (highlightUnbonded) {
          fParts.push(
            `<circle cx="${f1(fa.x)}" cy="${f1(fa.y)}" r="${f1(g.fR + 5)}" `
            + `${stroke('var(--sim-warning)', 2.4, 'stroke-dasharray:5 4')}/>`
          );
        }
        fParts.push(atomDiscSvg(fa.x, fa.y, 'F', { r: g.fR, fontSize: g.P ? 16 : undefined }));
        if (!inFlight) {
          const val = bonded ? 8 : 7;
          fParts.push(countBadgeSvg(fa.badge.x, fa.badge.y, val, {
            status: val === 8 ? 'ok' : 'neutral',
            fontSize: g.badgeFont,
          }));
        }
      });
      parts.push(focusGroup('f-ring', fParts.join('')));

      // Central atom (data-narr="s-center")
      const cParts = [];
      if (g.isRow2) {
        cParts.push(lonePairSvg(g.cx, g.cy, -125 * RAD, g.cDotDist + 2, { r: g.dotR * 0.94, spread: g.spread }));
        cParts.push(lonePairSvg(g.cx, g.cy, -55 * RAD, g.cDotDist + 2, { r: g.dotR * 0.94, spread: g.spread }));
        g.atomsF.forEach((fa, i) => {
          if (i >= settledBonds && !flyingSet.has(i)) {
            cParts.push(electronDotSvg(fa.cFrom.x, fa.cFrom.y, { kind: 'lone', r: g.dotR }));
          }
        });
      } else {
        g.atomsF.forEach((fa, i) => {
          if (i >= settledBonds && !flyingSet.has(i)) {
            cParts.push(electronDotSvg(fa.cFrom.x, fa.cFrom.y, { kind: 'lone', r: g.dotR }));
          }
        });
      }
      cParts.push(atomDiscSvg(g.cx, g.cy, sym, { r: g.cR, fontSize: g.P ? 17 : undefined }));
      if (!anim) {
        const cVal = 6 + settledBonds;
        const stKey = cVal > 8 ? 'expanded' : (cVal === 8 ? 'ok' : 'neutral');
        cParts.push(countBadgeSvg(g.cBadge.x, g.cBadge.y, cVal, {
          status: stKey,
          prefix: `${sym}: `,
          fontSize: g.badgeFont,
        }));
      }
      parts.push(focusGroup('s-center', cParts.join('')));
    }

    // Compact action button only (host WORLDS already provides Switch the world!). Hidden on setup slides.
    if (this._bar) {
      this._bar.classList.toggle('eo-bar--p', !!g.P);
      if (isSetup) {
        this._bar.innerHTML = '';
        this._bar.style.display = 'none';
      } else {
        this._bar.style.display = 'flex';
        const shareTxt = this._compareMode
          ? 'Replay comparison'
          : (this._row === 3 ? (this._bonds < 6 ? 'Share pair' : 'Replay bonds') : 'Share pair');
        this._bar.innerHTML = `<button type="button" class="eo-act" data-region="share">${shareTxt}</button>`;
      }
    }

    return { svg: parts.join(''), over: '', head: '' };
  }

  animate(st, t) {
    const anim = this._anim;
    if (!anim) return;
    const g = this.geo(st);

    if (anim.rowFlip) {
      const cardEl = this.live.shape('row-card-live', 'g', {
        html: this._rowCardSvg(g, clamp01(t / 0.35)),
      });
      this.live.attrs(cardEl, { opacity: '1' });
    }

    if (anim.compare) {
      const cmpEl = this.live.shape('cmp-live', 'g', {
        html: this._comparePanelsSvg(g, clamp01(t / anim.dur)),
      });
      this.live.attrs(cmpEl, { opacity: '1' });
      return;
    }

    const sym = g.isRow2 ? 'O' : 'S';
    const total = anim.bondIndices.length;
    let completed = 0;

    anim.bondIndices.forEach((bondIdx, k) => {
      const fa = g.atomsF[bondIdx];
      if (!fa) return;
      const win = this._bondWindow(k, total, anim.dur);
      const raw = (t - win.start) / Math.max(0.01, win.span);
      const prog = easeOut(raw);

      if (raw >= 1) {
        completed += 1;
        const doneEl = this.live.shape(`eo-bond-${bondIdx}`, 'g', {
          html: bondingPairSvg(g.cx, g.cy, fa.x, fa.y, {
            mode: 'dots', dotR: g.dotR, spread: g.spread, highlight: true,
          }),
        });
        this.live.attrs(doneEl, { opacity: '1' });
        const fb = this.live.shape(`eo-fb-${bondIdx}`, 'g', {
          html: countBadgeSvg(fa.badge.x, fa.badge.y, 8, { status: 'ok', fontSize: g.badgeFont }),
        });
        this.live.attrs(fb, { opacity: '1' });
        return;
      }

      if (raw <= 0) {
        liveElectron(this.live, `eo-c-${bondIdx}`, fa.cFrom.x, fa.cFrom.y, { kind: 'lone', r: g.dotR });
        liveElectron(this.live, `eo-f-${bondIdx}`, fa.fFrom.x, fa.fFrom.y, { kind: 'lone', r: g.dotR });
        const fb = this.live.shape(`eo-fb-${bondIdx}`, 'g', {
          html: countBadgeSvg(fa.badge.x, fa.badge.y, 7, { status: 'neutral', fontSize: g.badgeFont }),
        });
        this.live.attrs(fb, { opacity: '1' });
        return;
      }

      const dx = fa.x - g.cx;
      const dy = fa.y - g.cy;
      const len = Math.max(1, Math.hypot(dx, dy));
      const px = -dy / len;
      const py = dx / len;
      const half = g.spread / 2;
      const dstC = { x: fa.mid.x + px * half, y: fa.mid.y + py * half };
      const dstF = { x: fa.mid.x - px * half, y: fa.mid.y - py * half };
      const arc = Math.sin(prog * Math.PI) * 10;

      const xC = fa.cFrom.x + (dstC.x - fa.cFrom.x) * prog + px * arc * 0.4;
      const yC = fa.cFrom.y + (dstC.y - fa.cFrom.y) * prog + py * arc * 0.4;
      const xF = fa.fFrom.x + (dstF.x - fa.fFrom.x) * prog - px * arc * 0.4;
      const yF = fa.fFrom.y + (dstF.y - fa.fFrom.y) * prog - py * arc * 0.4;

      const kindNow = prog > 0.45 ? 'bond' : 'lone';
      liveElectron(this.live, `eo-c-${bondIdx}`, xC, yC, { kind: kindNow, r: g.dotR });
      liveElectron(this.live, `eo-f-${bondIdx}`, xF, yF, { kind: kindNow, r: g.dotR });

      const fVal = prog >= 0.72 ? 8 : 7;
      const fb = this.live.shape(`eo-fb-${bondIdx}`, 'g', {
        html: countBadgeSvg(fa.badge.x, fa.badge.y, fVal, {
          status: fVal === 8 ? 'ok' : 'neutral',
          fontSize: g.badgeFont,
        }),
      });
      this.live.attrs(fb, { opacity: '1' });
      if (prog >= 0.72) completed += 1;
    });

    const maxC = g.isRow2 ? 8 : 12;
    const cVal = Math.min(maxC, 6 + anim.fromBonds + completed);
    const stKey = cVal > 8 ? 'expanded' : (cVal === 8 ? 'ok' : 'neutral');
    const cb = this.live.shape('eo-cb-live', 'g', {
      html: countBadgeSvg(g.cBadge.x, g.cBadge.y, cVal, {
        status: stKey,
        prefix: `${sym}: `,
        fontSize: g.badgeFont,
      }),
    });
    this.live.attrs(cb, { opacity: '1' });
  }

  _shareNext() {
    if (this._anim) {
      this._anim = null;
      this.clockReset();
    }
    if (this._compareMode) {
      this._startAnim(0, 2, [], 0.72, true, true);
      this.repaint();
      return;
    }
    if (this._row === 2) {
      this._capPulse = true;
      this._bonds = 2;
      this._startAnim(0, 2, [0, 1], 0.80, true, false);
      this.repaint();
      this.after(1.3, () => { this._capPulse = false; this.repaint(); });
      return;
    }
    if (this._bonds < 6) {
      const nextIdx = this._bonds;
      this._bonds = nextIdx + 1;
      this._startAnim(nextIdx, this._bonds, [nextIdx], 0.58, false, false);
      this.repaint();
      this.worldChanged(this._worldId, this.worldValues(), 'scene');
      this.requestUiUpdate?.();
    } else {
      this._bonds = 6;
      this._startAnim(0, 6, [0, 1, 2, 3, 4, 5], 1.15, false, false);
      this.repaint();
    }
  }

  testState() {
    const fCount = this._row === 2 ? 2 : 6;
    return {
      step: this.stepIndex,
      world: this._worldId,
      row: this._row,
      bonds: this._bonds,
      centralCount: 6 + this._bonds,
      compareMode: this._compareMode,
      setupMode: this._isSetupConfig(),
      fCount,
      fLoneDots: fCount * 6,
      oLoneDots: this._row === 2 ? 4 : 0,
      fCounts: Array.from({ length: fCount }, (_, i) => (i < this._bonds ? 8 : 7)),
      animating: !!this._anim,
    };
  }

  css() {
    return BOND_CSS + QUILL_HOST_CSS + (this._narrCss || '') + `
.eo-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: var(--sim-space-2, 8px);
  padding: 4px var(--sim-space-1, 4px) 2px;
}
.eo-act {
  min-height: 44px;
  min-width: 124px;
  padding: 0 18px;
  border-radius: 999px;
  border: 2.5px solid var(--sim-stroke);
  background: var(--sim-accent);
  color: var(--sim-ink-on-accent, var(--sim-bg-surface));
  font: 800 15px/1 var(--sim-font);
  box-shadow: 0 3px 0 color-mix(in oklab, var(--sim-accent) 55%, black);
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
.eo-act:focus-visible {
  outline: 3px solid var(--sim-accent);
  outline-offset: 2px;
}
.eo-bar--p .eo-act {
  font-size: 16px;
}
`;
  }
}
