/**
 * SharedPairVerdictScene - Quill-look SVG scene for L01 Shared Pair Verdict (blk-l01-s03).
 *
 * 3 beats:
 *  - b0: animates 1 dot from H and 1 from F gliding into cyan shared-pair between overlapping
 *        shells; inline Share pair / Replay buttons (>=44px).
 *  - b1: highlights H's duplet count loop while BOTH counters stay full (H: 2, F: 8).
 *  - b2: sweeps count loop smoothly onto F (6 + 2 = 8) while H remains visibly 2 and F reads 8.
 *
 * Exact data-narr IDs: f-shell, h-shell, shared-pair.
 */
import { SvgScene, fill, stroke } from 'simulations/base/kit/SimSvg.js';
import { clamp01 } from 'simulations/base/kit/SimLook.js';
import {
  BOND_CSS, depthFieldSvg, atomDiscSvg, electronDotSvg,
  bondingPairSvg, countBadgeSvg, liveElectron,
} from '../shared/BondingAtoms.js';
import { QUILL_HOST_CSS, focusGroup, wireNarrationFocus } from '../shared/QuillHost.js';

const MAP3 = [{ idx: 0, dwellMs: null }, { idx: 1, dwellMs: null }, { idx: 2, dwellMs: null }];

const f1 = (v) => (Number.isFinite(v) ? v : 0).toFixed(1);
const easeOut = (t) => 1 - Math.pow(1 - clamp01(t), 3);

function mountBar(parent) {
  const el = document.createElement('div');
  el.className = 'spv-bar';
  parent.appendChild(el);
  return el;
}

/** 6 unshared outer dots on F arranged as 3 neat pairs (top, right, bottom) during overlap. */
function fBondedOuterDots(cx, cy, r) {
  const bases = [-Math.PI / 2, 0, Math.PI / 2];
  const off = 0.145;
  const pts = [];
  for (const b of bases) {
    pts.push({ x: cx + Math.cos(b - off) * r, y: cy + Math.sin(b - off) * r });
    pts.push({ x: cx + Math.cos(b + off) * r, y: cy + Math.sin(b + off) * r });
  }
  return pts;
}

export class SharedPairVerdictScene extends SvgScene {
  static CONTINUOUS = false;
  static BEAT_STEP_MAP = MAP3;
  static CONTROLS = [];
  static WIDTH = 600;
  static HEIGHT = 404;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 480;
  static ARIA_LABEL = 'Overlapping outer electron shells of hydrogen and fluorine sharing one cyan electron pair so both shells stay full at once: hydrogen counts 2 (duplet) and fluorine counts 6 plus 2 equals 8 (octet).';

