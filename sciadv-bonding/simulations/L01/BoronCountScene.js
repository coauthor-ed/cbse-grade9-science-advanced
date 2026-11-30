/**
 * BoronCountScene - Quill-look SVG scene for BF3 electron sharing.
 *
 * Mounts in two modes:
 *  - build (L01 blk-l01-s08, 3 beats; also supports 4-beat fallback):
 *      b0: B (3 outer dots, count 3) + 3 F (7 outer dots each, count 7), 3 open gaps.
 *      b1: animates 1st B-F bond (B: 3->4, F1: 7->8).
 *      b2: animates remaining 2 B-F bonds smoothly (B: 4->6, all 3 F=8 with 18 lone dots)
 *          and highlights B's 2 dashed empty seats.
 *      Inline replayable Share pair + Replay buttons (>=44px).
 *  - predict-setup (L02 blk-l02-s01, config.mode === 'predict-setup' | hostRole === 'setup' |
 *      beat === Number.MAX_SAFE_INTEGER | beat count 0):
 *      Cold-start finished BF3 at rest — B (data-narr="bf3-b", badge 6 + 2 dashed empty seats),
 *      3 F (data-narr="bf3-f", all 18 lone dots, 8 badges), 3 cyan bonding pairs.
 *      ZERO action buttons, ZERO answer hint. Subtle focus pulse on bf3-b only.
 */
import { SvgScene, fill } from 'simulations/base/kit/SimSvg.js';
import { clamp01 } from 'simulations/base/kit/SimLook.js';
import {
  BOND_CSS, depthFieldSvg, atomDiscSvg, electronDotSvg,
  bondingPairSvg, lonePairSvg, emptySeatSvg, countBadgeSvg, liveElectron,
} from '../shared/BondingAtoms.js';
import { QUILL_HOST_CSS, focusGroup, wireNarrationFocus } from '../shared/QuillHost.js';

const MAP3 = [{ idx: 0, dwellMs: null }, { idx: 1, dwellMs: null }, { idx: 2, dwellMs: null }];
const MAP4 = [
  { idx: 0, dwellMs: null }, { idx: 1, dwellMs: null },
  { idx: 2, dwellMs: null }, { idx: 3, dwellMs: null },
];
const MAP0 = [{ idx: 4, dwellMs: null }];

const f1 = (v) => (Number.isFinite(v) ? v : 0).toFixed(1);
const easeOut = (t) => 1 - Math.pow(1 - clamp01(t), 3);

function mountBar(parent) {
  const el = document.createElement('div');
  el.className = 'bc-bar';
  parent.appendChild(el);
  return el;
}

export class BoronCountScene extends SvgScene {
  static CONTINUOUS = false;
  static BEAT_STEP_MAP = MAP3;
  static BEAT_MAPS = { 3: MAP3, 4: MAP4, 0: MAP0 };
  static CONTROLS = [];
  static WIDTH = 640;
  static HEIGHT = 446;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 502;
  static ARIA_LABEL = 'Boron trifluoride dot model. Boron brings three outer electrons and each of three fluorines brings seven. Sharing three pairs brings every fluorine to eight electrons with three lone pairs, while boron stops at six with two empty valence seats.';

  _isSetupConfig() {
    const cfg = this.config || {};
    return cfg.mode === 'predict-setup' || cfg.hostRole === 'setup' || cfg.role === 'setup';
  }

  _isSetup() {
    return this._isSetupConfig() || this.stepIndex === 4;
  }

  async setup() {
    this._pairs = this._isSetupConfig() ? 3 : 0;
    this._anim = null;
    this._animGen = 0;
    this._refuseNote = false;
    this._beatCount = 3;
    this._narrCss = wireNarrationFocus(this, ['bf3-b', 'bf3-f']);
    await super.setup();
    this._bar = mountBar(this.root);
    this._onClick = (e) => {
      const btn = e.target instanceof Element ? e.target.closest('[data-region]') : null;
      if (!btn || btn.disabled) return;
      const reg = btn.dataset.region;
      if (reg === 'share') this._shareNext();
      else if (reg === 'replay') this._replayBeat();
    };
    this.root?.addEventListener('click', this._onClick);
    if (this._isSetupConfig()) {
      this.stepIndex = 4;
      this._pairs = 3;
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
      this._pairs = 3;
      this._anim = null;
      this._refuseNote = false;
      this.repaint();
      this.requestUiUpdate?.();
      return;
    }
    super.onBeatChange(beat, count);
  }

