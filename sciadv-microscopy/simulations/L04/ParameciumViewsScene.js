// ParameciumViewsScene.js - L04 blk-l04-s06 (right-pane compact 2x2 modality cards).
// Uses SpecimenKit.parameciumSvg across 4 honest modalities of one single-celled protist:
//   - Light: genuinely faint translucent protist showing food vacuoles (low contrast)
//   - TEM: flat 2D ultrathin cut-section interior showing nucleus & organelles (never whole silhouette)
//   - SEM: shaded 3D exterior with spiral cilia relief (never blank oval)
//   - Sketch: anatomical diagram merging ONLY food vacuoles, nucleus, and cilia
import { DomSimulation } from 'simulations/base/DomSimulation.js';
import { SIM_LOOK_DOM_CSS, applyToneInks } from 'simulations/base/kit/SimLookDom.js';
import { esc } from 'simulations/base/SimUi.js';
import { parameciumSvg } from '../shared/SpecimenKit.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }], // Beat 0: Light active
  [{ idx: 1, dwellMs: null }], // Beat 1: TEM + SEM side-by-side transition (0.6 s)
  [{ idx: 2, dwellMs: null }], // Beat 2: Sketch highlights matching landmarks across all 3 (0.5 s)
];

const PANELS = [
  {
    id: 'light',
    narr: 'panel-light',
    title: 'Light (live)',
    chip: 'food vacuoles',
    tone: 5,
    aria: 'Light micrograph of a living single-celled protist: faint translucent outline with pale food vacuoles inside',
  },
  {
    id: 'tem',
    narr: 'panel-tem',
    title: 'TEM section',
    chip: 'nucleus',
    tone: 1,
    aria: 'TEM ultrathin 2D cut-section showing flat interior grain, membranes, and dense dark nucleus',
  },
  {
    id: 'sem',
    narr: 'panel-sem',
    title: 'SEM surface',
    chip: 'cilia',
    tone: 3,
    aria: 'SEM shaded 3D exterior of the protist covered in dense spiral rows of cilia',
  },
  {
    id: 'sketch',
    narr: 'panel-sketch',
    title: 'Sketch',
    chip: 'all 3 landmarks',
    tone: 2,
    aria: 'Anatomical diagram combining only food vacuoles, nucleus, and cilia from the three real views',
  },
];

const LANDMARKS = [
  { id: 'vac', label: 'food vacuoles', tone: 5, panels: ['light', 'sketch'] },
  { id: 'nuc', label: 'nucleus', tone: 1, panels: ['tem', 'sketch'] },
  { id: 'cil', label: 'cilia', tone: 3, panels: ['sem', 'sketch'] },
];

const reducedMotion = () => !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const easeOutCubic = (p) => 1 - (1 - p) ** 3;

