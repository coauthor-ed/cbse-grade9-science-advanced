/**
 * FluorineSymbolScene - Quill-look SVG scene for L01 Fluorine Lewis Symbol (blk-l01-s04).
 *
 * 2 beats:
 *  - b0: F disc (data-narr="f-symbol"), 4 clickable sides (data-narr="dot-sides"),
 *        counter badge (data-narr="dot-count", 0 -> 7), inline Auto-place 7 / Reset (>=44px).
 *        Animates 1-per-side (1..4) then pairing (5..7) -> 3 pairs + 1 single.
 *  - b1: fades in config-tag (data-narr="config-tag": "2, 7 -> 7 outer dots") preserving
 *        any valid 7-dot placement the learner tapped (never overwrites learner's side order).
 *
 * Exact data-narr IDs: f-symbol, dot-sides, dot-count, config-tag.
 */
import { SvgScene, fill } from 'simulations/base/kit/SimSvg.js';
import { clamp01 } from 'simulations/base/kit/SimLook.js';
import {
  BOND_CSS, depthFieldSvg, atomDiscSvg, valenceSlots, electronDotSvg,
  countBadgeSvg, liveElectron,
} from '../shared/BondingAtoms.js';
import { QUILL_HOST_CSS, focusGroup, wireNarrationFocus } from '../shared/QuillHost.js';

const MAP2 = [{ idx: 0, dwellMs: null }, { idx: 1, dwellMs: null }];

// Auto-place sequence: 1 per side first (top, right, bottom, left), then pair (top, right, bottom)
const AUTO_SEQ = [0, 1, 2, 3, 0, 1, 2];

const f1 = (v) => (Number.isFinite(v) ? v : 0).toFixed(1);
const easeOut = (t) => 1 - Math.pow(1 - clamp01(t), 3);

function mountBar(parent) {
  const el = document.createElement('div');
  el.className = 'fs-bar';
  parent.appendChild(el);
  return el;
}

function sumCounts(arr) {
  return arr[0] + arr[1] + arr[2] + arr[3];
}

export class FluorineSymbolScene extends SvgScene {
  static CONTINUOUS = false;
  static BEAT_STEP_MAP = MAP2;
  static CONTROLS = [];
  static WIDTH = 600;
  static HEIGHT = 376;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 296;
  static ARIA_LABEL = 'Lewis dot symbol for fluorine showing seven outer electrons arranged around four clickable sides of the element letter F (three pairs plus one single dot) matching the 2, 7 arrangement.';

