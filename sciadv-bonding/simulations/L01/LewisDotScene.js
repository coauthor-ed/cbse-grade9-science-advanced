/**
 * LewisDotScene - Quill-look SVG scene for L01 Bonding & Lone Pairs (blk-l01-s05, blk-l01-d01, q-l01-g01).
 *
 * Pure hf-bond scene with WORLDS (hf / h2 / f2):
 *  - static WORLDS = hf / h2 / f2 with applyWorldParams(p) & worldValues() returning { molecule, leftCount, rightCount, loneElectrons }.
 *  - NO duplicate inline world toggle (host renders Switch the world on s05 & drives q-l01-g01).
 *  - hostRole === 'setup' (q-l01-g01): clean neutral molecule visual WITHOUT count-answer
 *    spoiler banner before reveal; animates bond formation cleanly on world reveal.
 *  - blk-l01-s05 (3 beats): b0 atoms settle beside open bond-pair gap (left-count, right-count);
 *    b1 animates 2 dots flying into cyan bond-pair while gold lone-pairs stay on outer sides
 *    and counters tick (H: 1->2, F: 7->8; H2: 2/2; F2: 8/8); b2 adds inline Dots / Line
 *    toggle smoothly morphing cyan bond-pair <-> covalent dash while gold lone-pairs stay intact.
 *  - blk-l01-d01 (1 beat, world: "hf"): animates HF bonding pair (H: 1->2, F: 7->8) beside
 *    F's 3 gold lone pairs.
 *
 * Exact data-narr IDs: bond-pair, lone-pairs, left-count, right-count.
 */
import { SvgScene, fill, stroke, shade } from 'simulations/base/kit/SimSvg.js';
import { clamp01 } from 'simulations/base/kit/SimLook.js';
import {
  BOND_CSS, depthFieldSvg, atomDiscSvg, electronDotSvg,
  bondingPairSvg, lonePairSvg, countBadgeSvg, liveElectron,
} from '../shared/BondingAtoms.js';
import { QUILL_HOST_CSS, focusGroup, wireNarrationFocus } from '../shared/QuillHost.js';

const MAP3 = [{ idx: 0, dwellMs: null }, { idx: 1, dwellMs: null }, { idx: 2, dwellMs: null }];
const MAP1 = [{ idx: 3, dwellMs: null }]; // blk-l01-d01 (1 beat)
const MAP0 = [{ idx: 4, dwellMs: null }]; // q-l01-g01 companion setup

const MOL_SPEC = Object.freeze({
  hf: Object.freeze({ id: 'hf', left: 'H', right: 'F', leftStart: 1, rightStart: 7, leftEnd: 2, rightEnd: 8, leftLones: 0, rightLones: 3 }),
  h2: Object.freeze({ id: 'h2', left: 'H', right: 'H', leftStart: 1, rightStart: 1, leftEnd: 2, rightEnd: 2, leftLones: 0, rightLones: 0 }),
  f2: Object.freeze({ id: 'f2', left: 'F', right: 'F', leftStart: 7, rightStart: 7, leftEnd: 8, rightEnd: 8, leftLones: 3, rightLones: 3 }),
});

const f1 = (v) => (Number.isFinite(v) ? v : 0).toFixed(1);
const easeOut = (t) => 1 - Math.pow(1 - clamp01(t), 3);

function mountBar(parent) {
  const el = document.createElement('div');
  el.className = 'ld-bar';
  parent.appendChild(el);
  return el;
}

export class LewisDotScene extends SvgScene {
  static CONTINUOUS = false;
  static WORLDS = {
    hf: { label: { en: 'HF' }, params: { molecule: 'hf' } },
    h2: { label: { en: 'H\u2082' }, params: { molecule: 'h2' } },
    f2: { label: { en: 'F\u2082' }, params: { molecule: 'f2' } },
  };
  static BEAT_STEP_MAP = MAP3;
  static BEAT_MAPS = { 3: MAP3, 1: MAP1, 0: MAP0 };
  static CONTROLS = [];
  static WIDTH = 560;
  static HEIGHT = 344;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 296;
  static ARIA_LABEL = 'Lewis dot diagram for single-bonded molecules HF, H2, and F2 showing the cyan shared bonding pair distinct from gold outer lone pairs and live atom electron counters.';