  enter(idx) {
    this._animGen += 1;
    this._anim = null;
    this._refuseNote = false;
    if (this._isSetupConfig() || idx === 4) {
      this._pairs = 3;
      return;
    }
    if (idx === 0) {
      this._pairs = 0;
      return;
    }
    if (idx === 1) {
      this._pairs = 1;
      this._startAnim(0, 1, [0], 0.68);
      return;
    }
    if (idx === 2) {
      this._pairs = 3;
      this._startAnim(1, 3, [1, 2], 1.04);
      return;
    }
    // idx === 3 (4-beat fallback): settled 3 bonds with emphasized empty seats
    this._pairs = 3;
  }

  _startAnim(fromPairs, toPairs, bondIndices, durSec) {
    const gen = ++this._animGen;
    this._anim = { fromPairs, toPairs, bondIndices, dur: durSec };
    this.play(durSec);
    this.after(durSec + 0.05, () => {
      if (this._animGen !== gen) return;
      this._anim = null;
      this.repaint();
    });
  }

  stageHeight(st) {
    const setup = this._isSetup();
    if (st.portrait) return setup ? 356 : 366;
    return setup ? 362 : 352;
  }

  geo(st) {
    const P = st.portrait;
    const W = st.W;
    const H = st.H;
    const cx = W / 2;
    const bR = P ? 23 : 28;
    const fR = P ? 20 : 25;
    const dotR = P ? 5.0 : 6.0;
    const spread = P ? 10.5 : 13;
    const loneDist = P ? 31 : 38;
    const bDotDist = P ? 33 : 40;
    const dx = P ? Math.min(110, Math.max(90, W * 0.30)) : 176;
    const by = P ? 156 : 160;
    const dy = P ? 116 : 118;
    const fyBtm = by + dy;
    const badgeFont = P ? 18 : 20;
    const bBadge = { x: cx, y: P ? 62 : 58 };
    const seatsPos = { x: cx, y: by - (P ? 40 : 46) };

    const atomsF = [
      {
        id: 'left', x: cx - dx, y: by,
        faceAng: 0, bAng: Math.PI,
        lones: [Math.PI, -Math.PI / 2, Math.PI / 2],
        badge: { x: cx - dx, y: P ? 62 : 58 },
      },
      {
        id: 'right', x: cx + dx, y: by,
        faceAng: Math.PI, bAng: 0,
        lones: [0, -Math.PI / 2, Math.PI / 2],
        badge: { x: cx + dx, y: P ? 62 : 58 },
      },
      {
        id: 'bottom', x: cx, y: fyBtm,
        faceAng: -Math.PI / 2, bAng: Math.PI / 2,
        lones: [Math.PI, 0, Math.PI / 2],
        badge: { x: cx + (P ? 80 : 100), y: fyBtm },
      },
    ];

    const gaps = atomsF.map((fa) => ({
      x: (cx + fa.x) / 2,
      y: (by + fa.y) / 2,
      bFrom: { x: cx + Math.cos(fa.bAng) * bDotDist, y: by + Math.sin(fa.bAng) * bDotDist },
      fFrom: { x: fa.x + Math.cos(fa.faceAng) * loneDist, y: fa.y + Math.sin(fa.faceAng) * loneDist },
    }));

    return {
      P, W, H, cx, by, bR, fR, dotR, spread, loneDist, bDotDist,
      badgeFont, bBadge, seatsPos, atomsF, gaps,
    };
  }

  _bondWindow(idxInAnim, totalInAnim, dur) {
    if (totalInAnim <= 1) return { start: 0, span: dur };
    const span = dur * 0.56;
    const stepDelay = (dur - span) / (totalInAnim - 1);
    return { start: idxInAnim * stepDelay, span };
  }

