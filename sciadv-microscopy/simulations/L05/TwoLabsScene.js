// TwoLabsScene.js - L05 blk-l05-s01 (3 beats, world lever + whatIf), blk-l05-s02 (blind predict setup),
// and blk-l05-d01 (refutation detour side-by-side comparison).
// Compact right-pane DomSimulation (FIT = true, WIDTH <= 430, HEIGHT <= 360, PORTRAIT_HEIGHT <= 540).
// Uses SpecimenKit.bloodSmearSvg (malaria parasites strictly INSIDE RBCs) & OpticsKit SVGs.
// Blind setup (role: "setup", MAX_SAFE_INTEGER-safe) hides COST, VACUUM, prep chips, clocks, and route buttons.
import { DomSimulation } from 'simulations/base/DomSimulation.js';
import { SIM_LOOK_DOM_CSS, applyToneInks } from 'simulations/base/kit/SimLookDom.js';
import { esc } from 'simulations/base/SimUi.js';
import { iconSvg } from 'simulations/base/kit/SimIcons.js';
import { microscopeSvg, electronColumnSvg } from '../shared/OpticsKit.js';
import { bloodSmearSvg, parameciumSvg } from '../shared/SpecimenKit.js';

const MAP_3 = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
];
const MAP_1 = [[{ idx: 0, dwellMs: null }]];

const WORLD_FOR_BEAT = ['hospital-route', 'tem-route', 'tem-live'];
const reducedMotion = () => !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const easeOutCubic = (p) => 1 - (1 - p) ** 3;

function fmtLocalClock(p) {
  const mins = Math.max(0, Math.round(15 * p));
  return mins === 0 ? '0 min' : `${mins} min`;
}

function fmtTemClock(p) {
  if (p <= 0.02) return '0 h';
  if (p < 0.42) return `${Math.max(1, Math.round(24 * (p / 0.42)))} h`;
  if (p < 0.72) return '1 day';
  if (p < 0.94) return '2 days';
  return '3 days';
}

function liveRefusedSvg(p) {
  const op = Math.min(1, p * 1.4).toFixed(2);
  return `<div class="tl-spec-wrap">
    ${parameciumSvg({ view: 'light', size: 46 })}
    <svg class="tl-refuse-ov" viewBox="0 0 46 46" aria-hidden="true" style="opacity:${op}">
      <circle cx="23" cy="23" r="19" style="fill:hsl(from var(--sim-error) h s l / 0.16);stroke:var(--sim-error);stroke-width:2.4"/>
      <line x1="14" y1="14" x2="32" y2="32" style="stroke:var(--sim-error);stroke-width:3.2;stroke-linecap:round"/>
      <line x1="32" y1="14" x2="14" y2="32" style="stroke:var(--sim-error);stroke-width:3.2;stroke-linecap:round"/>
    </svg>
  </div>`;
}