  _isSetupConfig() {
    const cfg = this.config || {};
    return cfg.hostRole === 'setup' || cfg.role === 'setup';
  }

  _isSetup() {
    return this._isSetupConfig() || this.stepIndex === 4;
  }

  async setup() {
    this._molecule = MOL_SPEC[this.config?.world] ? this.config.world : 'hf';
    this._bondDisplay = 'dots'; // 'dots' | 'line'
    this._setupRevealed = false;
    this._anim = null;
    this._animGen = 0;
    this._beatCount = 3;
    this._narrCss = wireNarrationFocus(this, [
      'bond-pair', 'lone-pairs', 'left-count', 'right-count',
    ]);
    await super.setup();
    this._bar = mountBar(this.root);
    this._onClick = (e) => {
      const btn = e.target instanceof Element ? e.target.closest('[data-region]') : null;
      if (!btn || btn.disabled) return;
      const reg = btn.dataset.region;
      if (reg === 'replay') this._replayBond();
      else if (reg === 'mode-dots') this._setBondDisplay('dots');
      else if (reg === 'mode-line') this._setBondDisplay('line');
    };
    this.root?.addEventListener('click', this._onClick);
    if (this._isSetupConfig()) {
      this.stepIndex = 4;
      this._setupRevealed = false;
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
      this._anim = null;
      this._bondDisplay = 'dots';
      this.repaint();
      this.requestUiUpdate?.();
      return;
    }
    super.onBeatChange(beat, count);
  }

  enter(idx) {
    this._animGen += 1;
    this._anim = null;

    if (idx === 4 || this._isSetupConfig()) {
      this._bondDisplay = 'dots';
      return;
    }
    if (idx === 3) {
      // blk-l01-d01 (1 beat, world: "hf")
      this._bondDisplay = 'dots';
      this._startAnim('bond-form', 0.84);
      return;
    }
    if (idx === 0) {
      this._bondDisplay = 'dots';
      this._startAnim('bond-approach', 0.58);
      return;
    }
    if (idx === 1) {
      this._bondDisplay = 'dots';
      this._startAnim('bond-form', 0.84);
      return;
    }
    // idx === 2: Dots / Line toggle starts in dots with subtle morph highlight
    this._bondDisplay = 'dots';
    this._startAnim('bond-morph', 0.54, { from: 'dots', to: 'dots' });
  }

  applyWorldParams(rest, worldId) {
    const raw = rest?.molecule || worldId || 'hf';
    const nextMol = MOL_SPEC[raw] ? raw : 'hf';
    this._molecule = nextMol;
    this._animGen += 1;
    this.clockReset();
    this._anim = null;

    if (this._isSetup()) {
      this._setupRevealed = true;
      this._bondDisplay = 'dots';
      this._startAnim('bond-form', 0.82);
    } else if (this.stepIndex === 0 && this._beatCount === 3) {
      this._startAnim('bond-approach', 0.56);
    } else {
      this._startAnim('bond-form', 0.82);
    }
    this.repaint();
    this.requestUiUpdate?.();
  }

  worldValues() {
    const spec = MOL_SPEC[this._molecule] || MOL_SPEC.hf;
    return {
      ...super.worldValues(),
      molecule: this._molecule,
      leftCount: spec.leftEnd,
      rightCount: spec.rightEnd,
      loneElectrons: (spec.leftLones + spec.rightLones) * 2,
    };
  }

