// ThroughOrSurfaceChallengeScene - mini-game@1, sciadv-microscopy L04 (blk-l04-s08).
// GameBoard challenge: match four picture requests to TEM (50-90 nm slice, flat 2D interior)
// or SEM (coated whole mount, 3D exterior). Opens ready on Request 1 (no empty board).
// Uses OpticsKit.electronColumnSvg (showing SEM scanning beam & internal side detector)
// and SpecimenKit.parameciumSvg. Refusal previews show opaque coat (interior on SEM) or
// flat 2D cut (surface on TEM). Fixes inverted open-count bug (4 - answered).
// Tokens only: zero hardcoded colour literals.

import { GameBoard, mountGame, finishGame } from 'simulations/base/kit/GameFrame.js';
import { SIM_FIND_CSS, burst } from 'simulations/base/kit/SimFind.js';
import { esc } from 'simulations/base/SimUi.js';
import { electronColumnSvg } from '../shared/OpticsKit.js';
import { parameciumSvg } from '../shared/SpecimenKit.js';

const REQUESTS = [
  { id: 'r1', n: 1, title: 'Cell organelle membranes', want: 'inside', kind: 'organelle' },
  { id: 'r2', n: 2, title: 'Pollen wall spines', want: 'surface', kind: 'pollen' },
  { id: 'r3', n: 3, title: 'Paramecium cilia', want: 'surface', kind: 'cilia' },
  { id: 'r4', n: 4, title: 'Microchip tracks', want: 'surface', kind: 'chip' },
];
const REQ = Object.fromEntries(REQUESTS.map((item) => [item.id, item]));

const MACHINES = [
  { id: 'tem', name: 'TEM', family: 'inside', prep: '50–90 nm slice' },
  { id: 'sem', name: 'SEM', family: 'surface', prep: 'Coated whole mount' },
];
const MACH = Object.fromEntries(MACHINES.map((item) => [item.id, item]));

const CAPTIONS = {
  section: 'Flat 2D section: organelle membranes sharp',
  blanket: '3D exterior: surface ridges and hairs clear',
  flat: 'Refused: flat 2D slice loses 3D surface',
  shell: 'Refused: opaque metal coat hides interior',
};

const reducedMotion = () => !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const easeOutCubic = (u) => 1 - (1 - u) ** 3;

/** Rule the judge applies: compares request want (inside/surface) to machine family. */
function picFor(want, machineId) {
  if (want === 'inside') return machineId === 'tem' ? 'section' : 'shell';
  return machineId === 'tem' ? 'flat' : 'blanket';
}

/** Small neutral specimen glyph for request cards (never spoils TEM vs SEM). */
function reqGlyphSvg(kind) {
  if (kind === 'cilia') {
    return parameciumSvg({ view: 'sketch', size: 28 });
  }
  if (kind === 'pollen') {
    return `<svg viewBox="0 0 36 36" width="28" height="28" aria-hidden="true">
      <circle cx="18" cy="18" r="9.5" fill="var(--sim-series-2)" fill-opacity="0.35" stroke="var(--sim-series-2)" stroke-width="2"/>
      <path d="M18 4 V9 M18 27 V32 M4 18 H9 M27 18 H32 M8 8 L12 12 M24 24 L28 28 M28 8 L24 12 M12 24 L8 28" stroke="var(--sim-series-2)" stroke-width="2" stroke-linecap="round"/>
    </svg>`;
  }
  if (kind === 'chip') {
    return `<svg viewBox="0 0 36 36" width="28" height="28" aria-hidden="true">
      <rect x="6" y="6" width="24" height="24" rx="4" fill="var(--sim-series-1)" fill-opacity="0.22" stroke="var(--sim-series-1)" stroke-width="2"/>
      <path d="M11 13 H25 M11 18 H19 V24 H25 M11 23 H15" fill="none" stroke="var(--sim-series-1)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>`;
  }
  return `<svg viewBox="0 0 36 36" width="28" height="28" aria-hidden="true">
    <ellipse cx="18" cy="18" rx="13" ry="10" fill="var(--sim-series-5)" fill-opacity="0.22" stroke="var(--sim-series-5)" stroke-width="2"/>
    <path d="M10 15 Q18 11 26 15 M11 20 Q18 24 25 20" fill="none" stroke="var(--sim-series-5)" stroke-width="2" stroke-linecap="round"/>
  </svg>`;
}