const CSS = SIM_LOOK_DOM_CSS + `
.tl {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 4px;
  color: var(--sim-label);
  font-family: var(--sim-font);
  box-sizing: border-box;
}
.tl * { box-sizing: border-box; }
.tl-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 5px;
  align-items: stretch;
}
.tl-card {
  display: flex;
  flex-direction: column;
  gap: 3px;
  padding: 4px 5px;
  border-radius: var(--sim-radius-md);
  border: var(--sim-border);
  background: var(--sim-bg-surface);
  min-width: 0;
  transition: opacity 0.25s ease, border-color 0.25s ease, box-shadow 0.25s ease;
}
.tl-card--active {
  border-color: var(--sim-accent);
  box-shadow: 0 0 0 2px color-mix(in oklab, var(--sim-accent) 34%, transparent);
}
.tl-card--refuse {
  border-color: var(--sim-error);
  box-shadow: 0 0 0 2px color-mix(in oklab, var(--sim-error) 34%, transparent);
}
.tl-card--dim {
  opacity: 0.56;
}
.tl-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 3px;
}
.tl-name {
  margin: 0;
  font-size: 14px;
  font-weight: 800;
  line-height: 1.12;
  color: var(--sim-label);
  white-space: nowrap;
}
.tl-place {
  font-size: 14px;
  font-weight: 600;
  line-height: 1.12;
  color: var(--sim-label-muted);
  white-space: nowrap;
}
.tl-toprow {
  display: flex;
  align-items: center;
  gap: 4px;
}
.tl-mach {
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 42px;
}
.tl-mach svg {
  width: 34px;
  height: 42px;
  display: block;
}
.tl-tags {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
  flex: 1 1 auto;
}
.tl-pill {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 1px 4px;
  border-radius: var(--sim-radius-sm);
  border: 1.5px solid var(--sim-stroke);
  background: var(--sim-bg-cell);
  color: var(--sim-label);
  font-size: 14px;
  font-weight: 700;
  line-height: 1.1;
  white-space: nowrap;
}
.tl-pill--good {
  border-color: var(--sim-good);
  background: color-mix(in oklab, var(--sim-good) 16%, var(--sim-bg-surface));
}
.tl-pill--warn {
  border-color: var(--sim-warning);
  background: color-mix(in oklab, var(--sim-warning) 18%, var(--sim-bg-surface));
}
.tl-pill--hidden {
  border-style: dashed;
  color: var(--sim-label-muted);
}
.tl-mid {
  display: flex;
  align-items: center;
  gap: 4px;
  min-height: 42px;
}
.tl-spec {
  flex: 0 0 42px;
  height: 42px;
  display: flex;
  align-items: center;
  justify-content: center;
}
.tl-spec svg {
  width: 42px;
  height: 42px;
  display: block;
}
.tl-spec-wrap {
  position: relative;
  width: 42px;
  height: 42px;
}
.tl-refuse-ov {
  position: absolute;
  inset: 0;
  width: 42px;
  height: 42px;
  pointer-events: none;
}
.tl-clockbox {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 3px 4px;
  border-radius: var(--sim-radius-sm);
  background: var(--sim-bg-cell);
  min-width: 0;
  flex: 1 1 auto;
}
.tl-clock {
  font-size: 14px;
  font-weight: 800;
  line-height: 1.15;
  color: var(--sim-label);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.tl-clock--bad {
  color: var(--sim-error);
}
.tl-clockcap {
  font-size: 14px;
  font-weight: 600;
  line-height: 1.15;
  color: var(--sim-label-muted);
  white-space: nowrap;
}
.tl-prep {
  display: flex;
  flex-wrap: nowrap;
  gap: 2px;
  overflow: hidden;
}
.tl-chip {
  flex: 1 1 0;
  text-align: center;
  padding: 1px 2px;
  border-radius: var(--sim-radius-pill);
  border: 1.5px dashed var(--sim-stroke);
  color: var(--sim-label-muted);
  font-size: 14px;
  font-weight: 600;
  line-height: 1.1;
  white-space: nowrap;
}
.tl-chip--on {
  border-style: solid;
  border-color: var(--sim-good);
  background: color-mix(in oklab, var(--sim-good) 15%, var(--sim-bg-surface));
  color: var(--sim-label);
}
.tl-chip--bad {
  border-style: solid;
  border-color: var(--sim-error);
  background: color-mix(in oklab, var(--sim-error) 16%, var(--sim-bg-surface));
  color: var(--sim-label);
}
.tl-route-card {
  display: flex;
  flex-direction: column;
  gap: 3px;
  padding: 4px 6px;
  border-radius: var(--sim-radius-md);
  border: var(--sim-border);
  background: var(--sim-bg-surface);
}
.tl-ends {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  font-size: 14px;
  font-weight: 700;
  line-height: 1.1;
  color: var(--sim-label-muted);
}
.tl-km {
  padding: 1px 7px;
  border-radius: var(--sim-radius-pill);
  background: var(--sim-bg-cell);
  color: var(--sim-label);
  font-weight: 800;
}
.tl-track {
  position: relative;
  height: 20px;
  margin: 0 10px;
}
.tl-line {
  position: absolute;
  left: 0;
  right: 0;
  top: 50%;
  height: 3px;
  transform: translateY(-50%);
  background: repeating-linear-gradient(90deg, var(--sim-stroke) 0 8px, transparent 8px 15px);
}
.tl-parcel {
  position: absolute;
  top: 50%;
  left: var(--p, 4%);
  transform: translate(-50%, -50%);
  width: 22px;
  height: 22px;
  display: grid;
  place-items: center;
  border-radius: var(--sim-radius-sm);
  background: var(--sim-bg-surface);
  border: 2px solid var(--sim-series-4);
}
.tl-parcel svg {
  width: 15px;
  height: 15px;
  display: block;
}
.tl-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}
.tl-status {
  margin: 0;
  font-size: 14px;
  font-weight: 700;
  line-height: 1.15;
  color: var(--sim-label);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  min-width: 0;
}
.tl-status--bad {
  color: var(--sim-error);
}
.tl-btn {
  flex: 0 0 auto;
  min-height: 44px;
  padding: 4px 10px;
  border-radius: var(--sim-radius-sm);
  border: var(--sim-border);
  background: var(--sim-accent);
  border-color: var(--sim-accent);
  color: var(--sim-ink-on-accent, var(--sim-bg-deep));
  font: 800 14px/1.1 var(--sim-font);
  cursor: pointer;
  white-space: nowrap;
}
.tl-btn:focus-visible {
  outline: 3px solid var(--sim-accent);
  outline-offset: 2px;
}
.tl-between {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 6px 8px;
  border-radius: var(--sim-radius-md);
  border: var(--sim-border);
  background: var(--sim-bg-surface);
}
.tl-between__meta {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.tl-between__title {
  font-size: 15px;
  font-weight: 800;
  line-height: 1.15;
  color: var(--sim-label);
}
.tl-between__sub {
  font-size: 14px;
  font-weight: 600;
  line-height: 1.2;
  color: var(--sim-label-muted);
}
@media (prefers-reduced-motion: reduce) {
  .tl-card { transition: none; }
}
.sim-dom-root--portrait .tl-grid {
  grid-template-columns: minmax(0, 1fr);
}
`;