  _startAnim(kind, durSec, extra = {}) {
    const gen = ++this._animGen;
    this.clockReset();
    this._anim = { kind, dur: durSec, ...extra };
    this.play(durSec);
    this.after(durSec + 0.06, () => {
      if (this._animGen !== gen) return;
      this._anim = null;
      this.repaint();
    });
  }

  _replayBond() {
    if (this._isSetup()) return;
    this.clockReset();
    if (this.stepIndex === 0 && this._beatCount === 3) {
      this._startAnim('bond-approach', 0.56);
    } else {
      this._startAnim('bond-form', 0.84);
    }
    this.repaint();
  }

  _setBondDisplay(next) {
    if (this._isSetup()) return;
    const prev = this._bondDisplay;
    this._bondDisplay = next;
    this.clockReset();
    this._startAnim('bond-morph', 0.42, { from: prev, to: next });
    this.repaint();
  }

  stageHeight(st) {
    if (this._isSetup()) return st.portrait ? 264 : 292;
    return st.portrait ? 210 : 248;
  }

  geo(st) {
    const P = st.portrait;
    const W = st.W;
    const H = st.H;
    const cx = W / 2;
    const dotR = P ? 4.9 : 6.4;
    const spread = P ? 11 : 15;
    const badgeFont = P ? 17 : 20;
    const tagFont = P ? 16 : 19;
    const compact = !P && H <= 260;

    const my = P ? (H <= 230 ? 105 : 136) : (compact ? 126 : 148);
    const sep = P ? 78 : 104;
    const lx = cx - sep;
    const rx = cx + sep;
    const atomR = P ? 21 : (compact ? 26 : 28);
    const loneDist = P ? 36 : (compact ? 45 : 48);
    return {
      P, W, H, cx, my, lx, rx, atomR, loneDist, dotR, spread, badgeFont, tagFont,
      nucFont: P ? 19 : (compact ? 23 : 24),
      leftBadge: { x: lx, y: P ? (H <= 230 ? 23 : 30) : (compact ? 30 : 34) },
      rightBadge: { x: rx, y: P ? (H <= 230 ? 23 : 30) : (compact ? 30 : 34) },
      footY: P ? 183 : 216,
    };
  }

  _pillSvg(x, y, text, toneKind = 'neutral', fontSize = 18) {
    const w = Math.max(108, Math.round(text.length * fontSize * 0.56 + 28));
    const h = Math.max(28, fontSize + 12);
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
      + `<rect x="${f1(x - w / 2)}" y="${f1(y - h / 2)}" width="${f1(w)}" height="${f1(h)}" rx="${f1(rx)}" ${fill(bg, `stroke:${rim};stroke-width:2.2`)}/>`
      + `<text x="${f1(x)}" y="${f1(y + 1)}" text-anchor="middle" dominant-baseline="central" `
      + `style="font-family:var(--sim-font);font-weight:800;font-size:${fontSize}px;fill:var(--sim-label)">${text}</text>`
      + `</g>`;
  }