/** Rich result preview SVG showing what the chosen beam actually produces for this request. */
function resultPreviewSvg(reqItem, machineId, pic) {
  if (pic === 'section') {
    // Pass: TEM flat 2D ultrathin section of organelle membranes
    return `<svg class="ts-prev-svg" viewBox="0 0 112 72" role="img" aria-label="TEM flat 2D section showing sharp organelle membranes">
      <rect x="4" y="4" width="104" height="64" rx="8" fill="var(--sim-bg-cell)" stroke="var(--sim-good)" stroke-width="2.4"/>
      <ellipse cx="56" cy="36" rx="42" ry="24" fill="var(--sim-bg-surface)" stroke="var(--sim-label)" stroke-width="2.4"/>
      <path d="M22 28 Q38 22 54 28 T88 28" fill="none" stroke="var(--sim-label)" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M24 37 Q40 43 56 37 T86 37" fill="none" stroke="var(--sim-label)" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M28 46 Q44 41 60 46 T82 46" fill="none" stroke="var(--sim-series-3)" stroke-width="2.2" stroke-linecap="round"/>
      <ellipse cx="40" cy="33" rx="9" ry="6" fill="var(--sim-label)" opacity="0.28" stroke="var(--sim-label)" stroke-width="1.6"/>
    </svg>`;
  }
  if (pic === 'blanket') {
    // Pass: SEM 3D exterior tailored to specimen
    if (reqItem.kind === 'cilia') {
      return `<div class="ts-prev-svg ts-prev-svg--ok">${parameciumSvg({ view: 'sem', size: 68 })}</div>`;
    }
    if (reqItem.kind === 'pollen') {
      return `<svg class="ts-prev-svg" viewBox="0 0 112 72" role="img" aria-label="SEM 3D shaded pollen grain showing wall spines">
        <rect x="4" y="4" width="104" height="64" rx="8" fill="var(--sim-bg-deep)" stroke="var(--sim-good)" stroke-width="2.4"/>
        <circle cx="56" cy="36" r="20" fill="var(--sim-series-2)" fill-opacity="0.58" stroke="var(--sim-label)" stroke-width="2.2"/>
        <path d="M56 10 L59 17 L53 17 Z M56 62 L59 55 L53 55 Z M30 36 L37 33 L37 39 Z M82 36 L75 33 L75 39 Z M38 18 L44 22 L40 26 Z M74 54 L68 50 L72 46 Z M74 18 L68 22 L72 26 Z M38 54 L44 50 L40 46 Z" fill="var(--sim-series-2)" stroke="var(--sim-label)" stroke-width="1.2"/>
        <ellipse cx="49" cy="29" rx="7" ry="4" fill="var(--sim-bg-surface)" opacity="0.55"/>
        <circle cx="62" cy="41" r="3" fill="var(--sim-bg-deep)" opacity="0.45"/>
        <circle cx="48" cy="42" r="2.5" fill="var(--sim-bg-deep)" opacity="0.45"/>
      </svg>`;
    }
    return `<svg class="ts-prev-svg" viewBox="0 0 112 72" role="img" aria-label="SEM 3D view of raised microchip circuit tracks">
      <rect x="4" y="4" width="104" height="64" rx="8" fill="var(--sim-bg-deep)" stroke="var(--sim-good)" stroke-width="2.4"/>
      <polygon points="16,54 34,20 96,20 78,54" fill="var(--sim-bg-cell)" stroke="var(--sim-label-muted)" stroke-width="1.6"/>
      <path d="M26 48 L40 24 H52 L42 42 H60 L70 24 H84" fill="none" stroke="var(--sim-series-2)" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M24 46 L38 22 H50 L40 40 H58 L68 22 H82" fill="none" stroke="var(--sim-bg-surface)" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" opacity="0.75"/>
    </svg>`;
  }
  if (pic === 'shell') {
    // Refusal: interior request sent to SEM -> opaque metal coat hides inside
    return `<svg class="ts-prev-svg" viewBox="0 0 112 72" role="img" aria-label="SEM refusal: opaque metal coat hides cell interior">
      <rect x="4" y="4" width="104" height="64" rx="8" fill="var(--sim-bg-deep)" stroke="var(--sim-error)" stroke-width="2.4"/>
      <path d="M16 56 Q56 6 96 56 Z" fill="var(--sim-series-2)" fill-opacity="0.42" stroke="var(--sim-series-2)" stroke-width="4"/>
      <path d="M32 34 Q56 18 80 34" fill="none" stroke="var(--sim-bg-surface)" stroke-width="2.6" stroke-linecap="round" opacity="0.55"/>
      <line x1="48" y1="36" x2="64" y2="52" stroke="var(--sim-error)" stroke-width="3.5" stroke-linecap="round"/>
      <line x1="64" y1="36" x2="48" y2="52" stroke="var(--sim-error)" stroke-width="3.5" stroke-linecap="round"/>
    </svg>`;
  }
  // Refusal: surface request sent to TEM -> flat cut slice loses 3D surface
  return `<svg class="ts-prev-svg" viewBox="0 0 112 72" role="img" aria-label="TEM refusal: flat 2D slice loses 3D surface detail">
    <rect x="4" y="4" width="104" height="64" rx="8" fill="var(--sim-bg-cell)" stroke="var(--sim-error)" stroke-width="2.4"/>
    <rect x="14" y="25" width="84" height="22" rx="4" fill="var(--sim-bg-surface)" stroke="var(--sim-label-muted)" stroke-width="2"/>
    <line x1="18" y1="36" x2="94" y2="36" stroke="var(--sim-label-muted)" stroke-width="2" stroke-dasharray="5 4"/>
    <line x1="48" y1="28" x2="64" y2="44" stroke="var(--sim-error)" stroke-width="3.5" stroke-linecap="round"/>
    <line x1="64" y1="28" x2="48" y2="44" stroke="var(--sim-error)" stroke-width="3.5" stroke-linecap="round"/>
  </svg>`;
}