  async setup() {
    this._sideCounts = [2, 2, 2, 1];
    this._userTouchedSides = false;
    this._note = '';
    this._anim = null;
    this._animGen = 0;
    this._narrCss = wireNarrationFocus(this, ['f-symbol', 'dot-sides', 'dot-count', 'config-tag']);
    await super.setup();
    this._bar = mountBar(this.root);
    this._onClick = (e) => {
      const btn = e.target instanceof Element ? e.target.closest('[data-region]') : null;
      if (!btn || btn.disabled) return;
      const reg = btn.dataset.region;
      if (reg === 'auto-place') this._runAutoPlace();
      else if (reg === 'reset-dots') this._resetSymbolDots();
      else if (reg.startsWith('side-')) this._tapSide(Number(reg.slice(5)));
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
    this._note = '';
    if (idx === 0) {
      this._userTouchedSides = false;
      this._sideCounts = [2, 2, 2, 1];
      this._startAnim('symbol-auto', 1.02);
    } else {
      // b1: preserve any valid 7-dot placement the learner tapped!
      if (!this._userTouchedSides || sumCounts(this._sideCounts) !== 7) {
        this._sideCounts = [2, 2, 2, 1];
      }
      this._startAnim('symbol-tag', 0.56);
    }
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

  _runAutoPlace() {
    this._note = '';
    this._userTouchedSides = false;
    this._sideCounts = [2, 2, 2, 1];
    this.clockReset();
    this._startAnim('symbol-auto', 1.02);
    this.repaint();
  }

  _resetSymbolDots() {
    this._animGen += 1;
    this.clockReset();
    this._anim = null;
    this._note = '';
    this._userTouchedSides = true;
    this._sideCounts = [0, 0, 0, 0];
    this.repaint();
  }

  _tapSide(idx) {
    if (idx < 0 || idx > 3) return;
    const total = sumCounts(this._sideCounts);
    if (total >= 7) {
      this._note = '7 outer dots placed';
      this.repaint();
      return;
    }
    if (this._sideCounts[idx] >= 2) {
      this._note = 'Max 2 dots per side';
      this.repaint();
      return;
    }
    this._userTouchedSides = true;
    this._note = '';
    const slotNum = this._sideCounts[idx];
    this._sideCounts[idx] += 1;
    this.clockReset();
    this._startAnim('symbol-tap', 0.36, { sideIdx: idx, slotNum });
    this.repaint();
  }

  stageHeight(st) {
    const hasBar = this.stepIndex === 0;
    if (st.portrait) return hasBar ? 210 : 264;
    return hasBar ? 276 : 310;
  }

  geo(st) {
    const P = st.portrait;
    const W = st.W;
    const H = st.H;
    const cx = W / 2;
    const dotR = P ? 5.0 : 6.5;
    const spread = P ? 12 : 15;
    const badgeFont = P ? 17 : 20;
    const sx = P ? cx : (this.stepIndex === 1 ? 204 : cx);
    const sy = P ? (this.stepIndex === 1 ? 112 : 122) : (this.stepIndex === 1 ? 164 : 150);
    const atomR = P ? 23 : 34;
    const slotDist = P ? 44 : 58;
    return {
      P, W, H, cx, sx, sy, atomR, slotDist, dotR, spread, badgeFont,
      nucFont: P ? 21 : 27,
      countBadge: P ? { x: cx, y: 24 } : { x: sx, y: 36 },
      configTag: P ? { x: cx, y: 220 } : { x: 444, y: 164 },
    };
  }

  paint(st) {
    const g = this.geo(st);
    const anim = this._anim;
    const isAuto = anim?.kind === 'symbol-auto';
    const isTap = anim?.kind === 'symbol-tap';
    const isTagAnim = anim?.kind === 'symbol-tag';
    const slots = valenceSlots(g.sx, g.sy, g.atomR, { sides: 4, dist: g.slotDist, spread: g.spread });
    const total = sumCounts(this._sideCounts);
    const parts = [];

    parts.push(depthFieldSvg(g.W, g.H, { pad: 6, rx: 18 }));

    // 4 clickable sides (data-narr="dot-sides")
    const sideParts = [];
    slots.forEach((sl, idx) => {
      const cnt = isAuto ? 0 : this._sideCounts[idx];
      const horiz = idx === 0 || idx === 2;
      const bw = horiz ? (g.P ? 40 : 52) : (g.P ? 26 : 36);
      const bh = horiz ? (g.P ? 26 : 36) : (g.P ? 40 : 52);
      const interactive = this.stepIndex === 0;
      const boxCol = cnt === 2
        ? 'color-mix(in oklab, var(--sim-gold) 18%, transparent)'
        : 'color-mix(in oklab, var(--sim-bg-surface) 70%, transparent)';
      const rimCol = cnt === 2
        ? 'color-mix(in oklab, var(--sim-gold) 70%, var(--sim-stroke))'
        : 'var(--sim-stroke)';
      const dash = cnt === 0 ? ';stroke-dasharray:4 4' : '';

      let inner = '';
      if (interactive) {
        // Guaranteed >=44px screen hit target
        inner += `<rect x="${f1(sl.cx - 28)}" y="${f1(sl.cy - 28)}" width="56" height="56" rx="14" fill="transparent"/>`;
      }
      inner += `<rect class="ba-slot-ring" x="${f1(sl.cx - bw / 2)}" y="${f1(sl.cy - bh / 2)}" width="${f1(bw)}" height="${f1(bh)}" rx="${f1(Math.min(bw, bh) / 2)}" `
        + `${fill(boxCol, `stroke:${rimCol};stroke-width:2${dash}`)}/>`;

      if (!isAuto) {
        const hideLast = isTap && anim.sideIdx === idx;
        const drawn = hideLast ? Math.max(0, cnt - 1) : cnt;
        if (drawn === 1) {
          inner += electronDotSvg(sl.cx, sl.cy, { kind: 'lone', r: g.dotR });
        } else if (drawn === 2) {
          inner += electronDotSvg(sl.dots[0].x, sl.dots[0].y, { kind: 'lone', r: g.dotR });
          inner += electronDotSvg(sl.dots[1].x, sl.dots[1].y, { kind: 'lone', r: g.dotR });
        }
      }

      if (interactive) {
        sideParts.push(
          `<g class="ba-slot-hit" data-region="side-${idx}" aria-label="Place dot on ${sl.id} side">${inner}</g>`
        );
      } else {
        sideParts.push(`<g>${inner}</g>`);
      }
    });
    parts.push(focusGroup('dot-sides', sideParts.join('')));

    // Central F symbol (data-narr="f-symbol")
    parts.push(focusGroup('f-symbol', atomDiscSvg(g.sx, g.sy, 'F', { r: g.atomR, fontSize: g.nucFont })));

    // Dot count badge (data-narr="dot-count")
    if (!isAuto) {
      parts.push(focusGroup('dot-count', countBadgeSvg(g.countBadge.x, g.countBadge.y, `${total} / 7`, {
        prefix: 'Dots: ',
        status: total === 7 ? 'ok' : 'neutral',
        fontSize: g.badgeFont,
      })));
    } else {
      parts.push(focusGroup('dot-count', ''));
    }

    // Config tag on b1 (data-narr="config-tag")
    if (this.stepIndex === 1 && !isTagAnim) {
      const pairs = this._sideCounts.filter((n) => n === 2).length;
      const singles = this._sideCounts.filter((n) => n === 1).length;
      const boxW = g.P ? 284 : 254;
      const boxH = g.P ? 66 : 112;
      const tx = g.configTag.x;
      const ty = g.configTag.y;
      const tagSvg =
        `<rect x="${f1(tx - boxW / 2)}" y="${f1(ty - boxH / 2)}" width="${f1(boxW)}" height="${f1(boxH)}" rx="16" `
        + `${fill('var(--sim-bg-surface)', 'stroke:var(--sim-accent);stroke-width:2.4')}/>`
        + `<text x="${f1(tx)}" y="${f1(ty - (g.P ? 13 : 20))}" text-anchor="middle" dominant-baseline="central" `
        + `style="font-family:var(--sim-font);font-weight:800;font-size:${g.P ? 18 : 20}px;fill:var(--sim-accent)">2, 7 \u2192 7 outer dots</text>`
        + `<text x="${f1(tx)}" y="${f1(ty + (g.P ? 14 : 18))}" text-anchor="middle" dominant-baseline="central" `
        + `style="font-family:var(--sim-font);font-weight:800;font-size:${g.P ? 17 : 18}px;fill:var(--sim-label)">${pairs} pairs + ${singles} single</text>`;
      parts.push(focusGroup('config-tag', tagSvg));
    } else {
      parts.push(focusGroup('config-tag', ''));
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

    if (anim.kind === 'symbol-auto') {
      const slots = valenceSlots(g.sx, g.sy, g.atomR, { sides: 4, dist: g.slotDist, spread: g.spread });
      const placedPerSide = [0, 0, 0, 0];
      let landedCount = 0;

      for (let i = 0; i < AUTO_SEQ.length; i++) {
        const sIdx = AUTO_SEQ[i];
        const ord = placedPerSide[sIdx];
        placedPerSide[sIdx] += 1;
        const sl = slots[sIdx];
        const willBePair = this._sideCounts[sIdx] === 2;
        const dst = willBePair ? sl.dots[ord] : { x: sl.cx, y: sl.cy };
        const startAt = i * 0.10;
        const local = easeOut(clamp01((raw - startAt) / 0.34));
        if (local <= 0.01) continue;
        if (local >= 0.75) landedCount += 1;
        const srcX = g.sx + Math.cos(sl.ang) * (g.slotDist + (g.P ? 36 : 56));
        const srcY = g.sy + Math.sin(sl.ang) * (g.slotDist + (g.P ? 36 : 56));
        liveElectron(this.live, `auto-dot-${i}`, srcX + (dst.x - srcX) * local, srcY + (dst.y - srcY) * local, {
          kind: 'lone', r: g.dotR,
        });
      }
      const badge = this.live.shape('sym-badge-live', 'g', {
        html: countBadgeSvg(g.countBadge.x, g.countBadge.y, `${landedCount} / 7`, {
          prefix: 'Dots: ', status: landedCount === 7 ? 'ok' : 'neutral', fontSize: g.badgeFont,
        }),
      });
      this.live.attrs(badge, { opacity: '1' });
      return;
    }

    if (anim.kind === 'symbol-tap') {
      const slots = valenceSlots(g.sx, g.sy, g.atomR, { sides: 4, dist: g.slotDist, spread: g.spread });
      const sl = slots[anim.sideIdx];
      const dst = anim.slotNum === 1 ? sl.dots[1] : { x: sl.cx, y: sl.cy };
      const srcX = g.sx + Math.cos(sl.ang) * (g.slotDist + (g.P ? 32 : 48));
      const srcY = g.sy + Math.sin(sl.ang) * (g.slotDist + (g.P ? 32 : 48));
      liveElectron(this.live, 'tap-dot', srcX + (dst.x - srcX) * p, srcY + (dst.y - srcY) * p, {
        kind: 'lone', r: g.dotR,
      });
      return;
    }

    if (anim.kind === 'symbol-tag') {
      const pairs = this._sideCounts.filter((n) => n === 2).length;
      const singles = this._sideCounts.filter((n) => n === 1).length;
      const boxW = g.P ? 284 : 254;
      const boxH = g.P ? 66 : 112;
      const tx = g.configTag.x + (1 - p) * 26;
      const ty = g.configTag.y;
      const grp = this.live.shape('tag-live', 'g', {
        html:
          `<rect x="${f1(tx - boxW / 2)}" y="${f1(ty - boxH / 2)}" width="${f1(boxW)}" height="${f1(boxH)}" rx="16" `
          + `${fill('var(--sim-bg-surface)', 'stroke:var(--sim-accent);stroke-width:2.4')}/>`
          + `<text x="${f1(tx)}" y="${f1(ty - (g.P ? 13 : 20))}" text-anchor="middle" dominant-baseline="central" `
          + `style="font-family:var(--sim-font);font-weight:800;font-size:${g.P ? 18 : 20}px;fill:var(--sim-accent)">2, 7 \u2192 7 outer dots</text>`
          + `<text x="${f1(tx)}" y="${f1(ty + (g.P ? 14 : 18))}" text-anchor="middle" dominant-baseline="central" `
          + `style="font-family:var(--sim-font);font-weight:800;font-size:${g.P ? 17 : 18}px;fill:var(--sim-label)">${pairs} pairs + ${singles} single</text>`,
      });
      this.live.attrs(grp, { opacity: f1(p) });
    }
  }

  _updateBar() {
    if (!this._bar) return;
    if (this.stepIndex !== 0) {
      this._bar.innerHTML = '';
      this._bar.style.display = 'none';
      return;
    }
    this._bar.style.display = 'flex';
    const noteHtml = this._note ? `<span class="fs-note" role="status">${this._note}</span>` : '';
    this._bar.innerHTML =
      `<button type="button" class="fs-act fs-act--primary" data-region="auto-place">Auto-place 7</button>`
      + `<button type="button" class="fs-act fs-act--quiet" data-region="reset-dots">Reset</button>`
      + noteHtml;
  }

  testState() {
    return {
      step: this.stepIndex,
      sideCounts: [...this._sideCounts],
      totalDots: sumCounts(this._sideCounts),
      animating: !!this._anim,
    };
  }

  css() {
    return BOND_CSS + QUILL_HOST_CSS + (this._narrCss || '') + `
.fs-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: var(--sim-space-2, 8px);
  padding: 4px 6px 2px;
}
.fs-act {
  min-height: 44px;
  min-width: 84px;
  padding: 0 16px;
  border-radius: 999px;
  border: 2.5px solid var(--sim-stroke);
  font: 800 16px/1 var(--sim-font);
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
.fs-act--primary {
  background: var(--sim-accent);
  color: var(--sim-ink-on-accent, var(--sim-bg-surface));
  box-shadow: 0 3px 0 color-mix(in oklab, var(--sim-accent) 55%, black);
}
.fs-act--quiet {
  background: var(--sim-bg-surface);
  color: var(--sim-label);
  box-shadow: 0 3px 0 var(--sim-stroke);
}
.fs-act:focus-visible {
  outline: 3px solid var(--sim-accent);
  outline-offset: 2px;
}
.fs-note {
  font: 800 15px/1.2 var(--sim-font);
  color: var(--sim-label);
  padding: 6px 12px;
  border-radius: 999px;
  border: 2px solid var(--sim-warning);
  background: color-mix(in oklab, var(--sim-warning) 18%, var(--sim-bg-surface));
}
`;
  }
}