  paint(st) {
    const g = this.geo(st);
    const spec = MOL_SPEC[this._molecule] || MOL_SPEC.hf;
    const anim = this._anim;
    const setup = this._isSetup();
    const isApproach = anim?.kind === 'bond-approach';
    const isForming = anim?.kind === 'bond-form';
    const isMorphing = anim?.kind === 'bond-morph';
    const parts = [];

    parts.push(depthFieldSvg(g.W, g.H, { pad: 6, rx: 18 }));

    const isBonded = setup ? this._setupRevealed : (this.stepIndex >= 1 || this._beatCount === 1);
    const hideCountBadges = setup;

    // Outer lone pairs (data-narr="lone-pairs")
    const loneParts = [];
    if (!isApproach) {
      if (spec.leftLones > 0) {
        for (const ang of [Math.PI, -Math.PI / 2, Math.PI / 2]) {
          loneParts.push(lonePairSvg(g.lx, g.my, ang, g.loneDist, { r: g.dotR * 0.95, spread: g.spread }));
        }
      }
      if (spec.rightLones > 0) {
        for (const ang of [0, -Math.PI / 2, Math.PI / 2]) {
          loneParts.push(lonePairSvg(g.rx, g.my, ang, g.loneDist, { r: g.dotR * 0.95, spread: g.spread }));
        }
      }
      if (!isBonded && !isForming) {
        loneParts.push(electronDotSvg(g.lx + g.loneDist, g.my, { kind: 'lone', r: g.dotR }));
        loneParts.push(electronDotSvg(g.rx - g.loneDist, g.my, { kind: 'lone', r: g.dotR }));
      }
    }
    parts.push(focusGroup('lone-pairs', loneParts.join('')));

    // Bond gap / shared pair (data-narr="bond-pair")
    const bondParts = [];
    if (!isBonded || isForming || isApproach) {
      const sw = g.P ? 26 : 30;
      const sh = g.P ? 40 : 46;
      bondParts.push(
        `<rect x="${f1(g.cx - sw / 2)}" y="${f1(g.my - sh / 2)}" width="${f1(sw)}" height="${f1(sh)}" rx="${f1(sw / 2)}" `
        + `${fill('color-mix(in oklab, var(--sim-electron) 14%, transparent)', 'stroke:var(--sim-electron);stroke-width:2.2;stroke-dasharray:4 4')}/>`
      );
    } else if (!isMorphing) {
      bondParts.push(bondingPairSvg(g.lx, g.my, g.rx, g.my, {
        mode: this._bondDisplay,
        dotR: g.dotR + 0.4,
        spread: g.spread + 2,
        highlight: this.stepIndex === 2,
      }));
    }
    parts.push(focusGroup('bond-pair', bondParts.join('')));

    // Atom discs
    if (!isApproach) {
      parts.push(atomDiscSvg(g.lx, g.my, spec.left, { r: g.atomR, fontSize: g.nucFont }));
      parts.push(atomDiscSvg(g.rx, g.my, spec.right, { r: g.atomR, fontSize: g.nucFont }));
    }

    // Left & right count badges (data-narr="left-count", data-narr="right-count")
    if (!hideCountBadges && !isForming && !isApproach) {
      const lVal = isBonded ? spec.leftEnd : spec.leftStart;
      const rVal = isBonded ? spec.rightEnd : spec.rightStart;
      parts.push(focusGroup('left-count', countBadgeSvg(g.leftBadge.x, g.leftBadge.y, String(lVal), {
        prefix: `${spec.left}: `,
        status: isBonded ? 'ok' : 'neutral',
        fontSize: g.badgeFont,
      })));
      parts.push(focusGroup('right-count', countBadgeSvg(g.rightBadge.x, g.rightBadge.y, String(rVal), {
        prefix: `${spec.right}: `,
        status: isBonded ? 'ok' : 'neutral',
        fontSize: g.badgeFont,
      })));
    } else {
      parts.push(focusGroup('left-count', ''));
      parts.push(focusGroup('right-count', ''));
    }

    // Bottom label on b2 (non-setup only)
    if (!setup && this.stepIndex === 2 && !isForming) {
      const labelTxt = this._bondDisplay === 'line'
        ? `${spec.left}\u2013${spec.right} single bond`
        : '1 shared pair';
      parts.push(this._pillSvg(g.cx, g.footY, labelTxt, 'accent', g.tagFont));
    }

    this._updateBar();
    return { svg: parts.join(''), over: '', head: '' };
  }