const CSS = `
.gm.ts {
  background: var(--sim-bg-deep);
  color: var(--sim-label);
  padding: 5px 10px;
  gap: 4px;
  border-radius: var(--sim-radius-lg);
}
.ts-grid {
  flex: 1 1 auto;
  min-height: 0;
  display: grid;
  grid-template-columns: minmax(0, 1.08fr) minmax(0, 1fr);
  gap: 8px;
  align-items: start;
}
.ts-left, .ts-right {
  display: flex;
  flex-direction: column;
  gap: 5px;
  min-width: 0;
}
.ts-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}
.ts-heading {
  margin: 0;
  font-size: 16px;
  font-weight: 800;
  line-height: 1.15;
  color: var(--sim-label);
}
.ts-count {
  padding: 2px 8px;
  border-radius: var(--sim-radius-pill);
  border: 1.5px solid var(--sim-stroke);
  background: var(--sim-bg-surface);
  font-size: 14px;
  font-weight: 800;
  color: var(--sim-label);
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}
.ts-reqs {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 5px;
}
.gm.ts .ts-req {
  min-height: 74px;
  padding: 5px 8px;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: space-between;
  gap: 3px;
  text-align: left;
  font-size: 14px;
  line-height: 1.18;
}
.gm.ts .ts-req[aria-pressed="true"] {
  border-color: var(--sim-accent);
  background: color-mix(in oklab, var(--sim-accent) 18%, var(--sim-bg-surface));
  box-shadow: inset 0 0 0 1.5px var(--sim-accent);
}
.gm.ts .ts-req--ok {
  border-color: var(--sim-good);
  background: color-mix(in oklab, var(--sim-good) 14%, var(--sim-bg-surface));
}
.gm.ts .ts-req--bad {
  border-color: var(--sim-error);
  background: color-mix(in oklab, var(--sim-error) 14%, var(--sim-bg-surface));
}
.ts-req-top {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 4px;
}
.ts-glyph {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  flex: 0 0 auto;
}
.ts-glyph svg {
  display: block;
  width: 28px;
  height: 28px;
}
.ts-badge {
  padding: 2px 7px;
  border-radius: var(--sim-radius-pill);
  border: 1.5px solid var(--sim-stroke);
  background: var(--sim-bg-cell);
  color: var(--sim-label-muted);
  font-size: 14px;
  font-weight: 800;
  line-height: 1.1;
  white-space: nowrap;
}
.ts-badge--set {
  border-color: var(--sim-accent);
  color: var(--sim-label);
}
.ts-badge--ok {
  border-color: var(--sim-good);
  background: color-mix(in oklab, var(--sim-good) 20%, var(--sim-bg-surface));
  color: var(--sim-label);
}
.ts-badge--bad {
  border-color: var(--sim-error);
  background: color-mix(in oklab, var(--sim-error) 18%, var(--sim-bg-surface));
  color: var(--sim-label);
}
.ts-req-title {
  font-size: 14px;
  font-weight: 800;
  color: var(--sim-label);
}
.ts-note {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
  color: var(--sim-label-muted);
  line-height: 1.2;
}
.ts-machines {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 6px;
}
.gm.ts .ts-machine {
  min-height: 68px;
  padding: 4px 7px;
  display: flex;
  align-items: center;
  gap: 6px;
  text-align: left;
  font-size: 14px;
  line-height: 1.16;
}
.gm.ts .ts-machine[aria-pressed="true"] {
  border-color: var(--sim-accent);
  background: color-mix(in oklab, var(--sim-accent) 18%, var(--sim-bg-surface));
  box-shadow: inset 0 0 0 1.5px var(--sim-accent);
}
.ts-col-svg {
  flex: 0 0 auto;
  display: flex;
  align-items: center;
}
.ts-col-svg svg {
  display: block;
  width: 36px;
  height: 54px;
}
.ts-mach-info {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}
.ts-mach-name {
  font-size: 16px;
  font-weight: 800;
  color: var(--sim-label);
}
.ts-mach-prep {
  font-size: 14px;
  font-weight: 600;
  color: var(--sim-label-muted);
}
.ts-preview {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 70px;
  padding: 4px 8px;
  border-radius: var(--sim-radius-md);
  border: var(--sim-border);
  background: var(--sim-bg-surface);
}
.ts-preview--ok {
  border-color: var(--sim-good);
  background: color-mix(in oklab, var(--sim-good) 12%, var(--sim-bg-surface));
}
.ts-preview--bad {
  border-color: var(--sim-error);
  background: color-mix(in oklab, var(--sim-error) 12%, var(--sim-bg-surface));
}
.ts-prev-svg {
  flex: 0 0 84px;
  width: 84px;
  height: 56px;
  display: flex;
  align-items: center;
  justify-content: center;
}
.ts-prev-svg--ok {
  border-radius: 8px;
  border: 2.4px solid var(--sim-good);
  background: var(--sim-bg-deep);
  overflow: hidden;
}
.ts-prev-svg svg {
  display: block;
  width: 100%;
  height: 100%;
}
.ts-prev-body {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
  flex: 1 1 auto;
}
.ts-prev-kicker {
  font-size: 14px;
  font-weight: 800;
  color: var(--sim-label);
  line-height: 1.15;
}
.ts-prev-cap {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
  color: var(--sim-label-muted);
  line-height: 1.2;
}
.ts-preview--ok .ts-prev-cap,
.ts-preview--bad .ts-prev-cap {
  color: var(--sim-label);
}
.ts-actions {
  display: flex;
  align-items: center;
  gap: 6px;
}
.ts-verdict {
  flex: 1 1 0;
  min-height: 44px;
  margin: 0;
  padding: 5px 8px;
  border-radius: var(--sim-radius-sm);
  border: 1.5px solid var(--sim-stroke);
  background: var(--sim-bg-surface);
  font-size: 14px;
  font-weight: 700;
  line-height: 1.18;
  color: var(--sim-label-muted);
  display: flex;
  align-items: center;
}
.ts-verdict--ok {
  border-color: var(--sim-good);
  background: color-mix(in oklab, var(--sim-good) 14%, var(--sim-bg-surface));
  color: var(--sim-label);
}
.ts-verdict--bad {
  border-color: var(--sim-error);
  background: color-mix(in oklab, var(--sim-error) 12%, var(--sim-bg-surface));
  color: var(--sim-label);
}
.gm.ts .ts-check {
  flex: 0 0 auto;
  min-height: 44px;
  min-width: 84px;
  padding: 4px 14px;
  background: var(--sim-accent);
  color: var(--sim-ink-on-accent, var(--sim-bg-deep));
  border-color: var(--sim-accent);
  font-size: 15px;
  font-weight: 800;
}

.sim-dom-root--portrait .gm.ts {
  padding: 4px 5px;
  gap: 3px;
}
.sim-dom-root--portrait .ts-grid {
  grid-template-columns: minmax(0, 1fr);
  gap: 4px;
}
.sim-dom-root--portrait .ts-left,
.sim-dom-root--portrait .ts-right {
  gap: 4px;
}
.sim-dom-root--portrait .ts-reqs {
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 4px;
}
.sim-dom-root--portrait .gm.ts .ts-req {
  min-height: 58px;
  padding: 4px 5px;
  gap: 2px;
}
.sim-dom-root--portrait .ts-glyph,
.sim-dom-root--portrait .ts-glyph svg {
  width: 22px;
  height: 22px;
}
.sim-dom-root--portrait .ts-badge {
  padding: 1px 5px;
}
.sim-dom-root--portrait .ts-note {
  display: none;
}
.sim-dom-root--portrait .gm.ts .ts-machine {
  min-height: 58px;
  padding: 4px 5px;
  gap: 4px;
}
.sim-dom-root--portrait .ts-col-svg svg {
  width: 30px;
  height: 46px;
}
.sim-dom-root--portrait .ts-preview {
  min-height: 60px;
  padding: 4px 6px;
  gap: 6px;
}
.sim-dom-root--portrait .ts-prev-svg {
  flex: 0 0 64px;
  width: 64px;
  height: 46px;
}
.sim-dom-root--portrait .ts-verdict {
  min-height: 44px;
  padding: 3px 6px;
}
`;