  paint(st) {
    const g = this.geo(st);
    const setup = this._isSetup();
    const anim = this._anim;
    const flyingSet = new Set(anim ? anim.bondIndices : []);
    const settledPairs = anim ? anim.fromPairs : this._pairs;
    const showEmptyHighlight = setup || this.stepIndex >= 2 || settledPairs === 3;

    const parts = [];
    parts.push(depthFieldSvg(g.W, g.H, { pad: 6, rx: 18 }));

    // Empty bond slots for unbonded gaps
    for (let i = 0; i < 3; i++) {
      const isBonded = i < settledPairs && !flyingSet.has(i);
      const gp = g.gaps[i];
      if (!isBonded) {
        const horiz = i < 2;
        const sw = horiz ? (g.P ? 22 : 26) : (g.P ? 32 : 38);
        const sh = horiz ? (g.P ? 32 : 38) : (g.P ? 22 : 26);
        parts.push(
          `<rect x="${f1(gp.x - sw / 2)}" y="${f1(gp.y - sh / 2)}" width="${f1(sw)}" height="${f1(sh)}" rx="${f1(Math.min(sw, sh) / 2)}" `
          + `${fill('color-mix(in oklab, var(--sim-bg-surface) 55%, transparent)', 'stroke:var(--sim-stroke);stroke-width:1.8;stroke-dasharray:4 4;opacity:0.65')}/>`
        );
      } else {
        const fa = g.atomsF[i];
        parts.push(bondingPairSvg(g.cx, g.by, fa.x, fa.y, {
          mode: 'dots', dotR: g.dotR, spread: g.spread,
        }));
      }
    }

    // Fluorine group (data-narr="bf3-f"): 3 F discs + all 18 gold lone dots + badges
    const fParts = [];
    for (let i = 0; i < 3; i++) {
      const fa = g.atomsF[i];
      const bonded = i < settledPairs && !flyingSet.has(i);
      const inFlight = flyingSet.has(i);
      // 3 permanent lone pairs (6 gold dots per F = 18 total)
      for (const ang of fa.lones) {
        fParts.push(lonePairSvg(fa.x, fa.y, ang, g.loneDist, { r: g.dotR * 0.94, spread: g.spread }));
      }
      // 7th unbonded outer dot facing B before sharing
      if (!bonded && !inFlight) {
        const fx = fa.x + Math.cos(fa.faceAng) * g.loneDist;
        const fy = fa.y + Math.sin(fa.faceAng) * g.loneDist;
        fParts.push(electronDotSvg(fx, fy, { kind: 'lone', r: g.dotR }));
      }
      fParts.push(atomDiscSvg(fa.x, fa.y, 'F', { r: g.fR }));
      if (!inFlight) {
        const val = bonded ? 8 : 7;
        fParts.push(countBadgeSvg(fa.badge.x, fa.badge.y, val, {
          status: val === 8 ? 'ok' : 'neutral',
          fontSize: g.badgeFont,
        }));
      }
    }
    parts.push(focusGroup('bf3-f', fParts.join('')));

    // Boron group (data-narr="bf3-b"): B disc + remaining own dots + 2 dashed empty seats + badge
    const bParts = [];
    if (setup || this.stepIndex === 3) {
      // Subtle focus pulse on bf3-b (no answer text)
      bParts.push(
        `<circle class="ba-pulse" cx="${f1(g.cx)}" cy="${f1(g.by)}" r="${f1(g.bR + 9)}" `
        + `${fill('color-mix(in oklab, var(--sim-warning) 14%, transparent)', 'stroke:var(--sim-warning);stroke-width:2.6;stroke-dasharray:6 5')}/>`
      );
    }
    // Unbonded own dots on B
    for (let i = 0; i < 3; i++) {
      if (i >= settledPairs && !flyingSet.has(i)) {
        const gp = g.gaps[i];
        bParts.push(electronDotSvg(gp.bFrom.x, gp.bFrom.y, { kind: 'lone', r: g.dotR }));
      }
    }
    // 2 dashed empty seats above B once boron stops at 6 (or in predict-setup)
    if (showEmptyHighlight) {
      const seatBoxW = g.P ? 44 : 52;
      const seatBoxH = g.P ? 24 : 28;
      const emph = setup || this.stepIndex >= 2;
      if (emph) {
        bParts.push(
          `<rect x="${f1(g.seatsPos.x - seatBoxW / 2)}" y="${f1(g.seatsPos.y - seatBoxH / 2)}" `
          + `width="${f1(seatBoxW)}" height="${f1(seatBoxH)}" rx="${f1(seatBoxH / 2)}" `
          + `${fill('color-mix(in oklab, var(--sim-annot) 14%, transparent)', 'stroke:var(--sim-annot);stroke-width:1.8;stroke-dasharray:4 3')}/>`
        );
      }
      bParts.push(emptySeatSvg(g.seatsPos.x, g.seatsPos.y, {
        count: 2, r: g.dotR * 1.05, spread: g.P ? 17 : 20, color: 'var(--sim-annot)',
      }));
    }
    bParts.push(atomDiscSvg(g.cx, g.by, 'B', { r: g.bR }));
    if (!anim) {
      const bVal = 3 + settledPairs;
      bParts.push(countBadgeSvg(g.bBadge.x, g.bBadge.y, bVal, {
        status: bVal === 6 ? 'short' : 'neutral',
        fontSize: g.badgeFont,
      }));
    }
    parts.push(focusGroup('bf3-b', bParts.join('')));

    // Update bottom inline control bar (ZERO controls in predict-setup mode!)
    if (this._bar) {
      if (setup) {
        this._bar.innerHTML = '';
        this._bar.style.display = 'none';
      } else {
        this._bar.style.display = 'flex';
        const shareLabel = this._pairs >= 3 ? 'Share pair' : 'Share pair';
        const noteHtml = this._refuseNote
          ? `<span class="bc-note" role="status">No B electron left</span>`
          : '';
        this._bar.innerHTML =
          `<button type="button" class="bc-act bc-act--primary" data-region="share">${shareLabel}</button>`
          + `<button type="button" class="bc-act bc-act--quiet" data-region="replay">Replay</button>`
          + noteHtml;
      }
    }

    return { svg: parts.join(''), over: '', head: '' };
  }

