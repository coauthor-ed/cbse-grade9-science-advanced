// OneIdeaScene.js - L08 s08 whole-chapter synthesis (DOM scene kit, withBeats(DomSimulation)).
// 3 horizontal sim-card pillars (stack cleanly in 390 portrait) uniting the chapter's real shared
// habit: pick the key point (Origin & frame, Gravity centre, Turning pivot), then track vectors
// and forces measured from it. D07 accurate: zero "force x distance" overreach, zero duplicate
// beat/card titles. Focus IDs: card-frame, card-centre, card-pivot, chapter-strip.
import { DomSimulation } from 'simulations/base/DomSimulation.js';
import { withBeats } from 'simulations/base/DomBeats.js';
import { SIM_LOOK_DOM_CSS } from 'simulations/base/kit/SimLookDom.js';

const W = 560;
const H = 296;
const PORTRAIT_W = 348;
const PORTRAIT_H = 368;

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }], // Beat 0: Origin & frame active; Cards 2-3 dimmed; strip hidden
  [{ idx: 1, dwellMs: null }], // Beat 1: Card 1 done; Gravity centre active; Card 3 dimmed; strip hidden
  [{ idx: 2, dwellMs: null }], // Beat 2: Cards 1-2 done; Turning pivot active; synthesis strip visible
];

const CARDS = [
  {
    id: 'frame',
    narr: 'card-frame',
    title: 'Origin & frame',
    tag: 'Motion & frames',
  },
  {
    id: 'centre',
    narr: 'card-centre',
    title: 'Gravity centre',
    tag: 'Orbits & gravity',
  },
  {
    id: 'pivot',
    narr: 'card-pivot',
    title: 'Turning pivot',
    tag: 'Turning forces',
  },
];

const STRIP_TEXT = 'Name the key point \u00b7 Track the vectors and forces';

// Inline SVG motifs styled strictly with --sim-* tokens (viewBox 128 x 76).
const MOTIFS = {
  frame: `<svg class="oi-svg" viewBox="0 0 128 76" aria-hidden="true">
    <line class="oi-axis" x1="24" y1="50" x2="116" y2="50"/>
    <line class="oi-axis" x1="28" y1="54" x2="28" y2="10"/>
    <line class="oi-vec-acc" x1="28" y1="50" x2="90" y2="22"/>
    <polygon class="oi-head-acc" points="97,18 85,18 90,27"/>
    <line class="oi-vec-vel" x1="60" y1="36" x2="108" y2="36"/>
    <polygon class="oi-head-vel" points="116,36 105,31 105,41"/>
    <circle class="oi-dot" cx="28" cy="50" r="5.5"/>
    <text class="oi-lab" x="4" y="72">O</text>
  </svg>`,
  centre: `<svg class="oi-svg" viewBox="0 0 128 76" aria-hidden="true">
    <circle class="oi-ring" cx="60" cy="38" r="29"/>
    <line class="oi-vec-acc" x1="12" y1="38" x2="39" y2="38"/>
    <polygon class="oi-head-acc" points="46,38 36,33 36,43"/>
    <line class="oi-vec-acc" x1="108" y1="38" x2="81" y2="38"/>
    <polygon class="oi-head-acc" points="74,38 84,33 84,43"/>
    <line class="oi-vec-vel" x1="60" y1="38" x2="82" y2="18"/>
    <circle class="oi-dot" cx="60" cy="38" r="7"/>
    <text class="oi-lab" x="90" y="24">R</text>
  </svg>`,
  pivot: `<svg class="oi-svg" viewBox="0 0 128 76" aria-hidden="true">
    <line class="oi-beam" x1="18" y1="38" x2="100" y2="38"/>
    <path class="oi-arc" d="M 100 38 A 18 18 0 0 1 88 54"/>
    <line class="oi-vec-acc" x1="88" y1="38" x2="88" y2="62"/>
    <polygon class="oi-head-acc" points="88,71 82,60 94,60"/>
    <circle class="oi-dot" cx="18" cy="38" r="6.5"/>
    <text class="oi-lab" x="48" y="28">d</text>
    <text class="oi-lab" x="104" y="62">\u03b8</text>
  </svg>`,
};