export class ThroughOrSurfaceChallengeScene extends GameBoard {
  static WIDTH = 1040;
  static HEIGHT = 232;
  static PORTRAIT_WIDTH = 320;
  static PORTRAIT_HEIGHT = 396;
  static CONTINUOUS = false;
  static ARIA_LABEL = 'Through or surface challenge: match four picture requests to TEM (50-90 nm slice) or SEM (coated whole mount), then press Check to inspect the picture each beam builds.';
  static OBJECTIVE = {
    prompt: {
      en: 'Match all four requests to the right electron microscope: TEM through an ultra-thin slice for flat 2D interiors, or SEM across a coated whole mount for 3D exteriors.',
    },
  };

  async setup() {
    this._assign = {};
    this._sel = REQUESTS[0].id; // opens ready on Request 1 (no empty board)
    this._judged = false;
    this._msg = 'Request 1 selected — pick TEM or SEM, then Check.';
    this._celebrated = false;
    this._animFrame = 0;
    await super.setup();

    mountGame(this, {
      check: false,
      mascot: false,
      css: SIM_FIND_CSS + CSS,
      html: '<div class="gm ts"><div class="ts-grid" data-ts="grid"></div></div>',
    });

    this.root.addEventListener('click', (ev) => this._onClick(ev));
    this._paint();
  }

