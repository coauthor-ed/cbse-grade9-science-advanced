// HookeToNowScene - L05 s06 closing synthesis timeline (blk-l05-s06).
// Compact right-pane DomSimulation (WIDTH <= 430, HEIGHT <= 360, PORTRAIT_HEIGHT <= 520, FIT = true).
// Six historical stops (p.57 + chapter arc, using true textbook centuries/decades):
//   1665 Hooke -> 1670s Leeuwenhoek -> 1873 Abbe -> 1930s Ruska -> 1953 Zernike -> 2000s–now Super-res.
// Smooth 0.6-0.7 s beat-land timeline sweep across Beat 0 (1665->1670s->1873),
// Beat 1 (1930s->1953->2000s–now), and Beat 2 (all 6 stops glow for interactive review).
// Uses SVG scrub rail (zero CSS position: absolute), OpticsKit & SpecimenKit visuals,
// and exact Focus cues (timeline-axis, stop-card, tradeoff-strip).
// Tokens only: zero hardcoded colour literals.

import { DomSimulation } from 'simulations/base/DomSimulation.js';
import { SIM_LOOK_DOM_CSS, applyToneInks } from 'simulations/base/kit/SimLookDom.js';
import { esc } from 'simulations/base/SimUi.js';
import { microscopeSvg, electronColumnSvg } from '../shared/OpticsKit.js';
import { corkHoneycombSvg, cheekCellSvg, parameciumSvg } from '../shared/SpecimenKit.js';

let INST_UID = 0;

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }], // Beat 0: sweep 1665 -> 1670s -> 1873
  [{ idx: 1, dwellMs: null }], // Beat 1: sweep 1930s -> 1953 -> 2000s–now
  [{ idx: 2, dwellMs: null }], // Beat 2: overview glow across all 6 stops
];

const STOPS = [
  {
    id: 's1665',
    when: '1665',
    who: 'Hooke',
    tone: 1,
    x: 24,
    title: "Hooke's compound tube",
    specimen: 'Cork boxes (~25–40\u00A0µm)',
    limit: 'Past eye’s 0.1\u00A0mm',
    beam: 'Light · 2 lenses',
    tradeoff: 'Oak bark dead (not tool cost)',
    fig: 'hooke',
    spec: 'cork',
  },
  {
    id: 's1670s',
    when: '1670s',
    who: 'Leeuwenhoek',
    tone: 2,
    x: 90,
    title: "Leeuwenhoek's glass bead",
    specimen: 'Living pond microbes',
    limit: '~300× single bead',
    beam: 'Light · 1 glass bead',
    tradeoff: 'Tiny field · tricky hand focus',
    fig: 'leeuwenhoek',
    spec: 'microbes',
  },
  {
    id: 's1873',
    when: '1873',
    who: 'Abbe',
    tone: 3,
    x: 156,
    title: "Abbe's light barrier",
    specimen: 'Two cells just split',
    limit: '0.2\u00A0µm light limit',
    beam: 'Visible light (~550\u00A0nm)',
    tradeoff: 'Light waves cap at 0.2\u00A0µm',
    fig: 'abbe',
    spec: 'cells',
  },
  {
    id: 's1930s',
    when: '1930s',
    who: 'Ruska',
    tone: 5,
    x: 222,
    title: "Ruska's electron beam",
    specimen: 'Ultra-thin cell interior',
    limit: '~0.2\u00A0nm detail',
    beam: 'Electrons in vacuum',
    tradeoff: 'Vacuum · dead slices · ₹50L+',
    fig: 'ruska',
    spec: 'tem',
  },
  {
    id: 's1953',
    when: '1953',
    who: 'Zernike',
    tone: 4,
    x: 288,
    title: "Zernike's phase contrast",
    specimen: 'Clear living cells',
    limit: '0.2\u00A0µm · living cells',
    beam: 'Phase-shifted light',
    tradeoff: 'No stain · still 0.2\u00A0µm wall',
    fig: 'zernike',
    spec: 'phase',
  },
  {
    id: 's2000s',
    when: '2000s–now',
    who: 'Super-res',
    tone: 7,
    x: 356,
    title: 'Super-resolution optics',
    specimen: 'Molecules in living cells',
    limit: '~20\u00A0nm · living cells',
    beam: 'Switched fluor. dyes',
    tradeoff: 'Special dyes · cost · no 0.1\u00A0nm',
    fig: 'superres',
    spec: 'fluor',
  },
];

