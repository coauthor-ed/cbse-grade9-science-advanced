/**
 * ValenceShellScene - Quill-look SVG scene for L01 Valence Shells (blk-l01-s01 & blk-l01-s02).
 *
 * Mounts in two contexts:
 *  - intro (blk-l01-s01, 3 beats):
 *      b0: animates 7 outer dots settling into F's 8-seat shell (2, 7; badge 7) and 1 into
 *          H's 2-seat shell (badge 1); no tap button enabled yet.
 *      b1: highlights pulsing empty-seat on both shells with target tags (Target 2, Target 8).
 *      b2: makes F's empty-seat directly tappable (>=44px hit target) + inline Fill seat / Reset
 *          buttons animating a spare electron flying into F's seat (7 -> 8, NO celebrate()).
 *  - setup (blk-l01-s02, hostRole === 'setup' / role === 'setup' / MAX_SAFE_INTEGER / count === 0):
 *      Cold-start H (1/2) + F (7/8) at rest. ZERO action buttons, ZERO answer hint.
 *
 * Exact data-narr IDs: f-shell, h-shell, empty-seat.
 */
import { SvgScene, fill, stroke } from 'simulations/base/kit/SimSvg.js';
import { clamp01 } from 'simulations/base/kit/SimLook.js';
import {
  BOND_CSS, depthFieldSvg, atomDiscSvg, electronDotSvg,
  emptySeatSvg, countBadgeSvg, liveElectron,
} from '../shared/BondingAtoms.js';
import { QUILL_HOST_CSS, focusGroup, wireNarrationFocus } from '../shared/QuillHost.js';

const TAU = Math.PI * 2;
const MAP3 = [{ idx: 0, dwellMs: null }, { idx: 1, dwellMs: null }, { idx: 2, dwellMs: null }];
const MAP0 = [{ idx: 3, dwellMs: null }];

const f1 = (v) => (Number.isFinite(v) ? v : 0).toFixed(1);
const easeOut = (t) => 1 - Math.pow(1 - clamp01(t), 3);

function mountBar(parent) {
  const el = document.createElement('div');
  el.className = 'vs-bar';
  parent.appendChild(el);
  return el;
}

/** 8 seats on F's outer ring starting at angle PI (9 o'clock, facing H) so seat 0 is the empty seat facing H. */
function fOuterSeats(cx, cy, r) {
  const out = [];
  for (let i = 0; i < 8; i++) {
    const ang = Math.PI + (i / 8) * TAU;
    out.push({ x: cx + Math.cos(ang) * r, y: cy + Math.sin(ang) * r, ang });
  }
  return out;
}

/** 2 seats on H's shell: seat 0 at angle 0 (3 o'clock, empty seat facing F), seat 1 at angle PI (9 o'clock, occupied). */
function hOuterSeats(cx, cy, r) {
  return [
    { x: cx + r, y: cy, ang: 0 },
    { x: cx - r, y: cy, ang: Math.PI },
  ];
}

export class ValenceShellScene extends SvgScene {
  static CONTINUOUS = false;
  static BEAT_STEP_MAP = MAP3;
  static BEAT_MAPS = { 3: MAP3, 0: MAP0 };
  static CONTROLS = [];
  static WIDTH = 600;
  static HEIGHT = 404;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 480;
  static ARIA_LABEL = 'Outer electron shells of hydrogen (1 electron in a 2-seat shell) and fluorine (2 inner and 7 outer electrons in an 8-seat shell), each showing one empty valence seat.';

  _isSetupConfig() {
    const cfg = this.config || {};
    return cfg.hostRole === 'setup' || cfg.role === 'setup';
  }

  _isSetup() {
    return this._isSetupConfig() || this.stepIndex === 3;
  }