const CHECK_SVG = `<svg class="oi-chk-svg" viewBox="0 0 16 16" aria-hidden="true">
  <path d="M3.2 8.4 L6.6 11.8 L12.8 4.4" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

const CSS = SIM_LOOK_DOM_CSS + `
.oi-wrap {
  display: flex;
  flex-direction: column;
  gap: var(--sim-space-3);
  padding: var(--sim-space-2);
}
.oi-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--sim-space-3);
  align-items: stretch;
}
.oi-card {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-start;
  gap: var(--sim-space-2);
  padding: var(--sim-space-3) var(--sim-space-2);
  min-height: 184px;
  font: inherit;
  color: var(--sim-label);
  text-align: center;
  cursor: pointer;
  transition: transform 0.4s ease, opacity 0.4s ease, border-color 0.4s ease, background 0.4s ease, box-shadow 0.4s ease;
}
.oi-card:focus-visible {
  outline: 3px solid var(--sim-accent);
  outline-offset: 2px;
}
.oi-card[data-state="dim"] {
  opacity: 0.46;
  background: var(--sim-bg-cell);
  border-style: dashed;
}
.oi-card[data-state="dim"]:hover {
  opacity: 0.78;
}
.oi-card[data-state="done"] {
  opacity: 0.94;
  border-color: var(--sim-good);
  background: color-mix(in oklab, var(--sim-good) 10%, var(--sim-bg-surface));
}
.oi-card[data-state="active"] {
  opacity: 1;
  transform: translateY(-3px);
  border-color: var(--sim-accent);
  background: color-mix(in oklab, var(--sim-accent) 14%, var(--sim-bg-surface));
  box-shadow: 0 var(--sim-lift) 0 var(--sim-accent);
}
.oi-card[data-inspected="true"] {
  opacity: 1;
  border-style: solid;
  border-color: var(--sim-accent);
  background: color-mix(in oklab, var(--sim-accent) 16%, var(--sim-bg-surface));
}
.oi-head {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--sim-space-1);
  width: 100%;
}
.oi-title {
  font-family: var(--sim-font-display);
  font-size: var(--sim-text-md);
  font-weight: 800;
  color: var(--sim-label);
  line-height: 1.2;
}
.oi-done {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  border-radius: var(--sim-radius-pill);
  background: var(--sim-good);
  color: var(--sim-bg-surface);
  flex-shrink: 0;
}
.oi-done[hidden] {
  display: none;
}
.oi-chk-svg {
  width: 14px;
  height: 14px;
}
.oi-tag {
  font-size: var(--sim-text-sm);
  font-weight: 700;
  line-height: 1.2;
  padding: 4px 10px;
}
.oi-motif {
  width: 100%;
  max-width: 136px;
  margin-top: auto;
  display: flex;
  align-items: center;
  justify-content: center;
}
.oi-svg {
  width: 100%;
  height: auto;
  display: block;
}
.oi-axis {
  stroke: var(--sim-label-muted);
  stroke-width: 2.2;
  stroke-linecap: round;
}
.oi-ring {
  fill: none;
  stroke: var(--sim-label-muted);
  stroke-width: 2.2;
  stroke-dasharray: 5 4;
}
.oi-beam {
  stroke: var(--sim-label);
  stroke-width: 5;
  stroke-linecap: round;
}
.oi-arc {
  fill: none;
  stroke: var(--sim-series-2);
  stroke-width: 2.5;
}
.oi-vec-acc {
  stroke: var(--sim-accent);
  stroke-width: 3;
  stroke-linecap: round;
}
.oi-head-acc {
  fill: var(--sim-accent);
}
.oi-vec-vel {
  stroke: var(--sim-series-7);
  stroke-width: 2.6;
  stroke-linecap: round;
}
.oi-head-vel {
  fill: var(--sim-series-7);
}
.oi-dot {
  fill: var(--sim-accent);
  stroke: var(--sim-label);
  stroke-width: 2;
}
.oi-lab {
  font-family: var(--sim-font-display);
  font-size: 22px;
  font-weight: 800;
  fill: var(--sim-label);
}
.oi-strip {
  display: flex;
  align-items: center;
  justify-content: center;
  text-align: center;
  padding: var(--sim-space-3) var(--sim-space-4);
  border-color: var(--sim-accent);
  background: color-mix(in oklab, var(--sim-accent) 16%, var(--sim-bg-surface));
  transition: opacity 0.4s ease, transform 0.4s ease;
}
.oi-strip[hidden] {
  display: none;
}
.oi-strip-text {
  font-family: var(--sim-font-display);
  font-size: var(--sim-text-md);
  font-weight: 800;
  color: var(--sim-label);
  line-height: 1.25;
}