const SV = (n) => `var(--sim-series-${n})`;
const dk = (col, k) => `color-mix(in oklab, ${col} ${Math.round((1 - k) * 100)}%, var(--sim-bg-deep))`;
const stripNarr = (svg) => svg.replace(/\sdata-narr="[^"]*"/g, '');
const reducedMotion = () => !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const easeOutCubic = (u) => 1 - (1 - u) ** 3;

function instrumentSvg(kind) {
  const brass = `color-mix(in oklab, ${SV(2)} 68%, var(--sim-gold, ${SV(2)}))`;
  const brassDk = dk(brass, 0.36);
  const glass = 'var(--sim-glass)';
  const ink = 'var(--sim-label)';

  if (kind === 'hooke') {
    return `<svg viewBox="0 0 64 56" width="54" height="48" aria-hidden="true">
      <rect x="4" y="47" width="56" height="6" rx="2.5" fill="${brassDk}"/>
      <rect x="7" y="34" width="12" height="13" rx="3" fill="${brass}" stroke="${brassDk}" stroke-width="1.6"/>
      <path d="M13 21 C16 26 16 31 13 33 C10 31 10 26 13 21 Z" fill="var(--sim-gold, ${SV(2)})"/>
      <circle cx="29" cy="30" r="8" fill="${glass}" fill-opacity="0.45" stroke="${SV(1)}" stroke-width="1.8"/>
      <g transform="translate(48 25) rotate(20)">
        <rect x="-6" y="-17" width="12" height="32" rx="4" fill="${brass}" stroke="${brassDk}" stroke-width="1.8"/>
        <rect x="-7.5" y="-19" width="15" height="5" rx="2" fill="${brassDk}"/>
      </g>
    </svg>`;
  }

  if (kind === 'leeuwenhoek') {
    return `<svg viewBox="0 0 64 56" width="54" height="48" aria-hidden="true">
      <rect x="14" y="6" width="24" height="42" rx="5" fill="${brass}" stroke="${brassDk}" stroke-width="2"/>
      <circle cx="26" cy="21" r="6" fill="${brassDk}"/>
      <circle cx="26" cy="21" r="3.4" fill="${glass}" stroke="var(--sim-bg-surface)" stroke-width="1.2"/>
      <line x1="26" y1="31" x2="26" y2="53" stroke="${brassDk}" stroke-width="3" stroke-linecap="round"/>
      <circle cx="50" cy="24" r="10" fill="${SV(1)}" fill-opacity="0.2" stroke="${SV(2)}" stroke-width="1.8"/>
      <ellipse cx="48" cy="22" rx="4" ry="2" transform="rotate(-20 48 22)" fill="${SV(3)}"/>
      <ellipse cx="53" cy="28" rx="3.5" ry="1.8" transform="rotate(20 53 28)" fill="${SV(7)}"/>
    </svg>`;
  }

  if (kind === 'abbe') {
    return stripNarr(microscopeSvg({ width: 42, height: 50, showBeam: true }));
  }

  if (kind === 'ruska') {
    return stripNarr(electronColumnSvg({ mode: 'tem', width: 38, height: 50, showBeam: true }));
  }

  if (kind === 'zernike') {
    return `<svg viewBox="0 0 64 56" width="54" height="48" aria-hidden="true">
      <circle cx="32" cy="28" r="21" fill="var(--sim-bg-cell)" stroke="${SV(4)}" stroke-width="2.4"/>
      <circle cx="32" cy="28" r="13" fill="none" stroke="var(--sim-bg-surface)" stroke-width="4.5"/>
      <circle cx="32" cy="28" r="13" fill="none" stroke="${ink}" stroke-width="2" stroke-dasharray="5 3"/>
      <circle cx="32" cy="28" r="5" fill="${SV(4)}"/>
    </svg>`;
  }

  // superres: switched fluorescent markers glowing in turn
  return `<svg viewBox="0 0 64 56" width="54" height="48" aria-hidden="true">
    <rect x="6" y="6" width="52" height="44" rx="10" fill="var(--sim-bg-deep)" stroke="${SV(7)}" stroke-width="2.2"/>
    <circle cx="20" cy="22" r="7" fill="${SV(7)}" opacity="0.25"/>
    <circle cx="20" cy="22" r="3.6" fill="${SV(7)}"/>
    <circle cx="34" cy="34" r="3.2" fill="${SV(3)}" opacity="0.35"/>
    <circle cx="44" cy="20" r="7" fill="${SV(3)}" opacity="0.25"/>
    <circle cx="44" cy="20" r="3.6" fill="${SV(3)}"/>
    <circle cx="26" cy="38" r="3" fill="${SV(7)}" opacity="0.35"/>
    <circle cx="44" cy="36" r="5.5" fill="${SV(7)}" opacity="0.22"/>
    <circle cx="44" cy="36" r="2.8" fill="${SV(7)}"/>
  </svg>`;
}