  _onClick(ev) {
    const target = ev.target;
    if (!(target && target.closest)) return;
    if (target.closest('[data-check]')) { this._check(); return; }
    const reqEl = target.closest('[data-req]');
    if (reqEl) { this._select(reqEl.getAttribute('data-req')); return; }
    const machEl = target.closest('[data-machine]');
    if (machEl) { this._send(machEl.getAttribute('data-machine')); }
  }

  _select(id) {
    if (!REQ[id]) return;
    this._sel = id;
    if (!this._judged) {
      const mId = this._assign[id];
      this._msg = mId
        ? `${REQ[id].title} -> ${MACH[mId].name}. Tap another machine or Check.`
        : `Pick TEM or SEM for ${REQ[id].title}.`;
    }
    this._paint();
  }

  _send(machineId) {
    if (!MACH[machineId]) return;
    if (!this._sel || !REQ[this._sel]) this._sel = REQUESTS[0].id;
    this._assign[this._sel] = machineId;
    this._judged = false;
    const count = this._answered();
    this._msg = count === REQUESTS.length
      ? `Assigned ${MACH[machineId].name} — all 4 sent. Press Check.`
      : `Assigned ${MACH[machineId].name}. (${count} of 4 sent)`;
    // Advance selection to next unassigned request if one remains
    const nextOpen = REQUESTS.find((item) => !this._assign[item.id]);
    if (nextOpen) this._sel = nextOpen.id;
    this._paint();
  }