export class TwoLabsScene extends DomSimulation {
  static WIDTH = 376;
  static HEIGHT = 284;
  static PORTRAIT_WIDTH = 340;
  static PORTRAIT_HEIGHT = 430;
  static FIT = true;
  static CONTINUOUS = false;
  static SETTING = 'lab';
  static BEAT_STEP_MAP = MAP_3;
  static BEAT_MAPS = { 1: MAP_1, 3: MAP_3 };
  static CONTROLS = [];
  static ARIA_LABEL = 'Two benches three hundred kilometres apart: a district hospital light microscope and a research centre TEM, comparing sample view, cost, vacuum, preparation, and wait time.';

  static WORLDS = {
    'hospital-route': { label: { en: 'Light bench' }, params: { route: 'hospital-route' } },
    'tem-route': { label: { en: 'TEM 300 km' }, params: { route: 'tem-route' } },
    'tem-live': { label: { en: 'Live on TEM' }, params: { route: 'tem-live' } },
  };

  static outcome({ route }) {
    const waitHours = route === 'hospital-route' ? 0.25 : 72;
    const costLakh = route === 'hospital-route' ? 0.3 : 50;
    const canAnswer = route === 'tem-live' ? 'no' : 'yes';
    return { waitHours: waitHours, costLakh: costLakh, canAnswer: canAnswer };
  }

  _isSetupHost() {
    return this.hostRole === 'setup' || this.config?.hostRole === 'setup' || this.config?.role === 'setup';
  }

  async setup() {
    this._stageIdx = 0;
    this._worldId = 'hospital-route';
    this._route = 'hospital-route';
    this._detour = false;
    this._initialWorld = this.config?.world ?? null;
    this._prog = 1;
    this._animRaf = 0;

    await super.setup();
    this.render({
      css: CSS,
      html: '<div class="tl" data-tl="root"></div>',
    });
    applyToneInks(this.root);

    this.root.addEventListener('click', (e) => {
      if (this._isSetupHost()) return;
      const btn = e.target?.closest?.('[data-act="replay"]');
      if (!btn) return;
      this._playRoute(this._detour ? 700 : (this._route === 'tem-route' ? 700 : 600));
    });

    if (this._isSetupHost()) {
      this._enterSetup();
    } else if (this._initialWorld && TwoLabsScene.WORLDS[this._initialWorld] && this._initialWorld !== 'hospital-route') {
      this._detour = this._initialWorld === 'tem-route';
      this.setWorld(this._initialWorld, { source: 'init' });
    } else {
      this.onStep(this.stepIndex ?? 0);
    }
  }

  refreshTheme() {
    super.refreshTheme?.();
    if (this.root) applyToneInks(this.root);
  }

  onBeatChange(beat, count) {
    if (this._isSetupHost()) {
      this._enterSetup();
      this.relayout?.();
      return;
    }
    const n = Number(count);
    this._detour = this._initialWorld === 'tem-route' && (!Number.isFinite(n) || n <= 1);
    if (this._detour) {
      this._stageIdx = 0;
      this._worldId = 'tem-route';
      this._route = 'tem-route';
      if (this.root) this.root.dataset.step = '0';
      this._playRoute(700);
      this.relayout?.();
      return;
    }
    this._stepBeat(beat);
    this.relayout?.();
  }

  _enterSetup() {
    this._cancelAnim();
    this._stageIdx = 0;
    this._prog = 1;
    this._paintSetup();
    this.refit?.();
  }

  setWorld(id, opts = {}) {
    return super.setWorld(id, opts);
  }