function specimenSvg(kind, uid) {
  if (kind === 'cork') {
    return corkHoneycombSvg({ size: 42 }).replace(/ck-c/g, `htn-ck-${uid}`);
  }
  if (kind === 'microbes') {
    return parameciumSvg({ view: 'sketch', size: 42 });
  }
  if (kind === 'cells') {
    return `<svg viewBox="0 0 48 48" width="42" height="42" aria-hidden="true">
      <circle cx="16" cy="24" r="12" fill="${SV(3)}" fill-opacity="0.32" stroke="var(--sim-label)" stroke-width="2"/>
      <circle cx="32" cy="24" r="12" fill="${SV(3)}" fill-opacity="0.32" stroke="var(--sim-label)" stroke-width="2"/>
      <circle cx="14" cy="22" r="2.8" fill="var(--sim-label)"/>
      <circle cx="30" cy="22" r="2.8" fill="var(--sim-label)"/>
    </svg>`;
  }
  if (kind === 'tem') {
    return parameciumSvg({ view: 'tem', size: 42 });
  }
  if (kind === 'phase') {
    return cheekCellSvg({ mode: 'phase', size: 42 });
  }
  return cheekCellSvg({ mode: 'fluor', size: 42 });
}

const CSS = SIM_LOOK_DOM_CSS + `
.htn {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 4px 5px;
  background: var(--sim-bg-deep);
  color: var(--sim-label);
  font-family: var(--sim-font);
  border-radius: var(--sim-radius-lg);
  box-sizing: border-box;
}
.htn * { box-sizing: border-box; }

.htn-card {
  display: flex;
  flex-direction: column;
  gap: 3px;
  padding: 4px 7px;
  background: var(--sim-bg-surface);
  border: 2px solid var(--tone, var(--sim-stroke));
  border-radius: var(--sim-radius-md);
}
.htn-card-top {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}
.htn-year-pill {
  display: inline-flex;
  align-items: center;
  padding: 1px 8px;
  border-radius: var(--sim-radius-pill);
  background: var(--tone, var(--sim-accent));
  color: var(--tl-ink, var(--sim-bg-deep));
  font-size: 14px;
  font-weight: 800;
  line-height: 1.2;
  font-variant-numeric: tabular-nums;
}
.htn-who {
  font-size: 14px;
  font-weight: 800;
  color: var(--sim-label);
  line-height: 1.2;
}
.htn-idx {
  margin-left: auto;
  font-size: 14px;
  font-weight: 700;
  color: var(--sim-label-muted);
  font-variant-numeric: tabular-nums;
}
.htn-card-body {
  display: grid;
  grid-template-columns: 54px minmax(0, 1fr) 44px;
  gap: 7px;
  align-items: center;
}
.htn-fig, .htn-spec {
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--sim-bg-cell);
  border: 1.5px solid var(--sim-stroke);
  border-radius: var(--sim-radius-sm);
  padding: 2px;
}
.htn-fig { width: 54px; height: 50px; }
.htn-spec { width: 44px; height: 44px; }
.htn-fig svg, .htn-spec svg { display: block; max-width: 100%; max-height: 100%; }
.htn-info {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}
.htn-title {
  margin: 0;
  font-size: 15px;
  font-weight: 800;
  line-height: 1.18;
  color: var(--sim-label);
}
.htn-spec-txt {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
  line-height: 1.18;
  color: var(--sim-label-muted);
}
.htn-limit {
  align-self: flex-start;
  padding: 1px 7px;
  border-radius: var(--sim-radius-pill);
  border: 1.5px solid var(--tone, var(--sim-stroke));
  background: color-mix(in oklab, var(--tone, var(--sim-accent)) 14%, var(--sim-bg-surface));
  font-size: 14px;
  font-weight: 800;
  line-height: 1.18;
  color: var(--sim-label);
}

.htn-strip {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 4px 7px;
  background: var(--sim-bg-surface);
  border: var(--sim-border);
  border-radius: var(--sim-radius-md);
}
.htn-strip-row {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}
.htn-kicker {
  flex: 0 0 auto;
  font-size: 14px;
  font-weight: 800;
  color: var(--sim-label-muted);
}
.htn-beam-pill {
  padding: 1px 8px;
  border-radius: var(--sim-radius-pill);
  background: var(--tone, var(--sim-accent));
  color: var(--tl-ink, var(--sim-bg-deep));
  font-size: 14px;
  font-weight: 800;
  line-height: 1.2;
}
.htn-trade-txt {
  font-size: 14px;
  font-weight: 700;
  color: var(--sim-label);
  line-height: 1.2;
}

.htn-axis-box {
  display: flex;
  flex-direction: column;
  gap: 3px;
  padding: 4px 6px;
  background: var(--sim-bg-surface);
  border: var(--sim-border);
  border-radius: var(--sim-radius-md);
}
.htn-rail-svg {
  display: block;
  width: 100%;
  height: 24px;
  cursor: pointer;
  touch-action: none;
}
.htn-rail-svg:focus-visible,
.htn-stop:focus-visible {
  outline: 3px solid var(--sim-accent);
  outline-offset: 2px;
}
.htn-stops {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 3px;
}
.htn-stop {
  min-height: 44px;
  padding: 3px 4px;
  border-radius: var(--sim-radius-sm);
  border: 1.5px solid var(--sim-stroke);
  background: var(--sim-bg-cell);
  color: var(--sim-label);
  font: 800 14px/1.1 var(--sim-font);
  font-variant-numeric: tabular-nums;
  cursor: pointer;
  text-align: center;
}
.htn-stop--reached {
  border-color: var(--tone, var(--sim-stroke));
  background: color-mix(in oklab, var(--tone, var(--sim-accent)) 10%, var(--sim-bg-surface));
}
.htn-stop--glow {
  border-color: var(--tone, var(--sim-accent));
  background: color-mix(in oklab, var(--tone, var(--sim-accent)) 18%, var(--sim-bg-surface));
}
.htn-stop[aria-pressed="true"] {
  border-color: var(--sim-accent);
  background: color-mix(in oklab, var(--sim-accent) 22%, var(--sim-bg-surface));
  box-shadow: inset 0 0 0 1px var(--sim-accent);
}

.sim-dom-root--portrait .htn {
  padding: 2px 3px;
  gap: 2px;
}
.sim-dom-root--portrait .htn-card {
  padding: 3px 5px;
  gap: 2px;
}
.sim-dom-root--portrait .htn-strip {
  padding: 2px 5px;
  gap: 1px;
}
.sim-dom-root--portrait .htn-axis-box {
  padding: 2px 4px;
  gap: 2px;
}
.sim-dom-root--portrait .htn-rail-svg {
  height: 20px;
}
.sim-dom-root--portrait .htn-card-body {
  grid-template-columns: 42px minmax(0, 1fr) 38px;
  gap: 4px;
}
.sim-dom-root--portrait .htn-fig { width: 42px; height: 42px; }
.sim-dom-root--portrait .htn-spec { width: 38px; height: 38px; }
.sim-dom-root--portrait .htn-info { gap: 1px; }
.sim-dom-root--portrait .htn-title,
.sim-dom-root--portrait .htn-spec-txt,
.sim-dom-root--portrait .htn-limit,
.sim-dom-root--portrait .htn-trade-txt {
  line-height: 1.12;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
`;