// Injects honest modality details into SpecimenKit.parameciumSvg without altering shared kit files.
function buildPanelSvg(kind, uid) {
  const base = parameciumSvg({ view: kind, size: 120 });
  const inner = base.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '');

  if (kind === 'light') {
    // Genuinely faint translucent protist in brightfield + faint food vacuoles
    return `<svg class="pv-svg" viewBox="0 0 144 64" role="img" aria-label="${esc(PANELS[0].aria)}">
      <rect x="2" y="2" width="140" height="60" rx="9" fill="var(--sim-bg-cell)" stroke="var(--sim-stroke)" stroke-width="1.5"/>
      <g transform="translate(12,-27)">
        ${inner}
        <circle cx="42" cy="56" r="5.5" fill="none" stroke="var(--sim-series-5)" stroke-width="1.6" opacity="0.52"/>
        <circle cx="62" cy="67" r="4.8" fill="none" stroke="var(--sim-series-5)" stroke-width="1.6" opacity="0.48"/>
        <circle cx="80" cy="57" r="5.2" fill="none" stroke="var(--sim-series-5)" stroke-width="1.6" opacity="0.5"/>
      </g>
      <circle class="pv-ring pv-ring--light" cx="74" cy="36" r="12" fill="none" stroke="var(--sim-series-5)" stroke-width="2.2" opacity="0"/>
    </svg>`;
  }

  if (kind === 'tem') {
    // Flat 2D ultrathin cut-section interior (cropped slice slab — NEVER whole-organism silhouette!)
    const cid = `pvtem${uid}`;
    let grain = '';
    for (let i = 0; i < 32; i++) {
      const a = i * 2.399963;
      const r = Math.sqrt((i + 1) / 33);
      const gx = (72 + Math.cos(a) * r * 60).toFixed(1);
      const gy = (32 + Math.sin(a) * r * 24).toFixed(1);
      grain += `<circle cx="${gx}" cy="${gy}" r="1.4" fill="var(--sim-label-muted)" opacity="0.42"/>`;
    }
    return `<svg class="pv-svg" viewBox="0 0 144 64" role="img" aria-label="${esc(PANELS[1].aria)}">
      <defs><clipPath id="${cid}"><rect x="4" y="4" width="136" height="56" rx="7"/></clipPath></defs>
      <rect x="2" y="2" width="140" height="60" rx="9" fill="var(--sim-bg-deep)" stroke="var(--sim-stroke)" stroke-width="1.5"/>
      <g clip-path="url(#${cid})">
        <rect x="4" y="4" width="136" height="56" fill="color-mix(in oklab, var(--sim-waste) 22%, var(--sim-bg-deep))"/>
        <g transform="translate(-28,-66) scale(1.62)">
          ${inner}
        </g>
        ${grain}
        <path d="M10 14 Q48 9 98 15 Q124 18 138 12" fill="none" stroke="var(--sim-label)" stroke-width="2" opacity="0.45"/>
        <path d="M8 50 Q56 55 106 49 Q126 46 138 52" fill="none" stroke="var(--sim-label)" stroke-width="2" opacity="0.45"/>
        <ellipse cx="66" cy="31" rx="20" ry="12" fill="color-mix(in oklab, var(--sim-series-1) 52%, var(--sim-bg-deep))" stroke="var(--sim-series-1)" stroke-width="2.4"/>
        <ellipse cx="62" cy="30" rx="7" ry="4.5" fill="var(--sim-bg-deep)" opacity="0.55"/>
        <rect class="pv-scan pv-scan--tem" x="4" y="4" width="16" height="56" fill="var(--sim-series-1)" opacity="0"/>
      </g>
      <rect x="4" y="4" width="136" height="56" rx="7" fill="none" stroke="var(--sim-stroke)" stroke-width="1.5" stroke-dasharray="4 3"/>
    </svg>`;
  }

  if (kind === 'sem') {
    // Shaded 3D exterior with outer cilia fringe & spiral cilia ridges on dark vacuum backdrop
    let fringe = '';
    for (let i = 0; i < 34; i++) {
      const a = (i / 34) * Math.PI * 2;
      const x1 = 72 + Math.cos(a) * 45;
      const y1 = 33 + Math.sin(a) * 21;
      const x2 = x1 + Math.cos(a) * 6.5;
      const y2 = y1 + Math.sin(a) * 5;
      fringe += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="var(--sim-series-3)" stroke-width="1.8" stroke-linecap="round"/>`;
    }
    return `<svg class="pv-svg" viewBox="0 0 144 64" role="img" aria-label="${esc(PANELS[2].aria)}">
      <rect x="2" y="2" width="140" height="60" rx="9" fill="var(--sim-bg-deep)" stroke="var(--sim-stroke)" stroke-width="1.5"/>
      ${fringe}
      <g transform="translate(12,-27)">
        ${inner}
        <path d="M26 49 C40 39 76 38 94 48" fill="none" stroke="var(--sim-bg-surface)" stroke-width="4.5" stroke-linecap="round" opacity="0.45"/>
        <path d="M26 71 C44 80 78 78 96 67" fill="none" stroke="var(--sim-bg-deep)" stroke-width="5" stroke-linecap="round" opacity="0.5"/>
      </g>
      <rect class="pv-scan pv-scan--sem" x="4" y="4" width="16" height="56" fill="var(--sim-series-3)" opacity="0"/>
    </svg>`;
  }

  // Sketch: anatomical diagram merging ONLY food vacuoles, nucleus, and cilia
  let skCilia = '';
  for (let i = 0; i < 30; i++) {
    const a = (i / 30) * Math.PI * 2;
    const x1 = 72 + Math.cos(a) * 44;
    const y1 = 33 + Math.sin(a) * 21;
    const x2 = x1 + Math.cos(a) * 6;
    const y2 = y1 + Math.sin(a) * 4.8;
    skCilia += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="var(--sim-series-3)" stroke-width="1.7" stroke-linecap="round"/>`;
  }
  return `<svg class="pv-svg" viewBox="0 0 144 64" role="img" aria-label="${esc(PANELS[3].aria)}">
    <rect x="2" y="2" width="140" height="60" rx="9" fill="var(--sim-bg-surface)" stroke="var(--sim-stroke)" stroke-width="1.5"/>
    ${skCilia}
    <path d="M28 33 C28 11 60 9 88 13 C112 16 118 28 116 33 C114 44 92 56 74 54 Q64 44 54 54 C36 57 28 49 28 33 Z"
      fill="color-mix(in oklab, var(--sim-glass) 45%, var(--sim-bg-surface))" stroke="var(--sim-label)" stroke-width="2"/>
    <ellipse cx="68" cy="29" rx="11" ry="7.5" fill="var(--sim-series-1)" stroke="var(--sim-label)" stroke-width="1.5"/>
    <circle cx="48" cy="35" r="4.8" fill="var(--sim-series-5)" fill-opacity="0.3" stroke="var(--sim-series-5)" stroke-width="2"/>
    <circle cx="90" cy="34" r="4.8" fill="var(--sim-series-5)" fill-opacity="0.3" stroke="var(--sim-series-5)" stroke-width="2"/>
    <circle cx="74" cy="43" r="4.3" fill="var(--sim-series-5)" fill-opacity="0.3" stroke="var(--sim-series-5)" stroke-width="2"/>
    <circle class="pv-ring pv-ring--sketch" cx="72" cy="33" r="20" fill="none" stroke="var(--sim-accent)" stroke-width="2.5" opacity="0"/>
  </svg>`;
}

