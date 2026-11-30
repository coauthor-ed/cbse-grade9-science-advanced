// WhereMicroscopesWorkScene.js - L05 blk-l05-s03 (3 beats, world lever) & q-l05-g01 (predict-grid setup).
// Compact right-pane DomSimulation (FIT = true, WIDTH <= 430, HEIGHT <= 360, PORTRAIT_HEIGHT <= 520).
// Covers all 5 p.66 §9.7 workplaces with SpecimenKit mini-visuals & full accurate instrument tags.
// Beats smoothly auto-open named cards (0.5 s); all 5 clickable anytime (at most 2 expanded so frame never bloats).
// On role: "setup" (q-l05-g01 before reveal), hides all instrument tags so the 5x3 grid is never spoiled.
import { DomSimulation } from 'simulations/base/DomSimulation.js';
import { SIM_LOOK_DOM_CSS, applyToneInks } from 'simulations/base/kit/SimLookDom.js';
import { esc } from 'simulations/base/SimUi.js';
import { bloodSmearSvg, stomataPeelSvg, parameciumSvg } from '../shared/SpecimenKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
];

const MAX_OPEN = 2;

const SV = (n) => 'var(--sim-series-' + n + ')';
const dk = (col, k) => 'hsl(from ' + col + ' h s calc(l * ' + (1 - k) + '))';
const lt = (col, k) => 'hsl(from ' + col + ' h s calc(l + (100 - l) * ' + k + '))';
const al = (col, a) => 'hsl(from ' + col + ' h s l / ' + a + ')';

const reducedMotion = () => !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const easeOutCubic = (p) => 1 - (1 - p) ** 3;

function forensicsSvg(size = 40) {
  const bg = lt('var(--sim-waste)', 0.74);
  const rim = dk('var(--sim-waste)', 0.42);
  const fibre = SV(1);
  const hair = dk(SV(2), 0.25);
  const stain = 'color-mix(in srgb, ' + SV(6) + ' 66%, ' + SV(8) + ')';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="${size}" height="${size}" role="img" aria-label="Forensic fibres, hair, and blood stain">`
    + `<circle cx="60" cy="60" r="56" style="fill:${bg};stroke:${rim};stroke-width:3"/>`
    + `<path d="M20 76 Q58 46 100 32" style="fill:none;stroke:${hair};stroke-width:5;stroke-linecap:round"/>`
    + `<path d="M22 42 Q56 64 98 84" style="fill:none;stroke:${fibre};stroke-width:4;stroke-dasharray:8 4;stroke-linecap:round"/>`
    + `<circle cx="76" cy="76" r="13" style="fill:${al(stain, 0.78)};stroke:${dk(stain, 0.35)};stroke-width:2"/>`
    + `<circle cx="92" cy="65" r="5" style="fill:${al(stain, 0.7)}"/>`
    + `</svg>`;
}

function industryChipSvg(size = 40) {
  const bg = dk('var(--sim-waste)', 0.56);
  const rim = dk('var(--sim-waste)', 0.35);
  const track = SV(4);
  const crack = SV(6);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="${size}" height="${size}" role="img" aria-label="Microchip circuit tracks and metal surface crack">`
    + `<circle cx="60" cy="60" r="56" style="fill:${bg};stroke:${rim};stroke-width:3"/>`
    + `<rect x="26" y="28" width="68" height="64" rx="6" style="fill:${dk(SV(3), 0.48)};stroke:${lt(SV(3), 0.15)};stroke-width:2.2"/>`
    + `<path d="M36 44 H58 V60 H84 M36 74 H54 V66 M72 38 V52 M48 82 V68" style="fill:none;stroke:${track};stroke-width:3.2;stroke-linecap:round;stroke-linejoin:round"/>`
    + `<path d="M58 28 L64 46 L56 62 L68 78 L62 92" style="fill:none;stroke:${crack};stroke-width:3;stroke-linecap:round;stroke-linejoin:round"/>`
    + `</svg>`;
}

const PLACES = [
  {
    id: 'hospital',
    narr: 'card-hospital',
    name: 'Hospital',
    specimen: 'Blood smears, sputum & biopsies',
    instruments: ['light'],
    thumb: () => bloodSmearSvg({ size: 40, infected: true }),
  },
  {
    id: 'forensics',
    narr: 'card-forensics',
    name: 'Forensics',
    specimen: 'Fibres, hair & blood stains',
    instruments: ['light'],
    thumb: () => forensicsSvg(40),
  },
  {
    id: 'research',
    narr: 'card-research',
    name: 'Science lab',
    specimen: 'Cells, microbes & plant diseases',
    instruments: ['light', 'tem', 'sem'],
    thumb: () => stomataPeelSvg({ type: 'monocot', surface: 'lower', size: 40 }),
  },
  {
    id: 'industry',
    narr: 'card-industry',
    name: 'Industry',
    specimen: 'Microchips, metals & cracks',
    instruments: ['light', 'sem', 'tem'],
    thumb: () => industryChipSvg(40),
  },
  {
    id: 'environment',
    narr: 'card-environment',
    name: 'Environment',
    specimen: 'Water algae & protists (≥ 5 µm)',
    instruments: ['light'],
    thumb: () => parameciumSvg({ view: 'light', size: 40 }),
  },
];