  applyWorldParams({ route }, id) {
    if (this._isSetupHost()) {
      this._enterSetup();
      return;
    }
    const next = TwoLabsScene.WORLDS[route] ? route : (TwoLabsScene.WORLDS[id] ? id : 'hospital-route');
    this._worldId = next;
    this._route = next;
    this._playRoute(next === 'tem-route' ? 700 : 600);
  }

  onStep(curStep) {
    if (this._isSetupHost()) {
      this._enterSetup();
      return;
    }
    const s = Number.isFinite(curStep) ? Math.max(0, Math.min(2, curStep)) : 0;
    this._stageIdx = s;
    const worldId = WORLD_FOR_BEAT[s] || 'hospital-route';
    this._worldId = worldId;
    this._route = worldId;
    this.worldChanged(worldId, TwoLabsScene.WORLDS[worldId].params, 'beat');
    this._playRoute(worldId === 'tem-route' ? 700 : 600);
  }

  _cancelAnim() {
    if (this._animRaf && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(this._animRaf);
      this._animRaf = 0;
    }
  }

  _playRoute(durMs) {
    this._cancelAnim();
    if (reducedMotion() || typeof requestAnimationFrame !== 'function') {
      this._prog = 1;
      this._paint();
      this.refit?.();
      return;
    }
    this._prog = 0;
    this._paint();
    this.refit?.();
    let t0 = null;
    const tick = (ts) => {
      if (!this.root) { this._animRaf = 0; return; }
      if (t0 === null) t0 = ts;
      const p = Math.min(1, (ts - t0) / durMs);
      this._prog = easeOutCubic(p);
      this._paint();
      if (p < 1) {
        this._animRaf = requestAnimationFrame(tick);
      } else {
        this._animRaf = 0;
        this._prog = 1;
        this._paint();
      }
    };
    this._animRaf = requestAnimationFrame(tick);
  }

  _paintSetup() {
    const host = this.root?.querySelector?.('[data-tl="root"]');
    if (!host) return;
    // Blind setup: tags face down as plain '?', zero COST / VACUUM / prep / clock / route-button spoilers.
    host.innerHTML = `<div class="tl-grid" data-narr="setup-benches">
        <article class="tl-card">
          <div class="tl-head">
            <h3 class="tl-name">Light bench</h3>
            <span class="tl-place">Hospital</span>
          </div>
          <div class="tl-toprow">
            <div class="tl-mach">${microscopeSvg({ width: 38, height: 46, showBeam: false })}</div>
            <div class="tl-tags">
              <span class="tl-pill tl-pill--hidden">?</span>
              <span class="tl-pill tl-pill--hidden">?</span>
            </div>
          </div>
        </article>
        <article class="tl-card">
          <div class="tl-head">
            <h3 class="tl-name">TEM bench</h3>
            <span class="tl-place">300 km</span>
          </div>
          <div class="tl-toprow">
            <div class="tl-mach">${electronColumnSvg({ mode: 'tem', width: 38, height: 46, showBeam: false })}</div>
            <div class="tl-tags">
              <span class="tl-pill tl-pill--hidden">?</span>
              <span class="tl-pill tl-pill--hidden">?</span>
            </div>
          </div>
        </article>
      </div>
      <div class="tl-between" data-narr="smear-between">
        <div class="tl-spec">${bloodSmearSvg({ size: 46, infected: true })}</div>
        <div class="tl-between__meta">
          <span class="tl-between__title">Blood smear sample</span>
          <span class="tl-between__sub">Tags face down · 300 km apart</span>
        </div>
      </div>`;
  }