export class HookeToNowScene extends DomSimulation {
  static WIDTH = 420;
  static HEIGHT = 324;
  static PORTRAIT_WIDTH = 340;
  static PORTRAIT_HEIGHT = 278;
  static FIT = true;
  static CONTINUOUS = false;
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static CONTROLS = [];
  static ARIA_LABEL = 'Microscopy timeline from 1665 to now across six stops: 1665 Hooke, 1670s Leeuwenhoek, 1873 Abbe, 1930s Ruska, 1953 Zernike, and 2000s–now super-resolution.';

  async setup() {
    this._uid = ++INST_UID;
    this._activeIdx = 2; // Beat 0 lands on 1873 after sweeping 1665 -> 1670s -> 1873
    this._reachedIdx = 2;
    this._handleX = STOPS[2].x;
    this._overview = false;
    this._beatIdx = 0;
    this._animFrame = 0;
    this._dragging = false;
    await super.setup();

    this.render({
      css: CSS,
      html: this._shellHtml(),
    });
    applyToneInks(this.root);

    this.root.addEventListener('click', (ev) => {
      const btn = ev.target?.closest?.('[data-act="stop"]');
      if (!btn) return;
      const idx = Number(btn.dataset.idx);
      if (Number.isInteger(idx)) this._moveTo(idx, 380, true);
    });

    const rail = this.root.querySelector('[data-htn="rail"]');
    if (rail) {
      rail.addEventListener('pointerdown', (ev) => this._onRailDown(ev));
      rail.addEventListener('pointermove', (ev) => { if (this._dragging) this._onRailMove(ev); });
      rail.addEventListener('pointerup', () => this._onRailUp());
      rail.addEventListener('pointercancel', () => this._onRailUp());
      rail.addEventListener('keydown', (ev) => {
        if (ev.key === 'ArrowRight' || ev.key === 'ArrowUp') {
          ev.preventDefault();
          this._moveTo(this._activeIdx + 1, 360, true);
        } else if (ev.key === 'ArrowLeft' || ev.key === 'ArrowDown') {
          ev.preventDefault();
          this._moveTo(this._activeIdx - 1, 360, true);
        } else if (ev.key === 'Home') {
          ev.preventDefault();
          this._moveTo(0, 420, true);
        } else if (ev.key === 'End') {
          ev.preventDefault();
          this._moveTo(STOPS.length - 1, 420, true);
        }
      });
    }

    this._syncView();
  }