const INST_LABEL = { light: 'Light', sem: 'SEM', tem: 'TEM' };
const BEAT_OPENS = {
  0: ['hospital', 'forensics'],
  1: ['research', 'industry'],
  2: ['environment'],
};

const CSS = SIM_LOOK_DOM_CSS + `
.wm {
  display: flex;
  flex-direction: column;
  gap: 3px;
  padding: 3px;
  color: var(--sim-label);
  font-family: var(--sim-font);
  box-sizing: border-box;
}
.wm * { box-sizing: border-box; }
.wm-list {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 4px;
  align-items: stretch;
}
.wm-card {
  display: flex;
  flex-direction: column;
  justify-content: center;
  width: 100%;
  min-height: 44px;
  padding: 3px 6px;
  border-radius: var(--sim-radius-md);
  border: var(--sim-border);
  background: var(--sim-bg-surface);
  color: var(--sim-label);
  font-family: var(--sim-font);
  text-align: left;
  cursor: pointer;
  transition: border-color 0.25s ease, background-color 0.25s ease, opacity 0.25s ease;
}
.wm-card--wide {
  grid-column: 1 / -1;
}
.wm-card:focus-visible {
  outline: 3px solid var(--sim-accent);
  outline-offset: 2px;
}
.wm-card--open {
  border-color: var(--sim-accent);
  background: color-mix(in oklab, var(--sim-accent) 7%, var(--sim-bg-surface));
}
.wm-card--match {
  border-color: var(--sim-accent);
  box-shadow: inset 4px 0 0 var(--sim-accent);
}
.wm-card--dim {
  opacity: 0.55;
}
.wm-card--static {
  cursor: default;
}
.wm-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 2px 4px;
  width: 100%;
  min-height: 22px;
}
.wm-name {
  font-size: 14px;
  font-weight: 800;
  line-height: 1.15;
  color: var(--sim-label);
  white-space: nowrap;
}
.wm-tags {
  display: inline-flex;
  align-items: center;
  flex-wrap: nowrap;
  justify-content: flex-end;
  gap: 3px;
}
.wm-tag {
  padding: 1px 5px;
  border-radius: var(--sim-radius-pill);
  border: 1.5px solid var(--sim-stroke);
  background: var(--sim-bg-cell);
  color: var(--sim-label);
  font-size: 14px;
  font-weight: 700;
  line-height: 1.08;
  white-space: nowrap;
}
.wm-tag--light {
  border-color: var(--sim-series-1);
  background: color-mix(in oklab, var(--sim-series-1) 18%, var(--sim-bg-surface));
}
.wm-tag--sem {
  border-color: var(--sim-series-4);
  background: color-mix(in oklab, var(--sim-series-4) 20%, var(--sim-bg-surface));
}
.wm-tag--tem {
  border-color: var(--sim-series-5);
  background: color-mix(in oklab, var(--sim-series-5) 20%, var(--sim-bg-surface));
}
.wm-tag--hi {
  background: var(--sim-accent);
  border-color: var(--sim-accent);
  color: var(--sim-ink-on-accent, var(--sim-bg-deep));
}
.wm-body {
  display: flex;
  align-items: center;
  gap: 5px;
  margin-top: 2px;
  padding-top: 2px;
  border-top: 1px solid color-mix(in oklab, var(--sim-stroke) 55%, transparent);
  overflow: hidden;
}
.wm-thumb {
  flex: 0 0 26px;
  width: 26px;
  height: 26px;
  border-radius: 50%;
  border: 1.5px solid var(--sim-stroke);
  background: var(--sim-bg-cell);
  display: flex;
  align-items: center;
  justify-content: center;
}
.wm-thumb svg {
  width: 24px;
  height: 24px;
  display: block;
}
.wm-spec {
  font-size: 14px;
  font-weight: 600;
  line-height: 1.15;
  color: var(--sim-label);
  min-width: 0;
}
.wm-blind-meta {
  display: flex;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
}
.wm-blind-meta .wm-name {
  line-height: 1.15;
}
.wm-foot {
  margin: 0;
  padding: 1px 4px 0;
  font-size: 14px;
  font-weight: 700;
  line-height: 1.15;
  color: var(--sim-label-muted);
}
@media (prefers-reduced-motion: reduce) {
  .wm-card { transition: none; }
}
`;