  _paint() {
    if (this._isSetupHost()) {
      this._paintSetup();
      return;
    }
    const host = this.root?.querySelector?.('[data-tl="root"]');
    if (!host) return;
    const r = this._route;
    const p = this._prog;
    const isLocal = r === 'hospital-route';
    const isTem = r === 'tem-route';
    const isLive = r === 'tem-live';
    const detour = this._detour;

    const localActive = detour || isLocal;
    const temActive = detour || isTem || isLive;

    const localClock = localActive ? fmtLocalClock(p) : '15 min';
    const temClock = temActive ? fmtTemClock(p) : '3 days';

    const localCardCls = `tl-card${localActive ? ' tl-card--active' : ' tl-card--dim'}`;
    const temCardCls = `tl-card${isLive ? ' tl-card--refuse' : (temActive ? ' tl-card--active' : ' tl-card--dim')}`;

    const localSteps = [
      { txt: 'Stain', on: localActive ? p >= 0.2 : true },
      { txt: 'Mount', on: localActive ? p >= 0.55 : true },
      { txt: 'Read', on: localActive ? p >= 0.88 : true },
    ];
    const temSteps = isLive
      ? [
        { txt: 'Drop', bad: false, on: p >= 0.15 },
        { txt: 'Boils', bad: true, on: p >= 0.5 },
        { txt: 'Dead', bad: true, on: p >= 0.85 },
      ]
      : [
        { txt: 'Embed', bad: false, on: temActive && p >= 0.25 },
        { txt: 'Slice', bad: false, on: temActive && p >= 0.58 },
        { txt: 'Vac', bad: false, on: temActive && p >= 0.86 },
      ];

    const parcelPos = isLocal ? 6 : (6 + p * 88);
    const statusCls = isLive ? 'tl-status tl-status--bad' : 'tl-status';
    const statusText = detour
      ? '15 min local vs 3 days TEM'
      : isLocal
        ? '15 min · Parasites inside RBCs'
        : isTem
          ? '3 days · Fixed smear delayed'
          : 'Vacuum kills protist · No answer';

    host.innerHTML = `<div class="tl-grid">
        <article class="${localCardCls}" data-narr="hospital-bench">
          <div class="tl-head">
            <h3 class="tl-name">Light bench</h3>
            <span class="tl-place">Hospital</span>
          </div>
          <div class="tl-toprow">
            <div class="tl-mach">${microscopeSvg({ width: 38, height: 46, showBeam: localActive })}</div>
            <div class="tl-tags">
              <span class="tl-pill tl-pill--good">₹10k–50k</span>
              <span class="tl-pill">No vacuum</span>
            </div>
          </div>
          <div class="tl-mid">
            <div class="tl-spec" data-narr="smear-view">${bloodSmearSvg({ size: 46, infected: true })}</div>
            <div class="tl-clockbox"${isLocal ? ' data-narr="clock-readout"' : ''}>
              <span class="tl-clock">${esc(localClock)}</span>
              <span class="tl-clockcap">local read</span>
            </div>
          </div>
          <div class="tl-prep">
            ${localSteps.map((s) => `<span class="tl-chip${s.on ? ' tl-chip--on' : ''}">${esc(s.txt)}</span>`).join('')}
          </div>
        </article>

        <article class="${temCardCls}" data-narr="tem-bench">
          <div class="tl-head">
            <h3 class="tl-name">TEM bench</h3>
            <span class="tl-place">300 km</span>
          </div>
          <div class="tl-toprow">
            <div class="tl-mach">${electronColumnSvg({ mode: 'tem', width: 38, height: 46, showBeam: isTem })}</div>
            <div class="tl-tags">
              <span class="tl-pill tl-pill--warn">₹50L+</span>
              <span class="tl-pill tl-pill--warn">Vacuum</span>
            </div>
          </div>
          <div class="tl-mid">
            <div class="tl-spec">${isLive ? liveRefusedSvg(p) : bloodSmearSvg({ size: 46, infected: true })}</div>
            <div class="tl-clockbox"${!isLocal ? ' data-narr="clock-readout"' : ''}>
              <span class="tl-clock${isLive ? ' tl-clock--bad' : ''}">${esc(isLive ? 'Refused' : temClock)}</span>
              <span class="tl-clockcap">${isLive ? 'dies in vac' : '300 km'}</span>
            </div>
          </div>
          <div class="tl-prep">
            ${temSteps.map((s) => `<span class="tl-chip${s.bad ? (s.on ? ' tl-chip--bad' : '') : (s.on ? ' tl-chip--on' : '')}">${esc(s.txt)}</span>`).join('')}
          </div>
        </article>
      </div>

      <div class="tl-route-card" data-narr="courier-route">
        <div class="tl-ends">
          <span>Hospital</span>
          <span class="tl-km">300 km</span>
          <span>TEM centre</span>
        </div>
        <div class="tl-track">
          <span class="tl-line" aria-hidden="true"></span>
          <span class="tl-parcel" style="--p:${parcelPos.toFixed(1)}%" aria-hidden="true">${iconSvg('crate', 4)}</span>
        </div>
        <div class="tl-foot">
          <p class="${statusCls}">${esc(statusText)}</p>
          <button type="button" class="tl-btn" data-act="replay">Replay</button>
        </div>
      </div>`;
  }

  testState() {
    const isSetup = this._isSetupHost();
    const out = TwoLabsScene.outcome({ route: this._route });
    return {
      setup: isSetup,
      detour: this._detour,
      step: this._stageIdx,
      world: this._worldId,
      route: this._route,
      progress: Number(this._prog.toFixed(2)),
      tagsHidden: isSetup,
      waitHours: out.waitHours,
      costLakh: out.costLakh,
      canAnswer: out.canAnswer,
    };
  }

  destroy() {
    this._cancelAnim();
    super.destroy();
  }
}