  _answered() {
    return REQUESTS.filter((item) => Boolean(this._assign[item.id])).length;
  }

  _passing(id) {
    const mId = this._assign[id];
    return Boolean(mId) && MACH[mId].family === REQ[id].want;
  }

  _check() {
    this._judged = true;
    this._msg = '';
    const count = this._answered();
    if (count < REQUESTS.length) {
      const firstOpen = REQUESTS.find((item) => !this._assign[item.id]);
      if (firstOpen) this._sel = firstOpen.id;
      this._paint();
      return;
    }

    const firstFail = REQUESTS.find((item) => !this._passing(item.id));
    if (firstFail) {
      this._sel = firstFail.id;
      this._paint();
      this._animatePreview();
      this.requestCheck?.();
      return;
    }

    this._paint();
    this._animatePreview();
    if (!this._celebrated) {
      this._celebrated = true;
      const anchor = this.root?.querySelector?.('[data-ts="verdict"]');
      if (anchor) burst(this.root, 20, anchor);
    }
    finishGame(this);
  }

  _verdictText() {
    if (!this._judged) return this._msg;
    if (this._answered() < REQUESTS.length) {
      return `${4 - this._answered()} of 4 requests still open.`;
    }
    const passes = REQUESTS.filter((item) => this._passing(item.id)).length;
    if (passes === REQUESTS.length) {
      return 'All 4 windows match the requested view — solved!';
    }
    return `${passes} of 4 windows match. Tap a flagged card to inspect & reassign.`;
  }

  _cancelAnim() {
    if (this._animFrame && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(this._animFrame);
      this._animFrame = 0;
    }
  }

  _animatePreview() {
    this._cancelAnim();
    if (reducedMotion() || typeof requestAnimationFrame !== 'function') return;
    const panel = this.root?.querySelector?.('[data-ts="preview"]');
    if (!panel) return;
    const dur = 400;
    let t0 = null;
    const tick = (ts) => {
      if (!this.root) { this._animFrame = 0; return; }
      if (t0 === null) t0 = ts;
      const u = Math.min(1, (ts - t0) / dur);
      const k = easeOutCubic(u);
      panel.style.opacity = (0.35 + 0.65 * k).toFixed(2);
      panel.style.transform = `translateY(${((1 - k) * 6).toFixed(1)}px)`;
      if (u < 1) {
        this._animFrame = requestAnimationFrame(tick);
      } else {
        panel.style.opacity = '1';
        panel.style.transform = 'none';
        this._animFrame = 0;
      }
    };
    this._animFrame = requestAnimationFrame(tick);
  }