  refreshTheme() {
    super.refreshTheme?.();
    if (this.root) applyToneInks(this.root);
  }

  onStep(curStep) {
    const b = Math.max(0, Math.min(2, curStep | 0));
    this._beatIdx = b;
    this._cancelAnim();

    if (b === 0) {
      // Beat 0: smooth sweep 1665 -> 1670s -> 1873 (0.62 s)
      this._overview = false;
      if (reducedMotion() || typeof requestAnimationFrame !== 'function') {
        this._activeIdx = 2;
        this._reachedIdx = 2;
        this._handleX = STOPS[2].x;
        this._syncView();
        return;
      }
      this._activeIdx = 0;
      this._reachedIdx = 0;
      this._handleX = STOPS[0].x;
      this._syncView();
      this._animateSweep(STOPS[0].x, STOPS[2].x, 620, 2, false);
      return;
    }

    if (b === 1) {
      // Beat 1: smooth sweep 1930s -> 1953 -> 2000s–now (0.68 s)
      this._overview = false;
      if (reducedMotion() || typeof requestAnimationFrame !== 'function') {
        this._activeIdx = 5;
        this._reachedIdx = 5;
        this._handleX = STOPS[5].x;
        this._syncView();
        return;
      }
      this._activeIdx = 3;
      this._reachedIdx = 3;
      this._handleX = STOPS[3].x;
      this._syncView();
      this._animateSweep(STOPS[3].x, STOPS[5].x, 680, 5, false);
      return;
    }

    // Beat 2: overview sweep across all 6 stops (0.58 s), all 6 glow softly for review
    this._overview = true;
    this._reachedIdx = 5;
    if (reducedMotion() || typeof requestAnimationFrame !== 'function') {
      this._activeIdx = 5;
      this._handleX = STOPS[5].x;
      this._syncView();
      return;
    }
    this._activeIdx = 0;
    this._handleX = STOPS[0].x;
    this._syncView();
    this._animateSweep(STOPS[0].x, STOPS[5].x, 580, 5, true);
  }

  _moveTo(idx, durMs = 380, keepReached = true) {
    const target = Math.max(0, Math.min(STOPS.length - 1, idx));
    const fromX = this._handleX;
    const toX = STOPS[target].x;
    this._cancelAnim();
    if (reducedMotion() || typeof requestAnimationFrame !== 'function' || Math.abs(toX - fromX) < 1) {
      this._activeIdx = target;
      this._reachedIdx = keepReached ? Math.max(this._reachedIdx, target) : target;
      this._handleX = toX;
      this._syncView();
      return;
    }
    this._animateSweep(fromX, toX, durMs, target, keepReached);
  }