  animate(st, t) {
    const anim = this._anim;
    if (!anim) return;
    const g = this.geo(st);
    const raw = clamp01(t / Math.max(0.01, anim.dur));
    const p = easeOut(raw);
    const spec = MOL_SPEC[this._molecule] || MOL_SPEC.hf;

    if (anim.kind === 'bond-approach') {
      const shift = (1 - p) * (g.P ? 22 : 34);
      const lx = g.lx - shift;
      const rx = g.rx + shift;
      let html = '';
      if (spec.leftLones > 0) {
        for (const ang of [Math.PI, -Math.PI / 2, Math.PI / 2]) {
          html += lonePairSvg(lx, g.my, ang, g.loneDist, { r: g.dotR * 0.95, spread: g.spread });
        }
      }
      if (spec.rightLones > 0) {
        for (const ang of [0, -Math.PI / 2, Math.PI / 2]) {
          html += lonePairSvg(rx, g.my, ang, g.loneDist, { r: g.dotR * 0.95, spread: g.spread });
        }
      }
      html += electronDotSvg(lx + g.loneDist, g.my, { kind: 'lone', r: g.dotR });
      html += electronDotSvg(rx - g.loneDist, g.my, { kind: 'lone', r: g.dotR });
      html += atomDiscSvg(lx, g.my, spec.left, { r: g.atomR, fontSize: g.nucFont });
      html += atomDiscSvg(rx, g.my, spec.right, { r: g.atomR, fontSize: g.nucFont });
      if (!this._isSetup()) {
        html += countBadgeSvg(g.leftBadge.x, g.leftBadge.y, String(spec.leftStart), {
          prefix: `${spec.left}: `, status: 'neutral', fontSize: g.badgeFont,
        });
        html += countBadgeSvg(g.rightBadge.x, g.rightBadge.y, String(spec.rightStart), {
          prefix: `${spec.right}: `, status: 'neutral', fontSize: g.badgeFont,
        });
      }
      const grp = this.live.shape('approach-live', 'g', { html });
      this.live.attrs(grp, { opacity: '1' });
      return;
    }

    if (anim.kind === 'bond-form') {
      const half = (g.spread + 2) / 2;
      const lFrom = { x: g.lx + g.loneDist, y: g.my };
      const rFrom = { x: g.rx - g.loneDist, y: g.my };
      const lDst = { x: g.cx, y: g.my - half };
      const rDst = { x: g.cx, y: g.my + half };
      const arc = Math.sin(p * Math.PI) * 14;
      const lx = lFrom.x + (lDst.x - lFrom.x) * p;
      const ly = lFrom.y + (lDst.y - lFrom.y) * p - arc;
      const rx = rFrom.x + (rDst.x - rFrom.x) * p;
      const ry = rFrom.y + (rDst.y - rFrom.y) * p + arc;
      const kindNow = p > 0.42 ? 'bond' : 'lone';
      liveElectron(this.live, 'bf-l', lx, ly, { kind: kindNow, r: g.dotR + 0.4 });
      liveElectron(this.live, 'bf-r', rx, ry, { kind: kindNow, r: g.dotR + 0.4 });

      if (!this._isSetup()) {
        const lVal = p >= 0.72 ? spec.leftEnd : spec.leftStart;
        const rVal = p >= 0.72 ? spec.rightEnd : spec.rightStart;
        const lb = this.live.shape('bf-lb', 'g', {
          html: countBadgeSvg(g.leftBadge.x, g.leftBadge.y, String(lVal), {
            prefix: `${spec.left}: `, status: lVal === spec.leftEnd ? 'ok' : 'neutral', fontSize: g.badgeFont,
          }),
        });
        this.live.attrs(lb, { opacity: '1' });
        const rb = this.live.shape('bf-rb', 'g', {
          html: countBadgeSvg(g.rightBadge.x, g.rightBadge.y, String(rVal), {
            prefix: `${spec.right}: `, status: rVal === spec.rightEnd ? 'ok' : 'neutral', fontSize: g.badgeFont,
          }),
        });
        this.live.attrs(rb, { opacity: '1' });
      }
      return;
    }

    if (anim.kind === 'bond-morph') {
      const toLine = anim.to === 'line';
      const fromLine = anim.from === 'line';
      const lineFrac = fromLine === toLine
        ? (toLine ? 1 : Math.sin(raw * Math.PI) * 0.45)
        : (toLine ? p : 1 - p);
      const half = ((g.spread + 2) / 2) * (1 - lineFrac * 0.85);
      const lineHalf = 22 * lineFrac;
      let html = '';
      if (lineFrac > 0.04) {
        html += `<line x1="${f1(g.cx - lineHalf)}" y1="${f1(g.my)}" x2="${f1(g.cx + lineHalf)}" y2="${f1(g.my)}" ${stroke(shade('var(--sim-electron)', 55), 7)}/>`;
        html += `<line x1="${f1(g.cx - lineHalf)}" y1="${f1(g.my)}" x2="${f1(g.cx + lineHalf)}" y2="${f1(g.my)}" ${stroke('var(--sim-electron)', 4.2)}/>`;
      }
      if (1 - lineFrac > 0.06) {
        const op = f1(1 - lineFrac * 0.85);
        html += `<g style="opacity:${op}">`
          + electronDotSvg(g.cx, g.my - half, { kind: 'bond', r: g.dotR + 0.4 })
          + electronDotSvg(g.cx, g.my + half, { kind: 'bond', r: g.dotR + 0.4 })
          + `</g>`;
      }
      const grp = this.live.shape('morph-live', 'g', { html });
      this.live.attrs(grp, { opacity: '1' });
    }
  }