const CSS = SIM_LOOK_DOM_CSS + `
.pv {
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding: 5px 7px;
  color: var(--sim-label);
  font-family: var(--sim-font);
  box-sizing: border-box;
}
.pv * { box-sizing: border-box; }
.pv-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 6px;
}
.pv-card {
  appearance: none;
  display: flex;
  flex-direction: column;
  gap: 3px;
  padding: 5px 6px;
  margin: 0;
  min-height: 44px;
  border-radius: var(--sim-radius-md);
  border: var(--sim-border);
  background: var(--sim-bg-surface);
  color: var(--sim-label);
  font: inherit;
  text-align: left;
  cursor: pointer;
  transition: border-color 0.35s ease, box-shadow 0.35s ease, opacity 0.35s ease, background-color 0.35s ease;
}
.pv-card:focus-visible {
  outline: 3px solid var(--sim-accent);
  outline-offset: 2px;
}
.pv-card[data-active="true"] {
  border-color: var(--sim-accent);
  box-shadow: 0 0 0 2px var(--sim-accent);
  background: color-mix(in oklab, var(--sim-accent) 10%, var(--sim-bg-surface));
}
.pv-card[data-active="false"] {
  opacity: 0.66;
}
.pv-card[data-linked="true"] {
  opacity: 1;
  border-color: var(--sim-stroke);
}
.pv-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 4px;
}
.pv-title {
  font-size: 14px;
  font-weight: 800;
  line-height: 1.15;
  color: var(--sim-label);
}
.pv-svg {
  display: block;
  width: 100%;
  height: auto;
}
.pv-tag {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 14px;
  font-weight: 700;
  line-height: 1.15;
  color: var(--sim-label);
}
.pv-card[data-active="false"]:not([data-linked="true"]) .pv-tag {
  color: var(--sim-label-muted);
}
.pv-dot {
  flex: none;
  width: 9px;
  height: 9px;
  border-radius: var(--sim-radius-pill);
}
.pv-legend {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 5px;
  padding: 4px 6px;
  border-radius: var(--sim-radius-sm);
  border: 1.5px solid var(--sim-stroke);
  background: var(--sim-bg-cell);
}
.pv-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 2px 7px;
  border-radius: var(--sim-radius-pill);
  border: 1.5px solid transparent;
  background: var(--sim-bg-surface);
  font-size: 14px;
  font-weight: 700;
  line-height: 1.15;
  color: var(--sim-label);
  transition: border-color 0.3s ease, opacity 0.3s ease, background-color 0.3s ease;
}
.pv-pill[data-lit="true"] {
  border-color: var(--sim-accent);
  background: color-mix(in oklab, var(--sim-accent) 18%, var(--sim-bg-surface));
}
.pv-pill[data-lit="false"] {
  opacity: 0.55;
}
@media (prefers-reduced-motion: reduce) {
  .pv-card, .pv-pill { transition: none; }
}
`;