  animate(st, t) {
    const anim = this._anim;
    if (!anim) return;
    const g = this.geo(st);
    const total = anim.bondIndices.length;
    let completed = 0;

    anim.bondIndices.forEach((bondIdx, k) => {
      const win = this._bondWindow(k, total, anim.dur);
      const raw = (t - win.start) / Math.max(0.01, win.span);
      const prog = easeOut(raw);
      const fa = g.atomsF[bondIdx];
      const gp = g.gaps[bondIdx];

      if (raw >= 1) {
        completed += 1;
        const doneEl = this.live.shape(`bond-done-${bondIdx}`, 'g', {
          html: bondingPairSvg(g.cx, g.by, fa.x, fa.y, {
            mode: 'dots', dotR: g.dotR, spread: g.spread, highlight: true,
          }),
        });
        this.live.attrs(doneEl, { opacity: '1' });
        const fBadge = this.live.shape(`f-badge-${bondIdx}`, 'g', {
          html: countBadgeSvg(fa.badge.x, fa.badge.y, 8, { status: 'ok', fontSize: g.badgeFont }),
        });
        this.live.attrs(fBadge, { opacity: '1' });
        return;
      }

      if (raw <= 0) {
        // Not started yet: keep unbonded dots and 7 badge visible
        liveElectron(this.live, `fly-b-${bondIdx}`, gp.bFrom.x, gp.bFrom.y, { kind: 'lone', r: g.dotR });
        liveElectron(this.live, `fly-f-${bondIdx}`, gp.fFrom.x, gp.fFrom.y, { kind: 'lone', r: g.dotR });
        const fBadge = this.live.shape(`f-badge-${bondIdx}`, 'g', {
          html: countBadgeSvg(fa.badge.x, fa.badge.y, 7, { status: 'neutral', fontSize: g.badgeFont }),
        });
        this.live.attrs(fBadge, { opacity: '1' });
        return;
      }

      // Compute target pair positions inside the gap perpendicular to B-F axis
      const dx = fa.x - g.cx;
      const dy = fa.y - g.by;
      const len = Math.max(1, Math.hypot(dx, dy));
      const px = -dy / len;
      const py = dx / len;
      const half = g.spread / 2;
      const dstB = { x: gp.x + px * half, y: gp.y + py * half };
      const dstF = { x: gp.x - px * half, y: gp.y - py * half };
      const arc = Math.sin(prog * Math.PI) * 14;

      const bx = gp.bFrom.x + (dstB.x - gp.bFrom.x) * prog + px * arc * 0.5;
      const by = gp.bFrom.y + (dstB.y - gp.bFrom.y) * prog + py * arc * 0.5;
      const fx = gp.fFrom.x + (dstF.x - gp.fFrom.x) * prog - px * arc * 0.5;
      const fy = gp.fFrom.y + (dstF.y - gp.fFrom.y) * prog - py * arc * 0.5;

      const kindNow = prog > 0.45 ? 'bond' : 'lone';
      liveElectron(this.live, `fly-b-${bondIdx}`, bx, by, { kind: kindNow, r: g.dotR });
      liveElectron(this.live, `fly-f-${bondIdx}`, fx, fy, { kind: kindNow, r: g.dotR });

      const fVal = prog >= 0.72 ? 8 : 7;
      const fBadge = this.live.shape(`f-badge-${bondIdx}`, 'g', {
        html: countBadgeSvg(fa.badge.x, fa.badge.y, fVal, {
          status: fVal === 8 ? 'ok' : 'neutral',
          fontSize: g.badgeFont,
        }),
      });
      this.live.attrs(fBadge, { opacity: '1' });
      if (prog >= 0.72) completed += 1;
    });

    const bVal = Math.min(6, 3 + anim.fromPairs + completed);
    const bBadge = this.live.shape('b-badge-live', 'g', {
      html: countBadgeSvg(g.bBadge.x, g.bBadge.y, bVal, {
        status: bVal === 6 ? 'short' : 'neutral',
        fontSize: g.badgeFont,
      }),
    });
    this.live.attrs(bBadge, { opacity: '1' });
  }