export class WhereMicroscopesWorkScene extends DomSimulation {
  static WIDTH = 400;
  static HEIGHT = 268;
  static PORTRAIT_WIDTH = 350;
  static PORTRAIT_HEIGHT = 278;
  static FIT = true;
  static CONTINUOUS = false;
  static SETTING = 'lab';
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static CONTROLS = [];
  static ARIA_LABEL = 'Five workplaces — hospital, forensics, science laboratory, industry, and environment — each opening to show its specimen and the microscopes that fit.';

  static WORLDS = {
    'light-jobs': { label: { en: 'Light' }, params: { instrument: 'light' } },
    'sem-jobs': { label: { en: 'SEM' }, params: { instrument: 'sem' } },
    'tem-jobs': { label: { en: 'TEM' }, params: { instrument: 'tem' } },
  };

  _isSetupHost() {
    return this.hostRole === 'setup' || this.config?.hostRole === 'setup' || this.config?.role === 'setup';
  }

  _isBlindSetup() {
    return this._isSetupHost() && !this._gridRevealed;
  }

  async setup() {
    this._stageIdx = 0;
    this._worldId = 'light-jobs';
    this._instrument = null;
    this._openQueue = ['hospital', 'forensics'];
    this._gridRevealed = false;
    this._revealProg = 1;
    this._animRaf = 0;

    await super.setup();
    this.render({
      css: CSS,
      html: '<div class="wm" data-wm="root"></div>',
    });
    applyToneInks(this.root);

    this.root.addEventListener('click', (e) => {
      if (this._isBlindSetup()) return;
      const card = e.target?.closest?.('[data-place]');
      if (!card) return;
      const id = card.dataset.place;
      if (!PLACES.some((p) => p.id === id)) return;
      const idx = this._openQueue.indexOf(id);
      if (idx >= 0) {
        this._openQueue.splice(idx, 1);
      } else {
        this._openQueue.push(id);
        while (this._openQueue.length > MAX_OPEN) this._openQueue.shift();
      }
      this._paint();
      this.refit?.();
    });

    if (this._isSetupHost()) {
      this._enterSetup();
    } else {
      const initW = this.config?.world && WhereMicroscopesWorkScene.WORLDS[this.config.world]
        ? this.config.world
        : null;
      if (initW && initW !== 'light-jobs') {
        this.setWorld(initW, { source: 'init' });
      } else {
        this.onStep(this.stepIndex ?? 0);
      }
    }
  }

  refreshTheme() {
    super.refreshTheme?.();
    if (this.root) applyToneInks(this.root);
  }

  onBeatChange(beat) {
    if (this._isSetupHost()) {
      if (!this._gridRevealed) this._enterSetup();
      this.relayout?.();
      return;
    }
    this._stepBeat(beat);
    this.relayout?.();
  }

  _enterSetup() {
    this._cancelAnim();
    this._stageIdx = 0;
    this._instrument = null;
    this._openQueue = [];
    this._revealProg = 1;
    this._paint();
    this.refit?.();
  }

  setWorld(id, opts = {}) {
    if (this._isSetupHost() && opts?.source !== 'init') {
      this._gridRevealed = true;
    }
    return super.setWorld(id, opts);
  }

  applyWorldParams({ instrument }, id) {
    const inst = instrument === 'sem' || instrument === 'tem' ? instrument : 'light';
    this._worldId = id || `${inst}-jobs`;
    this._instrument = inst;
    if (inst === 'light') {
      this._openQueue = ['hospital', 'environment'];
    } else if (inst === 'sem') {
      this._openQueue = ['industry', 'research'];
    } else {
      this._openQueue = ['research', 'industry'];
    }
    this._animateReveal(500);
  }

  onStep(curStep) {
    if (this._isBlindSetup()) {
      this._enterSetup();
      return;
    }
    const s = Number.isFinite(curStep) ? Math.max(0, Math.min(2, curStep)) : 0;
    this._stageIdx = s;
    this._openQueue = (BEAT_OPENS[s] || BEAT_OPENS[0]).slice(0, MAX_OPEN);
    const nextWorld = s === 1 ? 'tem-jobs' : 'light-jobs';
    this._worldId = nextWorld;
    this._instrument = null;
    this.worldChanged(nextWorld, WhereMicroscopesWorkScene.WORLDS[nextWorld].params, 'beat');
    this._animateReveal(500);
  }