  _animateSweep(fromX, toX, durMs, finalIdx, keepReached) {
    this.animateFor?.(durMs + 80);
    let t0 = null;
    const tick = (ts) => {
      if (!this.root) { this._animFrame = 0; return; }
      if (t0 === null) t0 = ts;
      const u = Math.min(1, (ts - t0) / durMs);
      const x = fromX + (toX - fromX) * easeOutCubic(u);
      this._handleX = x;

      let crossed = keepReached ? this._reachedIdx : 0;
      for (let i = 0; i < STOPS.length; i++) {
        if (x >= STOPS[i].x - 6 && i <= Math.max(finalIdx, this._reachedIdx)) {
          crossed = Math.max(crossed, i);
        }
      }
      const nearest = this._nearestIndex(x);
      const changed = nearest !== this._activeIdx || crossed !== this._reachedIdx;
      this._reachedIdx = crossed;
      this._activeIdx = nearest;

      if (changed) this._syncView();
      else this._syncRail();

      if (u < 1) {
        this._animFrame = requestAnimationFrame(tick);
      } else {
        this._animFrame = 0;
        this._handleX = toX;
        this._activeIdx = finalIdx;
        this._reachedIdx = keepReached ? Math.max(this._reachedIdx, finalIdx) : finalIdx;
        this._syncView();
      }
    };
    this._animFrame = requestAnimationFrame(tick);
  }

  _cancelAnim() {
    if (this._animFrame && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(this._animFrame);
      this._animFrame = 0;
    }
  }

  _nearestIndex(x) {
    let best = 0;
    let bestDist = Infinity;
    for (let i = 0; i < STOPS.length; i++) {
      const d = Math.abs(STOPS[i].x - x);
      if (d < bestDist) { bestDist = d; best = i; }
    }
    return best;
  }

  _onRailDown(ev) {
    const rail = this.root?.querySelector('[data-htn="rail"]');
    if (!rail) return;
    this._cancelAnim();
    this._dragging = true;
    try { rail.setPointerCapture?.(ev.pointerId); } catch (_) { /* noop */ }
    ev.preventDefault();
    this._onRailMove(ev);
  }

  _onRailMove(ev) {
    const rail = this.root?.querySelector('[data-htn="rail"]');
    if (!rail) return;
    const rect = rail.getBoundingClientRect();
    const frac = Math.max(0, Math.min(1, (ev.clientX - rect.left) / Math.max(1, rect.width)));
    const rawX = frac * 380;
    const x = Math.max(STOPS[0].x, Math.min(STOPS[STOPS.length - 1].x, rawX));
    this._handleX = x;
    const nearest = this._nearestIndex(x);
    const prevReached = this._reachedIdx;
    for (let i = 0; i < STOPS.length; i++) {
      if (x >= STOPS[i].x - 6) this._reachedIdx = Math.max(this._reachedIdx, i);
    }
    if (nearest !== this._activeIdx || this._reachedIdx !== prevReached) {
      this._activeIdx = nearest;
      this._syncView();
    } else {
      this._syncRail();
    }
  }

  _onRailUp() {
    if (!this._dragging) return;
    this._dragging = false;
    const nearest = this._nearestIndex(this._handleX);
    this._moveTo(nearest, 240, true);
  }

  _shellHtml() {
    const dots = STOPS.map((st, i) => (
      `<circle data-dot="${i}" cx="${st.x}" cy="14" r="5" fill="var(--sim-bg-surface)" stroke="${SV(st.tone)}" stroke-width="2.5"/>`
    )).join('');

    const stopBtns = STOPS.map((st, i) => (
      `<button type="button" class="htn-stop" data-act="stop" data-idx="${i}" data-stop="${st.id}" style="--tone:${SV(st.tone)}" aria-pressed="false">${esc(st.when)}</button>`
    )).join('');

    return `<div class="htn" data-htn="root">
      <section class="htn-card" data-htn="card" data-narr="stop-card" aria-live="polite"></section>
      <section class="htn-strip" data-htn="strip" data-narr="tradeoff-strip"></section>
      <section class="htn-axis-box" data-narr="timeline-axis">
        <svg class="htn-rail-svg" data-htn="rail" viewBox="0 0 380 28" role="slider" tabindex="0" aria-label="1665 to now microscopy timeline" aria-valuemin="0" aria-valuemax="5" aria-valuenow="2" aria-valuetext="1873: Abbe's light barrier">
          <rect x="20" y="10" width="340" height="8" rx="4" fill="var(--sim-bg-cell)" stroke="var(--sim-stroke)" stroke-width="1.5"/>
          <rect data-htn="fill" x="20" y="10" width="${STOPS[2].x - 20}" height="8" rx="4" fill="var(--sim-accent)"/>
          ${dots}
          <circle data-htn="halo" cx="${STOPS[2].x}" cy="14" r="11" fill="var(--sim-accent)" opacity="0.22"/>
          <circle data-htn="handle" cx="${STOPS[2].x}" cy="14" r="8" fill="var(--sim-accent)" stroke="var(--sim-bg-surface)" stroke-width="2.5"/>
        </svg>
        <div class="htn-stops" role="group" aria-label="Six microscopy milestones">${stopBtns}</div>
      </section>
    </div>`;
  }