  async setup() {
    this._filled = false;
    this._anim = null;
    this._animGen = 0;
    this._beatCount = 3;
    this._narrCss = wireNarrationFocus(this, ['f-shell', 'h-shell', 'empty-seat']);
    await super.setup();
    this._bar = mountBar(this.root);
    this._onClick = (e) => {
      const btn = e.target instanceof Element ? e.target.closest('[data-region]') : null;
      if (!btn || btn.disabled) return;
      const reg = btn.dataset.region;
      if (reg === 'fill-seat') this._triggerFillSeat();
      else if (reg === 'reset-seat') this._triggerResetSeat();
    };
    this.root?.addEventListener('click', this._onClick);
    if (this._isSetupConfig()) {
      this.stepIndex = 3;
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
      this.stepIndex = 3;
      this.root.dataset.step = '3';
      this._animGen += 1;
      this.clockReset();
      this._anim = null;
      this._filled = false;
      this.repaint();
      this.requestUiUpdate?.();
      return;
    }
    super.onBeatChange(beat, count);
  }

  enter(idx) {
    this._animGen += 1;
    this._anim = null;
    this._filled = false;
    if (this._isSetupConfig() || idx === 3) {
      return;
    }
    if (idx === 0) {
      this._startAnim('intro-settle', 0.78);
    } else if (idx === 1) {
      this._startAnim('intro-pulse', 0.68);
    } else {
      this._startAnim('intro-ready', 0.56);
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

  _triggerFillSeat() {
    if (this._isSetup() || this.stepIndex !== 2) return;
    this._filled = true;
    this._startAnim('intro-fill', 0.64);
    this.repaint();
  }

  _triggerResetSeat() {
    if (this._isSetup() || this.stepIndex !== 2) return;
    this._animGen += 1;
    this.clockReset();
    this._anim = null;
    this._filled = false;
    this._startAnim('intro-ready', 0.42);
    this.repaint();
  }

  stageHeight(st) {
    const hasBar = !this._isSetup() && this.stepIndex === 2;
    if (st.portrait) return hasBar ? 364 : 386;
    return hasBar ? 308 : 360;
  }

  geo(st) {
    const P = st.portrait;
    const W = st.W;
    const H = st.H;
    const compact = !P && H <= 320;
    const dotR = P ? 5.6 : 6.4;
    const innerDotR = P ? 4.4 : 4.8;
    const badgeFont = P ? 18 : 20;
    const tagFont = P ? 18 : 19;
    const nucFont = P ? 20 : 22;

    const cy = P ? 182 : (compact ? 158 : 180);
    const hx = P ? 96 : 158;
    const fx = P ? 264 : 418;
    const hR = P ? 46 : (compact ? 50 : 54);
    const fOuterR = P ? 72 : (compact ? 76 : 82);
    const fInnerR = P ? 41 : (compact ? 44 : 47);
    const nucR = P ? 20 : 22;
    const spareReady = { x: fx - fOuterR - (P ? 22 : 34), y: cy - (P ? 46 : 46) };

    return {
      P, W, H, cy, hx, fx, hR, fOuterR, fInnerR, nucR,
      midX: (hx + fx) / 2,
      spareReady,
      dotR, innerDotR, badgeFont, tagFont, nucFont,
      hBadge: { x: hx, y: P ? 44 : (compact ? 34 : 42) },
      fBadge: { x: fx, y: P ? 44 : (compact ? 34 : 42) },
      hTagY: P ? 310 : (compact ? 278 : 316),
      fTagY: P ? 310 : (compact ? 278 : 316),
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
    const isSetup = this._isSetup();
    const isIntro = !isSetup;
    const beat = this.stepIndex;
    const settling = anim?.kind === 'intro-settle';
    const filling = anim?.kind === 'intro-fill';
    const fCount = this._filled ? 8 : 7;
    const hSeats = hOuterSeats(g.hx, g.cy, g.hR);
    const fSeats = fOuterSeats(g.fx, g.cy, g.fOuterR);
    const parts = [];

    parts.push(depthFieldSvg(g.W, g.H, { pad: 6, rx: 18 }));

    // Hydrogen shell (data-narr="h-shell")
    const hParts = [];
    hParts.push(
      `<circle cx="${f1(g.hx)}" cy="${f1(g.cy)}" r="${f1(g.hR)}" `
      + `${stroke(beat === 1 && isIntro ? 'var(--sim-accent)' : 'var(--sim-stroke)', beat === 1 && isIntro ? 3 : 2.4)}/>`
    );
    if (!settling) {
      hParts.push(electronDotSvg(hSeats[1].x, hSeats[1].y, { kind: 'lone', r: g.dotR }));
    }
    hParts.push(atomDiscSvg(g.hx, g.cy, 'H', { r: g.nucR, fontSize: g.nucFont }));
    if (!settling) {
      hParts.push(countBadgeSvg(g.hBadge.x, g.hBadge.y, isSetup ? '1 / 2' : '1', {
        prefix: 'H: ',
        status: 'neutral',
        fontSize: g.badgeFont,
      }));
    }
    if (isIntro && beat === 0) {
      hParts.push(this._pillTagSvg(g.hx, g.hTagY, '1 outer', 'neutral', g.tagFont));
    } else if (isIntro && beat >= 1) {
      hParts.push(this._pillTagSvg(g.hx, g.hTagY, 'Target 2', 'accent', g.tagFont));
    }
    parts.push(focusGroup('h-shell', hParts.join('')));

    // Fluorine shell (data-narr="f-shell")
    const fParts = [];
    fParts.push(
      `<circle cx="${f1(g.fx)}" cy="${f1(g.cy)}" r="${f1(g.fInnerR)}" `
      + `${stroke('color-mix(in oklab, var(--sim-stroke) 58%, transparent)', 2, 'stroke-dasharray:5 5')}/>`
    );
    fParts.push(electronDotSvg(g.fx, g.cy - g.fInnerR, { kind: 'inner', r: g.innerDotR }));
    fParts.push(electronDotSvg(g.fx, g.cy + g.fInnerR, { kind: 'inner', r: g.innerDotR }));
    fParts.push(
      `<circle cx="${f1(g.fx)}" cy="${f1(g.cy)}" r="${f1(g.fOuterR)}" `
      + `${stroke(beat === 1 && isIntro ? 'var(--sim-accent)' : 'var(--sim-stroke)', beat === 1 && isIntro ? 3 : 2.4)}/>`
    );
    if (!settling) {
      for (let i = 1; i < 8; i++) {
        fParts.push(electronDotSvg(fSeats[i].x, fSeats[i].y, { kind: 'lone', r: g.dotR }));
      }
    }
    if (isIntro && beat === 2 && this._filled && !filling) {
      fParts.push(electronDotSvg(fSeats[0].x, fSeats[0].y, { kind: 'bond', r: g.dotR + 0.5, halo: true }));
    }
    fParts.push(atomDiscSvg(g.fx, g.cy, 'F', { r: g.nucR, fontSize: g.nucFont }));
    if (!settling && !filling) {
      fParts.push(countBadgeSvg(g.fBadge.x, g.fBadge.y, isSetup ? '7 / 8' : String(fCount), {
        prefix: 'F: ',
        status: !isSetup && fCount === 8 ? 'ok' : 'neutral',
        fontSize: g.badgeFont,
      }));
    }
    if (isIntro && beat === 0) {
      fParts.push(this._pillTagSvg(g.fx, g.fTagY, '2, 7', 'neutral', g.tagFont));
    } else if (isIntro && beat === 1) {
      fParts.push(this._pillTagSvg(g.fx, g.fTagY, 'Target 8', 'accent', g.tagFont));
    } else if (isIntro && beat === 2) {
      fParts.push(this._pillTagSvg(g.fx, g.fTagY, this._filled ? '8 full' : 'Target 8', this._filled ? 'good' : 'accent', g.tagFont));
    }
    parts.push(focusGroup('f-shell', fParts.join('')));

    // Empty seat(s) group (data-narr="empty-seat")
    const seatParts = [];
    const pulseSeats = isIntro && beat === 1;
    if (pulseSeats) {
      seatParts.push(
        `<circle class="ba-pulse" cx="${f1(hSeats[0].x)}" cy="${f1(hSeats[0].y)}" r="${f1(g.dotR + 8)}" `
        + `${fill('color-mix(in oklab, var(--sim-annot) 20%, transparent)', 'stroke:var(--sim-annot);stroke-width:2.2')}/>`
      );
    }
    seatParts.push(emptySeatSvg(hSeats[0].x, hSeats[0].y, {
      r: g.dotR + 1.4,
      color: isSetup ? 'var(--sim-stroke)' : 'var(--sim-annot)',
    }));
    if (!(isIntro && beat === 2 && this._filled && !filling)) {
      if (pulseSeats || (isIntro && beat === 2 && !this._filled)) {
        seatParts.push(
          `<circle class="ba-pulse" cx="${f1(fSeats[0].x)}" cy="${f1(fSeats[0].y)}" r="${f1(g.dotR + 8.5)}" `
          + `${fill('color-mix(in oklab, var(--sim-annot) 20%, transparent)', 'stroke:var(--sim-annot);stroke-width:2.4')}/>`
        );
      }
      if (isIntro && beat === 2) {
        seatParts.push(
          `<g class="ba-slot-hit" data-region="fill-seat" aria-label="Fill fluorine empty seat">`
          + `<circle cx="${f1(fSeats[0].x)}" cy="${f1(fSeats[0].y)}" r="34" fill="transparent"/>`
          + emptySeatSvg(fSeats[0].x, fSeats[0].y, { r: g.dotR + 1.6, color: 'var(--sim-annot)' })
          + `</g>`
        );
      } else {
        seatParts.push(emptySeatSvg(fSeats[0].x, fSeats[0].y, {
          r: g.dotR + 1.4,
          color: isSetup ? 'var(--sim-stroke)' : 'var(--sim-annot)',
        }));
      }
    }
    if (isIntro && beat === 2 && !this._filled && !anim) {
      seatParts.push(
        `<line x1="${f1(g.spareReady.x + 8)}" y1="${f1(g.spareReady.y + 8)}" x2="${f1(fSeats[0].x - 10)}" y2="${f1(fSeats[0].y - 10)}" `
        + `${stroke('var(--sim-electron)', 2.2, 'stroke-dasharray:4 4;opacity:0.85')}/>`
      );
      seatParts.push(electronDotSvg(g.spareReady.x, g.spareReady.y, { kind: 'bond', r: g.dotR, halo: true }));
    }
    parts.push(focusGroup('empty-seat', seatParts.join('')));

    this._updateBar();
    return { svg: parts.join(''), over: '', head: '' };
  }

  animate(st, t) {
    const anim = this._anim;
    if (!anim) return;
    const g = this.geo(st);
    const raw = clamp01(t / Math.max(0.01, anim.dur));
    const p = easeOut(raw);

    if (anim.kind === 'intro-settle') {
      const hSeats = hOuterSeats(g.hx, g.cy, g.hR);
      const fSeats = fOuterSeats(g.fx, g.cy, g.fOuterR);
      const hs = hSeats[1];
      const hStartX = hs.x - 44;
      const hStartY = hs.y - 20;
      liveElectron(this.live, 'settle-h', hStartX + (hs.x - hStartX) * p, hStartY + (hs.y - hStartY) * p, { kind: 'lone', r: g.dotR });

      let landed = 0;
      for (let i = 1; i < 8; i++) {
        const s = fSeats[i];
        const delay = (i - 1) * 0.06;
        const local = easeOut(clamp01((raw - delay) / 0.58));
        if (local >= 0.8) landed += 1;
        const sx = g.fx + Math.cos(s.ang) * (g.fOuterR + 46);
        const sy = g.cy + Math.sin(s.ang) * (g.fOuterR + 46);
        liveElectron(this.live, `settle-f-${i}`, sx + (s.x - sx) * local, sy + (s.y - sy) * local, { kind: 'lone', r: g.dotR });
      }
      const hBadge = this.live.shape('badge-h-live', 'g', {
        html: countBadgeSvg(g.hBadge.x, g.hBadge.y, p >= 0.72 ? '1' : '0', { prefix: 'H: ', status: 'neutral', fontSize: g.badgeFont }),
      });
      this.live.attrs(hBadge, { opacity: '1' });
      const fBadge = this.live.shape('badge-f-live', 'g', {
        html: countBadgeSvg(g.fBadge.x, g.fBadge.y, String(landed), { prefix: 'F: ', status: 'neutral', fontSize: g.badgeFont }),
      });
      this.live.attrs(fBadge, { opacity: '1' });
      return;
    }

    if (anim.kind === 'intro-pulse') {
      const hSeats = hOuterSeats(g.hx, g.cy, g.hR);
      const fSeats = fOuterSeats(g.fx, g.cy, g.fOuterR);
      const wave = Math.sin(raw * Math.PI);
      const rPulse = g.dotR + 6 + wave * 12;
      const op = (0.85 * (1 - raw * 0.5)).toFixed(2);
      const ringH = this.live.shape('pulse-h', 'circle', {});
      this.live.attrs(ringH, {
        cx: f1(hSeats[0].x), cy: f1(hSeats[0].y), r: f1(rPulse),
        fill: 'none', stroke: 'var(--sim-annot)', 'stroke-width': '3', opacity: op,
      });
      const ringF = this.live.shape('pulse-f', 'circle', {});
      this.live.attrs(ringF, {
        cx: f1(fSeats[0].x), cy: f1(fSeats[0].y), r: f1(rPulse),
        fill: 'none', stroke: 'var(--sim-annot)', 'stroke-width': '3', opacity: op,
      });
      return;
    }

    if (anim.kind === 'intro-ready') {
      const startX = g.spareReady.x - 36;
      const startY = g.spareReady.y - 26;
      const x = startX + (g.spareReady.x - startX) * p;
      const y = startY + (g.spareReady.y - startY) * p;
      liveElectron(this.live, 'ready-dot', x, y, { kind: 'bond', r: g.dotR });
      return;
    }

    if (anim.kind === 'intro-fill') {
      const fSeats = fOuterSeats(g.fx, g.cy, g.fOuterR);
      const dst = fSeats[0];
      const src = g.spareReady;
      const ctrlX = (src.x + dst.x) / 2 - 14;
      const ctrlY = Math.min(src.y, dst.y) - 24;
      const inv = 1 - p;
      const x = inv * inv * src.x + 2 * inv * p * ctrlX + p * p * dst.x;
      const y = inv * inv * src.y + 2 * inv * p * ctrlY + p * p * dst.y;
      liveElectron(this.live, 'fill-dot', x, y, { kind: 'bond', r: g.dotR + 0.5 });
      const val = p >= 0.78 ? 8 : 7;
      const fBadge = this.live.shape('badge-f-fill', 'g', {
        html: countBadgeSvg(g.fBadge.x, g.fBadge.y, String(val), {
          prefix: 'F: ', status: val === 8 ? 'ok' : 'neutral', fontSize: g.badgeFont,
        }),
      });
      this.live.attrs(fBadge, { opacity: '1' });
    }
  }

  _updateBar() {
    if (!this._bar) return;
    if (this._isSetup() || this.stepIndex < 2) {
      this._bar.innerHTML = '';
      this._bar.style.display = 'none';
      return;
    }
    this._bar.style.display = 'flex';
    this._bar.innerHTML =
      `<button type="button" class="vs-act vs-act--primary" data-region="fill-seat">Fill seat</button>`
      + `<button type="button" class="vs-act vs-act--quiet" data-region="reset-seat">Reset</button>`;
  }

  testState() {
    const setup = this._isSetup();
    return {
      setup,
      step: this.stepIndex,
      hCount: 1,
      fCount: !setup && this.stepIndex === 2 && this._filled ? 8 : 7,
      filled: this._filled,
      hasControls: !setup && this.stepIndex === 2,
      animating: !!this._anim,
    };
  }

  css() {
    return BOND_CSS + QUILL_HOST_CSS + (this._narrCss || '') + `
.vs-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: var(--sim-space-2, 8px);
  padding: var(--sim-space-2, 8px) var(--sim-space-2, 8px) var(--sim-space-1, 4px);
}
.vs-act {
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
.vs-act--primary {
  background: var(--sim-accent);
  color: var(--sim-ink-on-accent, var(--sim-bg-surface));
  box-shadow: 0 4px 0 color-mix(in oklab, var(--sim-accent) 55%, black);
}
.vs-act--quiet {
  background: var(--sim-bg-surface);
  color: var(--sim-label);
  box-shadow: 0 4px 0 var(--sim-stroke);
}
.vs-act:focus-visible {
  outline: 3px solid var(--sim-accent);
  outline-offset: 2px;
}
`;
  }
}