  _cancelAnim() {
    if (this._animRaf && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(this._animRaf);
      this._animRaf = 0;
    }
  }

  _animateReveal(durMs) {
    this._cancelAnim();
    if (reducedMotion() || typeof requestAnimationFrame !== 'function') {
      this._revealProg = 1;
      this._paint();
      this.refit?.();
      return;
    }
    this._revealProg = 0;
    this._paint();
    this.refit?.();
    let t0 = null;
    const tick = (ts) => {
      if (!this.root) { this._animRaf = 0; return; }
      if (t0 === null) t0 = ts;
      const p = Math.min(1, (ts - t0) / durMs);
      this._revealProg = easeOutCubic(p);
      this._paint();
      if (p < 1) {
        this._animRaf = requestAnimationFrame(tick);
      } else {
        this._animRaf = 0;
        this._revealProg = 1;
        this._paint();
        this.refit?.();
      }
    };
    this._animRaf = requestAnimationFrame(tick);
  }

  _cardHtml(p, blind) {
    const isOpen = blind ? false : this._openQueue.includes(p.id);
    const inst = this._instrument;
    const matchesInst = !blind && inst ? p.instruments.includes(inst) : false;
    const dim = !blind && inst ? !matchesInst : false;

    const tagHtml = blind
      ? ''
      : `<span class="wm-tags">${p.instruments.map((k) => {
        const hi = inst === k ? ' wm-tag--hi' : '';
        return `<span class="wm-tag wm-tag--${k}${hi}">${INST_LABEL[k]}</span>`;
      }).join('')}</span>`;

    // Literal data-narr hooks for focus-lint static scan:
    // card-hospital, card-forensics, card-research, card-industry, card-environment
    const narrAttr = p.id === 'hospital' ? 'data-narr="card-hospital"'
      : p.id === 'forensics' ? 'data-narr="card-forensics"'
        : p.id === 'research' ? 'data-narr="card-research"'
          : p.id === 'industry' ? 'data-narr="card-industry"'
            : 'data-narr="card-environment"';

    const wideCls = p.id === 'environment' ? ' wm-card--wide' : '';

    if (blind) {
      return `<div class="wm-card wm-card--static${wideCls}" ${narrAttr}>
        <div class="wm-body" style="margin-top:0;padding-top:0;border-top:0">
          <span class="wm-thumb">${p.thumb()}</span>
          <div class="wm-blind-meta">
            <div class="wm-name">${esc(p.name)}</div>
            <div class="wm-spec">${esc(p.specimen)}</div>
          </div>
        </div>
      </div>`;
    }

    const op = isOpen ? Math.max(0.25, this._revealProg).toFixed(2) : '1';
    const maxH = isOpen ? `${Math.round(48 * Math.max(0.2, this._revealProg))}px` : '0px';
    const cls = `wm-card${wideCls}${isOpen ? ' wm-card--open' : ''}${matchesInst ? ' wm-card--match' : ''}${dim ? ' wm-card--dim' : ''}`;

    return `<button type="button" class="${cls}" data-place="${p.id}" ${narrAttr} aria-pressed="${isOpen ? 'true' : 'false'}">
      <span class="wm-row">
        <span class="wm-name">${esc(p.name)}</span>
        ${tagHtml}
      </span>
      ${isOpen
        ? `<span class="wm-body" style="opacity:${op};max-height:${maxH}">
            <span class="wm-thumb">${p.thumb()}</span>
            <span class="wm-spec">${esc(p.specimen)}</span>
          </span>`
        : ''}
    </button>`;
  }

  _paint() {
    const host = this.root?.querySelector?.('[data-wm="root"]');
    if (!host) return;
    const blind = this._isBlindSetup();
    const foot = blind
      ? 'Five workplaces · match each job in the grid'
      : this._instrument === 'sem'
        ? 'SEM: 3D surface work in industry & science labs'
        : this._instrument === 'tem'
          ? 'TEM: 2D interiors in science labs & industry'
          : this._instrument === 'light'
            ? 'Light: all five benches — fast, live-capable'
            : 'Tap any workplace to inspect its specimen';

    host.innerHTML = `<div class="wm-list">${PLACES.map((p) => this._cardHtml(p, blind)).join('')}</div>
      <p class="wm-foot">${esc(foot)}</p>`;
  }

  testState() {
    const blind = this._isBlindSetup();
    return {
      setup: this._isSetupHost(),
      blindSetup: blind,
      step: this._stageIdx,
      world: this._worldId,
      instrument: this._instrument,
      openIds: this._openQueue.slice(),
      openCount: this._openQueue.length,
      tagsVisible: !blind,
    };
  }

  destroy() {
    this._cancelAnim();
    super.destroy();
  }
}