  _syncRail() {
    const x = this._handleX;
    const fill = this.root?.querySelector('[data-htn="fill"]');
    const halo = this.root?.querySelector('[data-htn="halo"]');
    const handle = this.root?.querySelector('[data-htn="handle"]');
    if (fill) fill.setAttribute('width', Math.max(0, x - 20).toFixed(1));
    if (halo) halo.setAttribute('cx', x.toFixed(1));
    if (handle) handle.setAttribute('cx', x.toFixed(1));
  }

  _syncView() {
    if (!this.root) return;
    const st = STOPS[this._activeIdx];
    const toneStyle = `--tone:${SV(st.tone)};--tl-ink:var(--sim-ink-on-${st.tone}, var(--sim-bg-deep))`;

    const card = this.root.querySelector('[data-htn="card"]');
    if (card) {
      card.setAttribute('style', toneStyle);
      card.innerHTML = `<div class="htn-card-top">
          <span class="htn-year-pill">${esc(st.when)}</span>
          <span class="htn-who">${esc(st.who)}</span>
          <span class="htn-idx">${this._activeIdx + 1} / ${STOPS.length}</span>
        </div>
        <div class="htn-card-body">
          <span class="htn-fig" aria-hidden="true">${instrumentSvg(st.fig)}</span>
          <div class="htn-info">
            <h3 class="htn-title">${esc(st.title)}</h3>
            <p class="htn-spec-txt">${esc(st.specimen)}</p>
            <span class="htn-limit">${esc(st.limit)}</span>
          </div>
          <span class="htn-spec" aria-hidden="true">${specimenSvg(st.spec, this._uid)}</span>
        </div>`;
    }

    const strip = this.root.querySelector('[data-htn="strip"]');
    if (strip) {
      strip.setAttribute('style', toneStyle);
      strip.innerHTML = `<div class="htn-strip-row">
          <span class="htn-kicker">Sent:</span>
          <span class="htn-beam-pill">${esc(st.beam)}</span>
        </div>
        <div class="htn-strip-row">
          <span class="htn-kicker">Trade-off:</span>
          <span class="htn-trade-txt">${esc(st.tradeoff)}</span>
        </div>`;
    }

    this._syncRail();
    const rail = this.root.querySelector('[data-htn="rail"]');
    if (rail) {
      rail.setAttribute('aria-valuenow', String(this._activeIdx));
      rail.setAttribute('aria-valuetext', `${st.when}: ${st.title}`);
    }

    STOPS.forEach((item, i) => {
      const dot = this.root.querySelector(`[data-dot="${i}"]`);
      const reached = this._overview || i <= this._reachedIdx;
      if (dot) {
        dot.setAttribute('fill', reached ? SV(item.tone) : 'var(--sim-bg-surface)');
        dot.setAttribute('r', i === this._activeIdx ? '6' : '5');
      }
      const btn = this.root.querySelector(`[data-act="stop"][data-idx="${i}"]`);
      if (btn) {
        btn.setAttribute('aria-pressed', i === this._activeIdx ? 'true' : 'false');
        btn.classList.toggle('htn-stop--reached', reached);
        btn.classList.toggle('htn-stop--glow', this._overview);
      }
    });

    applyToneInks(this.root);
  }

  testState() {
    return {
      beat: this._beatIdx,
      active: this._activeIdx,
      reached: this._reachedIdx + 1,
      overview: this._overview,
      when: STOPS[this._activeIdx].when,
      stops: STOPS.map((item) => item.when),
      beams: STOPS.map((item) => item.beam),
      limits: STOPS.map((item) => item.limit),
      tradeoffs: STOPS.map((item) => item.tradeoff),
    };
  }

  destroy() {
    this._cancelAnim();
    super.destroy();
  }
}