  _updateBar() {
    if (!this._bar) return;
    if (this._isSetup()) {
      this._bar.innerHTML = '';
      this._bar.style.display = 'none';
      return;
    }
    if (this.stepIndex === 0 && this._beatCount === 3) {
      this._bar.innerHTML = '';
      this._bar.style.display = 'none';
      return;
    }
    if (this.stepIndex === 2 && this._beatCount === 3) {
      this._bar.style.display = 'flex';
      const dotsOn = this._bondDisplay === 'dots';
      this._bar.innerHTML =
        `<button type="button" class="ld-act ${dotsOn ? 'ld-act--primary' : 'ld-act--quiet'}" data-region="mode-dots" aria-pressed="${dotsOn}">Dots</button>`
        + `<button type="button" class="ld-act ${!dotsOn ? 'ld-act--primary' : 'ld-act--quiet'}" data-region="mode-line" aria-pressed="${!dotsOn}">Line</button>`
        + `<button type="button" class="ld-act ld-act--quiet" data-region="replay">Replay</button>`;
      return;
    }
    this._bar.style.display = 'flex';
    this._bar.innerHTML =
      `<button type="button" class="ld-act ld-act--primary" data-region="replay">Replay</button>`;
  }

  testState() {
    const spec = MOL_SPEC[this._molecule] || MOL_SPEC.hf;
    return {
      step: this.stepIndex,
      molecule: this._molecule,
      bondDisplay: this._bondDisplay,
      leftCount: spec.leftEnd,
      rightCount: spec.rightEnd,
      loneElectrons: (spec.leftLones + spec.rightLones) * 2,
      setup: this._isSetup(),
      animating: !!this._anim,
    };
  }

  css() {
    return BOND_CSS + QUILL_HOST_CSS + (this._narrCss || '') + `
.ld-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: var(--sim-space-2, 8px);
  padding: 4px 6px 2px;
}
.ld-act {
  min-height: 44px;
  min-width: 78px;
  padding: 0 14px;
  border-radius: 999px;
  border: 2.5px solid var(--sim-stroke);
  font: 800 16px/1 var(--sim-font);
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
.ld-act--primary {
  background: var(--sim-accent);
  color: var(--sim-ink-on-accent, var(--sim-bg-surface));
  box-shadow: 0 3px 0 color-mix(in oklab, var(--sim-accent) 55%, black);
}
.ld-act--quiet {
  background: var(--sim-bg-surface);
  color: var(--sim-label);
  box-shadow: 0 3px 0 var(--sim-stroke);
}
.ld-act:focus-visible {
  outline: 3px solid var(--sim-accent);
  outline-offset: 2px;
}
`;
  }
}