  async setup() {
    this._anim = null;
    this._animGen = 0;
    this._narrCss = wireNarrationFocus(this, ['f-shell', 'h-shell', 'shared-pair']);
    await super.setup();
    this._bar = mountBar(this.root);
    this._onClick = (e) => {
      const btn = e.target instanceof Element ? e.target.closest('[data-region]') : null;
      if (!btn || btn.disabled) return;
      const reg = btn.dataset.region;
      if (reg === 'share-pair') this._triggerShare();
      else if (reg === 'replay') this._replayCurrentBeat();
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
    this._anim = null;
    if (idx === 0) {
      this._startAnim('verdict-share', 0.82);
    } else if (idx === 1) {
      this._startAnim('verdict-h-loop', 0.72);
    } else {
      this._startAnim('verdict-f-loop', 0.76);
    }
  }

  _startAnim(kind, durSec) {
    const gen = ++this._animGen;
    this.clockReset();
    this._anim = { kind, dur: durSec };
    this.play(durSec);
    this.after(durSec + 0.06, () => {
      if (this._animGen !== gen) return;
      this._anim = null;
      this.repaint();
    });
  }

  _triggerShare() {
    this.clockReset();
    this._startAnim('verdict-share', 0.82);
    this.repaint();
  }

  _replayCurrentBeat() {
    this.clockReset();
    if (this.stepIndex === 0) this._startAnim('verdict-share', 0.82);
    else if (this.stepIndex === 1) this._startAnim('verdict-h-loop', 0.72);
    else this._startAnim('verdict-f-loop', 0.76);
    this.repaint();
  }

  stageHeight(st) {
    return st.portrait ? 364 : 308;
  }

  geo(st) {
    const P = st.portrait;
    const W = st.W;
    const H = st.H;
    const dotR = P ? 5.6 : 6.4;
    const innerDotR = P ? 4.4 : 4.8;
    const badgeFont = P ? 18 : 20;
    const tagFont = P ? 18 : 19;
    const nucFont = P ? 20 : 22;

    const cy = P ? 180 : 156;
    const hx = P ? 120 : 216;
    const fx = P ? 242 : 354;
    const hR = P ? 52 : 58;
    const fOuterR = P ? 76 : 82;
    const fInnerR = P ? 42 : 46;
    const nucR = P ? 20 : 22;
    const midX = (hx + hR + (fx - fOuterR)) / 2;

    return {
      P, W, H, cy, hx, fx, hR, fOuterR, fInnerR, nucR, midX,
      dotR, innerDotR, badgeFont, tagFont, nucFont,
      hBadge: { x: P ? 114 : 208, y: P ? 44 : 34 },
      fBadge: { x: P ? 256 : 360, y: P ? 44 : 34 },
      hTagY: P ? 308 : 278,
      fTagY: P ? 308 : 278,
    };
  }

  _pillTagSvg(x, y, text, toneKind = 'neutral', fontSize = 18) {
    const w = Math.max(94, Math.round(text.length * fontSize * 0.57 + 24));
    const h = Math.max(30, fontSize + 13);
    const rx = h / 2;
    const bg = toneKind === 'accent'
      ? 'color-mix(in oklab, var(--sim-accent) 16%, var(--sim-bg-surface))'
      : toneKind === 'good'
        ? 'color-mix(in oklab, var(--sim-good) 16%, var(--sim-bg-surface))'
        : 'var(--sim-bg-surface)';
    const rim = toneKind === 'accent'
      ? 'var(--sim-accent)'
      : toneKind === 'good'
        ? 'var(--sim-good)'
        : 'var(--sim-stroke)';
    return `<g>`
      + `<rect x="${f1(x - w / 2)}" y="${f1(y - h / 2)}" width="${f1(w)}" height="${f1(h)}" rx="${f1(rx)}" ${fill(bg, `stroke:${rim};stroke-width:2`)}/>`
      + `<text x="${f1(x)}" y="${f1(y + 1)}" text-anchor="middle" dominant-baseline="central" `
      + `style="font-family:var(--sim-font);font-weight:800;font-size:${fontSize}px;fill:var(--sim-label)">${text}</text>`
      + `</g>`;
  }

  paint(st) {
    const g = this.geo(st);
    const anim = this._anim;
    const beat = this.stepIndex;
    const sharing = anim?.kind === 'verdict-share';
    const hLoopAnim = anim?.kind === 'verdict-h-loop';
    const fLoopAnim = anim?.kind === 'verdict-f-loop';
    const hLoopStatic = beat === 1 && !anim;
    const fLoopStatic = beat === 2 && !anim;
    const parts = [];

    parts.push(depthFieldSvg(g.W, g.H, { pad: 6, rx: 18 }));

    // Hydrogen shell (data-narr="h-shell")
    const hParts = [];
    if (hLoopStatic) {
      hParts.push(
        `<circle cx="${f1(g.hx)}" cy="${f1(g.cy)}" r="${f1(g.hR + 8)}" `
        + `${fill('color-mix(in oklab, var(--sim-good) 14%, transparent)', 'stroke:var(--sim-good);stroke-width:3.4;stroke-dasharray:8 5')}/>`
      );
    }
    hParts.push(
      `<circle cx="${f1(g.hx)}" cy="${f1(g.cy)}" r="${f1(g.hR)}" `
      + `${stroke(hLoopStatic ? 'var(--sim-good)' : 'var(--sim-stroke)', hLoopStatic ? 3 : 2.4)}/>`
    );
    hParts.push(atomDiscSvg(g.hx, g.cy, 'H', { r: g.nucR, fontSize: g.nucFont, glow: hLoopStatic ? 'var(--sim-good)' : false }));
    if (!sharing) {
      hParts.push(countBadgeSvg(g.hBadge.x, g.hBadge.y, '2', {
        prefix: 'H: ',
        status: 'ok',
        fontSize: g.badgeFont,
      }));
    }
    if (beat >= 1 && !sharing) {
      hParts.push(this._pillTagSvg(g.hx, g.hTagY, 'Duplet 2', 'good', g.tagFont));
    }
    parts.push(focusGroup('h-shell', hParts.join('')));

    // Fluorine shell (data-narr="f-shell")
    const fParts = [];
    if (fLoopStatic) {
      fParts.push(
        `<circle cx="${f1(g.fx)}" cy="${f1(g.cy)}" r="${f1(g.fOuterR + 8)}" `
        + `${fill('color-mix(in oklab, var(--sim-good) 14%, transparent)', 'stroke:var(--sim-good);stroke-width:3.4;stroke-dasharray:8 5')}/>`
      );
    }
    fParts.push(
      `<circle cx="${f1(g.fx)}" cy="${f1(g.cy)}" r="${f1(g.fInnerR)}" `
      + `${stroke('color-mix(in oklab, var(--sim-stroke) 55%, transparent)', 2, 'stroke-dasharray:5 5')}/>`
    );
    fParts.push(electronDotSvg(g.fx, g.cy - g.fInnerR, { kind: 'inner', r: g.innerDotR }));
    fParts.push(electronDotSvg(g.fx, g.cy + g.fInnerR, { kind: 'inner', r: g.innerDotR }));
    fParts.push(
      `<circle cx="${f1(g.fx)}" cy="${f1(g.cy)}" r="${f1(g.fOuterR)}" `
      + `${stroke(fLoopStatic ? 'var(--sim-good)' : 'var(--sim-stroke)', fLoopStatic ? 3 : 2.4)}/>`
    );
    for (const pt of fBondedOuterDots(g.fx, g.cy, g.fOuterR)) {
      fParts.push(electronDotSvg(pt.x, pt.y, { kind: 'lone', r: g.dotR }));
    }
    fParts.push(atomDiscSvg(g.fx, g.cy, 'F', { r: g.nucR, fontSize: g.nucFont, glow: fLoopStatic ? 'var(--sim-good)' : false }));
    if (!sharing) {
      fParts.push(countBadgeSvg(g.fBadge.x, g.fBadge.y, '8', {
        prefix: 'F: ',
        status: 'ok',
        fontSize: g.badgeFont,
      }));
    }
    if (beat === 2 && !sharing && !fLoopAnim) {
      fParts.push(this._pillTagSvg(g.fx, g.fTagY, '6 + 2 = 8', 'good', g.tagFont));
    } else if (beat === 1 && !sharing && !hLoopAnim) {
      fParts.push(this._pillTagSvg(g.fx, g.fTagY, 'Octet 8', 'good', g.tagFont));
    }
    parts.push(focusGroup('f-shell', fParts.join('')));

    // Shared pair in overlap lens (data-narr="shared-pair")
    const spParts = [];
    if (!sharing) {
      spParts.push(bondingPairSvg(g.midX - 28, g.cy, g.midX + 28, g.cy, {
        mode: 'dots',
        dotR: g.dotR + 0.4,
        spread: g.P ? 15 : 18,
        highlight: true,
      }));
    } else {
      const sw = g.P ? 22 : 26;
      const sh = g.P ? 38 : 44;
      spParts.push(
        `<rect x="${f1(g.midX - sw / 2)}" y="${f1(g.cy - sh / 2)}" width="${f1(sw)}" height="${f1(sh)}" rx="${f1(sw / 2)}" `
        + `${fill('color-mix(in oklab, var(--sim-electron) 14%, transparent)', 'stroke:var(--sim-electron);stroke-width:2;stroke-dasharray:4 4')}/>`
      );
    }
    parts.push(focusGroup('shared-pair', spParts.join('')));

    this._updateBar();
    return { svg: parts.join(''), over: '', head: '' };
  }

  animate(st, t) {
    const anim = this._anim;
    if (!anim) return;
    const g = this.geo(st);
    const raw = clamp01(t / Math.max(0.01, anim.dur));
    const p = easeOut(raw);

    if (anim.kind === 'verdict-share') {
      const half = (g.P ? 15 : 18) / 2;
      const hFrom = { x: g.hx - g.hR * 0.72, y: g.cy - g.hR * 0.68 };
      const fFrom = { x: g.fx + g.fOuterR * 0.18, y: g.cy + g.fOuterR * 0.88 };
      const hDst = { x: g.midX, y: g.cy - half };
      const fDst = { x: g.midX, y: g.cy + half };
      const arc = Math.sin(p * Math.PI) * 18;
      const hx = hFrom.x + (hDst.x - hFrom.x) * p;
      const hy = hFrom.y + (hDst.y - hFrom.y) * p - arc;
      const fx = fFrom.x + (fDst.x - fFrom.x) * p;
      const fy = fFrom.y + (fDst.y - fFrom.y) * p + arc * 0.5;
      const kindNow = p > 0.42 ? 'bond' : 'lone';
      liveElectron(this.live, 'share-h', hx, hy, { kind: kindNow, r: g.dotR + 0.4 });
      liveElectron(this.live, 'share-f', fx, fy, { kind: kindNow, r: g.dotR + 0.4 });

      const hVal = p >= 0.74 ? 2 : 1;
      const fVal = p >= 0.74 ? 8 : 7;
      const hb = this.live.shape('vh-badge', 'g', {
        html: countBadgeSvg(g.hBadge.x, g.hBadge.y, String(hVal), {
          prefix: 'H: ', status: hVal === 2 ? 'ok' : 'neutral', fontSize: g.badgeFont,
        }),
      });
      this.live.attrs(hb, { opacity: '1' });
      const fb = this.live.shape('vf-badge', 'g', {
        html: countBadgeSvg(g.fBadge.x, g.fBadge.y, String(fVal), {
          prefix: 'F: ', status: fVal === 8 ? 'ok' : 'neutral', fontSize: g.badgeFont,
        }),
      });
      this.live.attrs(fb, { opacity: '1' });
      return;
    }

    if (anim.kind === 'verdict-h-loop') {
      const rNow = g.hR * 0.5 + (g.hR + 8 - g.hR * 0.5) * p;
      const loop = this.live.shape('h-loop-live', 'circle', {});
      this.live.attrs(loop, {
        cx: f1(g.hx), cy: f1(g.cy), r: f1(rNow),
        fill: 'color-mix(in oklab, var(--sim-good) 14%, transparent)',
        stroke: 'var(--sim-good)', 'stroke-width': '3.4', 'stroke-dasharray': '8 5',
        opacity: f1(0.35 + 0.65 * p),
      });
      return;
    }

    if (anim.kind === 'verdict-f-loop') {
      const cxNow = g.hx + (g.fx - g.hx) * p;
      const rNow = (g.hR + 8) + ((g.fOuterR + 8) - (g.hR + 8)) * p;
      const loop = this.live.shape('f-loop-live', 'circle', {});
      this.live.attrs(loop, {
        cx: f1(cxNow), cy: f1(g.cy), r: f1(rNow),
        fill: 'color-mix(in oklab, var(--sim-good) 14%, transparent)',
        stroke: 'var(--sim-good)', 'stroke-width': '3.4', 'stroke-dasharray': '8 5',
        opacity: '0.95',
      });
    }
  }

  _updateBar() {
    if (!this._bar) return;
    this._bar.style.display = 'flex';
    this._bar.innerHTML =
      `<button type="button" class="spv-act spv-act--primary" data-region="share-pair">Share pair</button>`
      + `<button type="button" class="spv-act spv-act--quiet" data-region="replay">Replay</button>`;
  }

  testState() {
    return {
      step: this.stepIndex,
      hCount: 2,
      fCount: 8,
      hasControls: true,
      animating: !!this._anim,
    };
  }

  css() {
    return BOND_CSS + QUILL_HOST_CSS + (this._narrCss || '') + `
.spv-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: var(--sim-space-2, 8px);
  padding: var(--sim-space-2, 8px) var(--sim-space-2, 8px) var(--sim-space-1, 4px);
}
.spv-act {
  min-height: 44px;
  min-width: 100px;
  padding: 0 18px;
  border-radius: 999px;
  border: 2.5px solid var(--sim-stroke);
  font: 800 16px/1 var(--sim-font);
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
.spv-act--primary {
  background: var(--sim-accent);
  color: var(--sim-ink-on-accent, var(--sim-bg-surface));
  box-shadow: 0 4px 0 color-mix(in oklab, var(--sim-accent) 55%, black);
}
.spv-act--quiet {
  background: var(--sim-bg-surface);
  color: var(--sim-label);
  box-shadow: 0 4px 0 var(--sim-stroke);
}
.spv-act:focus-visible {
  outline: 3px solid var(--sim-accent);
  outline-offset: 2px;
}
`;
  }
}