  _shareNext() {
    if (this._isSetup()) return;
    if (this._anim) {
      this._anim = null;
      this.clockReset();
    }
    if (this._pairs >= 3) {
      this._refuseNote = true;
      this.repaint();
      this.after(1.2, () => {
        this._refuseNote = false;
        this.repaint();
      });
      return;
    }
    const nextIdx = this._pairs;
    this._pairs = nextIdx + 1;
    this._refuseNote = false;
    this._startAnim(nextIdx, this._pairs, [nextIdx], 0.65);
    this.repaint();
  }

  _replayBeat() {
    if (this._isSetup()) return;
    this._refuseNote = false;
    this.clockReset();
    if (this.stepIndex === 0) {
      this._pairs = 0;
      this._anim = null;
      this.repaint();
    } else if (this.stepIndex === 1) {
      this._pairs = 1;
      this._startAnim(0, 1, [0], 0.68);
      this.repaint();
    } else {
      this._pairs = 3;
      this._startAnim(0, 3, [0, 1, 2], 1.25);
      this.repaint();
    }
  }

  testState() {
    const p = this._pairs;
    return {
      mode: this._isSetup() ? 'predict-setup' : 'build',
      step: this.stepIndex,
      pairs: p,
      b: 3 + p,
      f: [0, 1, 2].map((i) => (i < p ? 8 : 7)),
      fLoneDots: 18,
      sharedDots: p * 2,
      emptySeats: p === 3 ? 2 : 0,
      hasControls: !this._isSetup(),
      animating: !!this._anim,
    };
  }

  css() {
    return BOND_CSS + QUILL_HOST_CSS + (this._narrCss || '') + `
.bc-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: var(--sim-space-2, 8px);
  padding: var(--sim-space-2, 8px) var(--sim-space-2, 8px) var(--sim-space-1, 4px);
}
.bc-act {
  min-height: 44px;
  min-width: 96px;
  padding: 0 18px;
  border-radius: 999px;
  border: 2.5px solid var(--sim-stroke);
  font: 800 16px/1 var(--sim-font);
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
.bc-act--primary {
  background: var(--sim-accent);
  color: var(--sim-ink-on-accent, var(--sim-bg-surface));
  box-shadow: 0 4px 0 color-mix(in oklab, var(--sim-accent) 55%, black);
}
.bc-act--quiet {
  background: var(--sim-bg-surface);
  color: var(--sim-label);
  box-shadow: 0 4px 0 var(--sim-stroke);
}
.bc-act:focus-visible {
  outline: 3px solid var(--sim-accent);
  outline-offset: 2px;
}
.bc-note {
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