/* Portrait (390 px phone): clean 1-column stack with horizontal card interior so all 3 + banner fit */
.sim-dom-root--portrait .oi-wrap {
  gap: var(--sim-space-2);
  padding: var(--sim-space-1);
}
.sim-dom-root--portrait .oi-grid {
  grid-template-columns: minmax(0, 1fr);
  gap: var(--sim-space-2);
}
.sim-dom-root--portrait .oi-card {
  flex-direction: row;
  align-items: center;
  text-align: left;
  min-height: 82px;
  padding: var(--sim-space-2) var(--sim-space-3);
  gap: var(--sim-space-3);
}
.sim-dom-root--portrait .oi-motif {
  width: 96px;
  max-width: 96px;
  margin-top: 0;
  flex-shrink: 0;
}
.sim-dom-root--portrait .oi-meta {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 6px;
  min-width: 0;
}
.sim-dom-root--portrait .oi-head {
  justify-content: flex-start;
}
.sim-dom-root--portrait .oi-strip {
  padding: var(--sim-space-2) var(--sim-space-3);
}
.sim-dom-root--portrait .oi-strip-text {
  font-size: var(--sim-text-sm);
}
`;

export class OneIdeaScene extends withBeats(DomSimulation) {
  static WIDTH = W;
  static HEIGHT = H;
  static PORTRAIT_WIDTH = PORTRAIT_W;
  static PORTRAIT_HEIGHT = PORTRAIT_H;
  static FIT = true;
  static SETTING = 'none';
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static CONTROLS = [];
  static ARIA_LABEL =
    'Three synthesis cards showing the chapter method across eight lessons: Origin and frame, Gravity centre, and Turning pivot, followed by the shared summary banner.';

  async setup() {
    this._inspected = null;
    this._cardEls = [];
    this._doneEls = [];
    this._stripEl = null;
    await super.setup();
    this.render({ css: CSS });
    this._build();
    this.onStep(this.stepIndex ?? 0);
  }

  _build() {
    const wrap = document.createElement('div');
    wrap.className = 'oi-wrap';
    this.root.appendChild(wrap);

    const grid = document.createElement('div');
    grid.className = 'oi-grid';
    wrap.appendChild(grid);

    for (let i = 0; i < CARDS.length; i++) {
      const item = CARDS[i];
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'sim-card oi-card';
      btn.setAttribute('data-card', item.id);
      btn.setAttribute('data-narr', item.narr);
      btn.setAttribute('aria-pressed', 'false');
      btn.setAttribute('aria-label', `${item.title}: ${item.tag}`);

      const motif = document.createElement('div');
      motif.className = 'oi-motif';
      motif.innerHTML = MOTIFS[item.id];

      const meta = document.createElement('div');
      meta.className = 'oi-meta';

      const head = document.createElement('div');
      head.className = 'oi-head';

      const title = document.createElement('span');
      title.className = 'oi-title';
      title.textContent = item.title;

      const done = document.createElement('span');
      done.className = 'oi-done';
      done.setAttribute('aria-label', 'Covered');
      done.hidden = true;
      done.innerHTML = CHECK_SVG;

      head.append(title, done);

      const tag = document.createElement('span');
      tag.className = 'sim-tag oi-tag';
      tag.textContent = item.tag;

      meta.append(head, tag);
      btn.append(motif, meta);

      btn.addEventListener('click', () => this._toggleInspect(item.id));
      grid.appendChild(btn);
      this._cardEls.push(btn);
      this._doneEls.push(done);
    }

    const strip = document.createElement('div');
    strip.className = 'sim-card sim-card--accent oi-strip';
    strip.setAttribute('data-narr', 'chapter-strip');
    strip.hidden = true;

    const stripText = document.createElement('span');
    stripText.className = 'oi-strip-text';
    stripText.textContent = STRIP_TEXT;
    strip.appendChild(stripText);

    wrap.appendChild(strip);
    this._stripEl = strip;
  }

  _toggleInspect(id) {
    this._inspected = this._inspected === id ? null : id;
    this._sync();
  }

  _sync() {
    const sIdx = this.stepIndex ?? 0;
    for (let i = 0; i < CARDS.length; i++) {
      const btn = this._cardEls[i];
      const done = this._doneEls[i];
      if (!btn) continue;
      const item = CARDS[i];
      const state = i < sIdx ? 'done' : (i === sIdx ? 'active' : 'dim');
      const inspected = this._inspected === item.id;
      btn.setAttribute('data-state', state);
      btn.setAttribute('data-inspected', String(inspected));
      btn.setAttribute('aria-pressed', String(inspected || state === 'active'));
      if (done) done.hidden = i >= sIdx;
    }
    if (this._stripEl) {
      this._stripEl.hidden = sIdx < 2;
    }
    this.refit?.();
  }

  onStep() {
    this._inspected = null;
    this._sync();
  }

  testState() {
    return {
      stepIndex: this.stepIndex ?? 0,
      cards: this._cardEls.length,
      states: this._cardEls.map((el) => el.getAttribute('data-state')),
      done: this._doneEls.map((el) => !el.hidden),
      inspected: this._inspected,
      stripVisible: !!(this._stripEl && !this._stripEl.hidden),
    };
  }

  destroy() {
    this._cardEls = [];
    this._doneEls = [];
    this._stripEl = null;
    super.destroy();
  }
}