export class ParameciumViewsScene extends DomSimulation {
  static WIDTH = 420;
  static HEIGHT = 355;
  static PORTRAIT_WIDTH = 340;
  static PORTRAIT_HEIGHT = 440;
  static FIT = true;
  static CONTINUOUS = false;
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static CONTROLS = [];
  static ARIA_LABEL = 'Four views of one single-celled protist (Paramecium): faint living light micrograph showing food vacuoles, flat 2D TEM cut-section showing nucleus, shaded 3D SEM exterior showing cilia, and a combined anatomical sketch.';

  async setup() {
    await super.setup();
    this._active = new Set(['light']);
    this._linked = new Set();
    this._animFrame = 0;
    this._uid = 1;

    const cardsHtml = PANELS.map((p) => `<button type="button" class="pv-card" data-act="pick" data-val="${p.id}" data-narr="${p.narr}" data-active="false" data-linked="false" aria-pressed="false">
      <span class="pv-head"><span class="pv-title">${esc(p.title)}</span></span>
      ${buildPanelSvg(p.id, this._uid)}
      <span class="pv-tag"><span class="pv-dot" style="background: var(--sim-series-${p.tone})"></span>${esc(p.chip)}</span>
    </button>`).join('');

    const legendHtml = LANDMARKS.map((lm) => `<span class="pv-pill" data-lm="${lm.id}" data-lit="false"><span class="pv-dot" style="background: var(--sim-series-${lm.tone})"></span>${esc(lm.label)}</span>`).join('');

    this.render({
      css: CSS,
      html: `<div class="pv">
        <div class="pv-grid">${cardsHtml}</div>
        <div class="pv-legend" aria-label="Matched landmarks">${legendHtml}</div>
      </div>`,
    });
    applyToneInks(this.root);

    this.root.addEventListener('click', (e) => {
      const btn = e.target?.closest?.('[data-act="pick"]');
      if (!btn) return;
      const val = btn.dataset.val;
      if (!PANELS.some((p) => p.id === val)) return;
      this._selectSingle(val);
    });

    this.onStep(this.stepIndex ?? 0);
  }

  refreshTheme() {
    super.refreshTheme?.();
    if (this.root) applyToneInks(this.root);
  }

  _selectSingle(id) {
    this._active = new Set([id]);
    this._linked = id === 'sketch' ? new Set(['light', 'tem', 'sem']) : new Set();
    this._paint();
    this._runMotion(id === 'sketch' ? 'sketch' : (id === 'tem' || id === 'sem' ? 'em' : 'light'), 450);
  }