  _paint() {
    const grid = this.root?.querySelector?.('[data-ts="grid"]');
    if (!grid) return;

    const count = this._answered();
    const allPass = this._judged && count === REQUESTS.length && REQUESTS.every((item) => this._passing(item.id));
    const selReq = REQ[this._sel] || REQUESTS[0];
    const selMach = this._assign[selReq.id] || null;

    const reqHtml = REQUESTS.map((item) => {
      const mId = this._assign[item.id];
      const pass = this._judged && mId ? this._passing(item.id) : null;
      const cardCls = pass === true ? ' ts-req--ok' : pass === false ? ' ts-req--bad' : '';
      let badgeCls = 'ts-badge';
      let badgeTxt = '—';
      if (mId) {
        if (pass === true) {
          badgeCls = 'ts-badge ts-badge--ok';
          badgeTxt = `✓ ${MACH[mId].name}`;
        } else if (pass === false) {
          badgeCls = 'ts-badge ts-badge--bad';
          badgeTxt = `✗ ${MACH[mId].name}`;
        } else {
          badgeCls = 'ts-badge ts-badge--set';
          badgeTxt = MACH[mId].name;
        }
      }
      return `<button type="button" class="tap btn ts-req${cardCls}" data-req="${item.id}" aria-pressed="${this._sel === item.id ? 'true' : 'false'}">
        <span class="ts-req-top">
          <span class="ts-glyph" aria-hidden="true">${reqGlyphSvg(item.kind)}</span>
          <span class="${badgeCls}">${badgeTxt}</span>
        </span>
        <span class="ts-req-title">${item.n}. ${esc(item.title)}</span>
      </button>`;
    }).join('');

    const machHtml = MACHINES.map((item) => {
      const pressed = selMach === item.id;
      return `<button type="button" class="tap btn ts-machine" data-machine="${item.id}" aria-pressed="${pressed ? 'true' : 'false'}">
        <span class="ts-col-svg" aria-hidden="true">${electronColumnSvg({ mode: item.id, width: 44, height: 68, showBeam: true })}</span>
        <span class="ts-mach-info">
          <span class="ts-mach-name">${esc(item.name)}</span>
          <span class="ts-mach-prep">${esc(item.prep)}</span>
        </span>
      </button>`;
    }).join('');

    let prevCls = 'ts-preview';
    let prevArt = `<div class="ts-prev-svg" aria-hidden="true">${electronColumnSvg({ mode: selMach || 'tem', width: 58, height: 62, showBeam: Boolean(selMach) })}</div>`;
    let prevHead = `${selReq.n}. ${selReq.title}`;
    let prevCap = selMach
      ? `Queued for ${MACH[selMach].name} (${MACH[selMach].prep}). Press Check to view.`
      : 'Pick TEM or SEM above for this request.';

    if (this._judged && selMach) {
      const pic = picFor(selReq.want, selMach);
      const ok = this._passing(selReq.id);
      prevCls += ok ? ' ts-preview--ok' : ' ts-preview--bad';
      prevArt = resultPreviewSvg(selReq, selMach, pic);
      prevHead = `${selReq.title} on ${MACH[selMach].name}`;
      prevCap = CAPTIONS[pic];
    }

    const vCls = allPass
      ? ' ts-verdict--ok'
      : (this._judged ? ' ts-verdict--bad' : '');

    grid.innerHTML = `<div class="ts-left">
        <div class="ts-head">
          <h3 class="ts-heading">Match 4 requests</h3>
          <span class="ts-count">${count} / 4 sent</span>
        </div>
        <div class="ts-reqs">${reqHtml}</div>
        <p class="ts-note">Tap a request, pick TEM or SEM, then Check.</p>
      </div>
      <div class="ts-right">
        <div class="ts-machines">${machHtml}</div>
        <div class="${prevCls}" data-ts="preview">
          ${prevArt}
          <div class="ts-prev-body">
            <span class="ts-prev-kicker">${esc(prevHead)}</span>
            <p class="ts-prev-cap">${esc(prevCap)}</p>
          </div>
        </div>
        <div class="ts-actions">
          <p class="ts-verdict${vCls}" data-ts="verdict" aria-live="polite">${esc(this._verdictText())}</p>
          <button type="button" class="tap btn ts-check" data-check="1">Check</button>
        </div>
      </div>`;
  }

  checkObjective() {
    if (this._answered() < REQUESTS.length) return null;
    const failed = REQUESTS.filter((item) => !this._passing(item.id));
    if (!failed.length) return { ok: true };
    return { ok: false, hint: `${failed.length} of 4 windows show the wrong beam view. Match flat interiors to TEM and 3D exteriors to SEM.` };
  }

  resetChallenge() {
    super.resetChallenge?.();
    this._cancelAnim();
    this._assign = {};
    this._sel = REQUESTS[0].id;
    this._judged = false;
    this._msg = 'Request 1 selected — pick TEM or SEM, then Check.';
    this._celebrated = false;
    this._paint();
  }

  testState() {
    const pics = {};
    if (this._judged) {
      for (const item of REQUESTS) {
        const mId = this._assign[item.id];
        if (mId) pics[item.id] = picFor(item.want, mId);
      }
    }
    return {
      selected: this._sel,
      assigned: { ...this._assign },
      answered: this._answered(),
      openCount: 4 - this._answered(),
      judged: this._judged,
      verdict: this._verdictText(),
      pics,
      solved: this.solved,
    };
  }

  destroy() {
    this._cancelAnim();
    super.destroy();
  }
}