  onStep(stepIdx) {
    if (stepIdx === 0) {
      this._active = new Set(['light']);
      this._linked = new Set();
      this._paint();
      this._runMotion('light', 450);
    } else if (stepIdx === 1) {
      this._active = new Set(['tem', 'sem']);
      this._linked = new Set();
      this._paint();
      this._runMotion('em', 600);
    } else {
      this._active = new Set(['sketch']);
      this._linked = new Set(['light', 'tem', 'sem']);
      this._paint();
      this._runMotion('sketch', 500);
    }
  }

  _paint() {
    if (!this.root) return;
    const cards = this.root.querySelectorAll('.pv-card');
    cards.forEach((el) => {
      const id = el.dataset.val;
      const on = this._active.has(id);
      const lk = this._linked.has(id);
      el.setAttribute('data-active', on ? 'true' : 'false');
      el.setAttribute('data-linked', lk ? 'true' : 'false');
      el.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    const pills = this.root.querySelectorAll('.pv-pill');
    pills.forEach((el) => {
      const lm = LANDMARKS.find((item) => item.id === el.dataset.lm);
      const lit = !!lm && lm.panels.some((pid) => this._active.has(pid));
      el.setAttribute('data-lit', lit ? 'true' : 'false');
    });
    this.refit?.();
  }

  _cancelMotion() {
    if (this._animFrame && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(this._animFrame);
      this._animFrame = 0;
    }
  }

  _runMotion(kind, durMs) {
    this._cancelMotion();
    if (!this.root || reducedMotion() || typeof requestAnimationFrame !== 'function') return;

    const ringLight = this.root.querySelector('.pv-ring--light');
    const scanTem = this.root.querySelector('.pv-scan--tem');
    const scanSem = this.root.querySelector('.pv-scan--sem');
    const ringSketch = this.root.querySelector('.pv-ring--sketch');

    const resetAll = () => {
      if (ringLight) ringLight.setAttribute('opacity', '0');
      if (scanTem) scanTem.setAttribute('opacity', '0');
      if (scanSem) scanSem.setAttribute('opacity', '0');
      if (ringSketch) ringSketch.setAttribute('opacity', '0');
    };
    resetAll();

    let t0 = null;
    const frame = (ts) => {
      if (!this.root) { this._animFrame = 0; return; }
      if (t0 === null) t0 = ts;
      const p = Math.min(1, (ts - t0) / durMs);
      const u = easeOutCubic(p);
      const fade = Math.sin(p * Math.PI);

      if (kind === 'light' && ringLight) {
        ringLight.setAttribute('r', (11 + 14 * u).toFixed(1));
        ringLight.setAttribute('opacity', (0.75 * fade).toFixed(2));
      } else if (kind === 'em') {
        const sx = (4 + 120 * u).toFixed(1);
        if (scanTem && this._active.has('tem')) {
          scanTem.setAttribute('x', sx);
          scanTem.setAttribute('opacity', (0.38 * fade).toFixed(2));
        }
        if (scanSem && this._active.has('sem')) {
          scanSem.setAttribute('x', sx);
          scanSem.setAttribute('opacity', (0.38 * fade).toFixed(2));
        }
      } else if (kind === 'sketch' && ringSketch) {
        ringSketch.setAttribute('r', (14 + 18 * u).toFixed(1));
        ringSketch.setAttribute('opacity', (0.72 * fade).toFixed(2));
      }

      if (p < 1) {
        this._animFrame = requestAnimationFrame(frame);
      } else {
        resetAll();
        this._animFrame = 0;
      }
    };
    this._animFrame = requestAnimationFrame(frame);
  }

  testState() {
    const activeList = [...this._active].sort();
    return {
      step: this.stepIndex,
      active: activeList,
      linked: [...this._linked].sort(),
      landmarks: LANDMARKS.map((l) => l.label),
    };
  }

  destroy() {
    this._cancelMotion();
    super.destroy();
  }
}
