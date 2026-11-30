// PseudoArrowGameScene.js - Four frames, one rule (blk-l04-s08, mini-game@1).
// Illustrated DOM/SVG challenge board: two bus cards and two lift cards, each with a
// chunky Quill vehicle, passenger, motion chevrons, and a strictly proportional dashed
// pseudo-force arrow (0.18 px/N) whose arrowhead strictly matches dir (back <, front >,
// up ^, down v) and animates smoothly over 0.25 s via single-clock rAF timestamps.
// Desktop: compact 2x2 grid (WIDTH = 700, HEIGHT = 480). Phone: 4-tab pager (PORTRAIT_HEIGHT = 426).
import { DomSimulation } from 'simulations/base/DomSimulation.js';
import { withChallenge } from 'simulations/base/ChallengeMode.js';
import { SIM_LOOK_DOM_CSS, applyToneInks, burst } from 'simulations/base/kit/SimLookDom.js';

const SQ = '\u00b2';
const PX_PER_N = 0.18;       // strictly proportional: 100 N = 18 px, 250 N = 45 px
const ANIM_MS = 250;         // smooth 0.25 s arrow length/direction transition

const CARDS = [
  {
    id: 'c1',
    tab: 'Bus 1',
    kind: 'bus',
    travel: 'right',
    title: 'Bus pulling away',
    mass: 60,
    given: `60 kg \u2022 Forward, speeding up at 2 m/s${SQ}`,
    chips: [['back', 'Toward back'], ['front', 'Toward front']],
    dir: 'back',
    mag: 120,
  },
  {
    id: 'c2',
    tab: 'Bus 2',
    kind: 'bus',
    travel: 'right',
    title: 'Bus braking hard',
    mass: 60,
    given: `60 kg \u2022 Forward, slowing down at 3 m/s${SQ}`,
    chips: [['back', 'Toward back'], ['front', 'Toward front']],
    dir: 'front',
    mag: 180,
  },
  {
    id: 'c3',
    tab: 'Lift 1',
    kind: 'lift',
    travel: 'up',
    title: 'Lift climbing faster',
    mass: 50,
    given: `50 kg \u2022 Upward, speeding up at 2 m/s${SQ}`,
    chips: [['up', 'Upward'], ['down', 'Downward']],
    dir: 'down',
    mag: 100,
  },
  {
    id: 'c4',
    tab: 'Lift 2',
    kind: 'lift',
    travel: 'down',
    title: 'Lift slowing near ground',
    mass: 50,
    given: `50 kg \u2022 Downward, slowing down at 4 m/s${SQ}`,
    chips: [['up', 'Upward'], ['down', 'Downward']],
    dir: 'down',
    mag: 200,
  },
];

const DIR_UNIT = {
  back:  { x: -1, y: 0 },
  front: { x:  1, y: 0 },
  up:    { x:  0, y: -1 },
  down:  { x:  0, y: 1 },
};

const ORIGIN = {
  bus:  { x: 132, y: 54 },
  lift: { x: 130, y: 56 },
};

function targetVec(dir, mag) {
  const u = DIR_UNIT[dir];
  if (!u || mag <= 0) return { vx: 0, vy: 0 };
  const len = mag * PX_PER_N;
  return { vx: u.x * len, vy: u.y * len };
}

/** Exact oriented dashed pseudo-force arrow SVG markup from origin (ox, oy) along (vx, vy). */
function arrowMarkup(ox, oy, vx, vy) {
  const len = Math.hypot(vx, vy);
  if (len < 1.5) {
    return `<circle class="pg-dot" cx="${ox}" cy="${oy}" r="4.5"/>`;
  }
  const ux = vx / len;
  const uy = vy / len;
  const nx = -uy;
  const ny = ux;
  const tx = ox + vx;
  const ty = oy + vy;
  const hl = Math.min(11, Math.max(5.5, len * 0.42));
  const hw = Math.min(7.5, Math.max(4.2, len * 0.3));
  const bx = tx - ux * hl;
  const by = ty - uy * hl;
  const sx = tx - ux * (hl * 0.85);
  const sy = ty - uy * (hl * 0.85);
  const p1 = `${tx.toFixed(1)},${ty.toFixed(1)}`;
  const p2 = `${(bx + nx * hw).toFixed(1)},${(by + ny * hw).toFixed(1)}`;
  const p3 = `${(bx - nx * hw).toFixed(1)},${(by - ny * hw).toFixed(1)}`;
  return `<line class="pg-glow" x1="${ox}" y1="${oy}" x2="${tx.toFixed(1)}" y2="${ty.toFixed(1)}"/>
    <line class="pg-line" x1="${ox}" y1="${oy}" x2="${sx.toFixed(1)}" y2="${sy.toFixed(1)}"/>
    <circle class="pg-dot" cx="${ox}" cy="${oy}" r="3.5"/>
    <polygon class="pg-head" points="${p1} ${p2} ${p3}"/>`;
}

/** Mini Quill bus or lift cutaway with chunky rounded passenger + subtle motion chevrons. */
function cardSvg(rc, idx) {
  const o = ORIGIN[rc.kind];
  if (rc.kind === 'bus') {
    return `<svg class="pg-scene" viewBox="0 0 264 106" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${rc.title} illustration">
      <rect class="pg-road" x="8" y="88" width="248" height="10" rx="5"/>
      <rect class="pg-bus-body" x="28" y="18" width="198" height="62" rx="14"/>
      <rect class="pg-bus-shade" x="30" y="64" width="194" height="14" rx="6"/>
      <rect class="pg-bus-win" x="44" y="26" width="144" height="44" rx="8"/>
      <path class="pg-bus-front" d="M196 26 h16 a6 6 0 0 1 6 6 v24 a4 4 0 0 1 -4 4 h-18 z"/>
      <circle class="pg-headlight" cx="222" cy="68" r="4"/>
      <line class="pg-pole" x1="118" y1="26" x2="118" y2="70"/>
      <g class="pg-person">
        <circle class="pg-skin" cx="132" cy="39" r="7"/>
        <path class="pg-hair" d="M125 38 a7 7 0 0 1 14 0 v-2 a7 7 0 0 0 -14 0 z"/>
        <rect class="pg-shirt" x="124" y="47" width="16" height="15" rx="6"/>
        <line class="pg-arm" x1="126" y1="51" x2="118" y2="48"/>
        <rect class="pg-pants" x="126" y="60" width="5" height="9" rx="2"/>
        <rect class="pg-pants" x="133" y="60" width="5" height="9" rx="2"/>
      </g>
      <circle class="pg-wheel" cx="72" cy="82" r="12"/>
      <circle class="pg-hub" cx="72" cy="82" r="5"/>
      <circle class="pg-wheel" cx="186" cy="82" r="12"/>
      <circle class="pg-hub" cx="186" cy="82" r="5"/>
      <g class="pg-chev" aria-hidden="true">
        <polyline points="234,36 242,43 234,50"/>
        <polyline points="244,36 252,43 244,50"/>
      </g>
      <g data-arrow-g="${idx}">${arrowMarkup(o.x, o.y, 0, 0)}</g>
    </svg>`;
  }
  const chev = rc.travel === 'up'
    ? `<polyline points="212,60 220,50 228,60"/><polyline points="212,48 220,38 228,48"/>`
    : `<polyline points="212,38 220,48 228,38"/><polyline points="212,50 220,60 228,50"/>`;
  return `<svg class="pg-scene" viewBox="0 0 264 106" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${rc.title} illustration">
    <rect class="pg-shaft" x="62" y="4" width="136" height="98" rx="8"/>
    <rect class="pg-rail" x="66" y="6" width="7" height="94" rx="3"/>
    <rect class="pg-rail" x="187" y="6" width="7" height="94" rx="3"/>
    <line class="pg-cable" x1="130" y1="4" x2="130" y2="20"/>
    <rect class="pg-car" x="80" y="20" width="100" height="72" rx="10"/>
    <rect class="pg-car-in" x="86" y="26" width="88" height="58" rx="6"/>
    <rect class="pg-scale" x="108" y="78" width="44" height="6" rx="3"/>
    <g class="pg-person">
      <circle class="pg-skin" cx="130" cy="40" r="7"/>
      <path class="pg-hair" d="M123 39 a7 7 0 0 1 14 0 v-2 a7 7 0 0 0 -14 0 z"/>
      <rect class="pg-shirt" x="122" y="48" width="16" height="18" rx="6"/>
      <rect class="pg-pants" x="124" y="64" width="5" height="14" rx="2"/>
      <rect class="pg-pants" x="131" y="64" width="5" height="14" rx="2"/>
    </g>
    <g class="pg-chev" aria-hidden="true">${chev}</g>
    <g data-arrow-g="${idx}">${arrowMarkup(o.x, o.y, 0, 0)}</g>
  </svg>`;
}

function cardHtml(rc, idx) {
  return `<article class="sim-card pg-card" data-card="${idx}" data-mark="" data-active="${idx === 0 ? '1' : '0'}">
    <div class="pg-card-top">
      <h2 class="pg-title">${rc.title}</h2>
      <span class="pg-mark" data-marktext="${idx}"></span>
    </div>
    <p class="pg-given">${rc.given}</p>
    <div class="pg-mid">
      <div class="pg-fig">${cardSvg(rc, idx)}</div>
      <div class="pg-ctrl">
        <div class="pg-chips">
          ${rc.chips.map(([val, label]) =>
            `<button class="pg-tap pg-btn pg-chip" type="button" data-chip="${idx}:${val}" aria-pressed="false">${label}</button>`
          ).join('')}
        </div>
        <div class="pg-dial">
          <label for="pg-m${idx}">Size</label>
          <input id="pg-m${idx}" type="range" min="0" max="250" step="10" value="0" aria-label="Pseudo force size on ${rc.title}, in newtons">
          <span class="pg-val" data-val="${idx}">0 N</span>
        </div>
      </div>
    </div>
  </article>`;
}

const CSS = SIM_LOOK_DOM_CSS + `
.pg-wrap {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 6px 8px;
  background: var(--sim-bg-surface);
  border-radius: var(--sim-radius-md);
}

/* Phone 4-tab pager: hidden on desktop, shown on portrait */
.pg-tabs {
  display: none;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 4px;
}
.pg-tab {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  min-height: 44px;
  padding: 4px 4px;
  font-size: var(--sim-text-sm);
  font-weight: 800;
  white-space: nowrap;
}
.pg-tab[aria-selected="true"] {
  border-color: var(--sim-accent);
  background: color-mix(in oklab, var(--sim-accent) 22%, var(--sim-bg-surface));
}
.pg-tab-dot {
  width: 7px;
  height: 7px;
  border-radius: var(--sim-radius-pill);
  background: var(--sim-stroke);
  flex: 0 0 auto;
}
.pg-tab[data-state="set"] .pg-tab-dot { background: var(--sim-accent); }
.pg-tab[data-state="ok"] .pg-tab-dot { background: var(--sim-good); }
.pg-tab[data-state="miss"] .pg-tab-dot { background: var(--sim-warning); }

.pg-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}
.pg-card {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 7px 9px;
}
.pg-card[data-mark="ok"] {
  border-color: var(--sim-good);
  background: color-mix(in oklab, var(--sim-good) 11%, var(--sim-bg-surface));
}
.pg-card[data-mark="miss"] {
  border-color: var(--sim-warning);
  background: color-mix(in oklab, var(--sim-warning) 10%, var(--sim-bg-surface));
}
.pg-card-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--sim-space-1);
}
.pg-title {
  margin: 0;
  font-family: var(--sim-font-display);
  font-size: var(--sim-text-md);
  font-weight: 800;
  color: var(--sim-label);
  line-height: 1.15;
}
.pg-mark {
  font-size: var(--sim-text-md);
  font-weight: 800;
  white-space: nowrap;
}
.pg-card[data-mark="ok"] .pg-mark { color: var(--sim-good); }
.pg-card[data-mark="miss"] .pg-mark { color: var(--sim-warning); }
.pg-given {
  margin: 0;
  font-size: var(--sim-text-md);
  font-weight: 700;
  line-height: 1.2;
  color: var(--sim-label-muted);
}
.pg-mid {
  display: grid;
  grid-template-columns: 122px minmax(0, 1fr);
  gap: 8px;
  align-items: center;
}
.pg-ctrl {
  display: flex;
  flex-direction: column;
  gap: 5px;
  min-width: 0;
}
.pg-fig {
  border-radius: var(--sim-radius-sm);
  background: var(--sim-bg-cell);
  border: 2px solid color-mix(in oklab, var(--sim-stroke) 65%, var(--sim-bg-surface));
  padding: 2px;
}
.pg-scene {
  display: block;
  width: 100%;
  height: 74px;
}

/* Inline SVG illustration tokens (light & dark safe) */
.pg-road { fill: color-mix(in oklab, var(--sim-stroke) 60%, var(--sim-bg-deep)); }
.pg-bus-body { fill: var(--sim-series-6); stroke: color-mix(in oklab, var(--sim-series-6) 55%, var(--sim-bg-deep)); stroke-width: 2.5; }
.pg-bus-shade { fill: color-mix(in oklab, var(--sim-series-6) 76%, var(--sim-bg-deep)); }
.pg-bus-win { fill: var(--sim-bg-surface); stroke: var(--sim-stroke); stroke-width: 2; }
.pg-bus-front { fill: color-mix(in oklab, var(--sim-series-1) 35%, var(--sim-bg-surface)); stroke: var(--sim-stroke); stroke-width: 2; }
.pg-headlight { fill: var(--sim-warning); stroke: var(--sim-stroke); stroke-width: 1.5; }
.pg-pole { stroke: var(--sim-warning); stroke-width: 3; stroke-linecap: round; }
.pg-wheel { fill: color-mix(in oklab, var(--sim-label) 75%, var(--sim-bg-deep)); stroke: var(--sim-stroke); stroke-width: 2; }
.pg-hub { fill: var(--sim-bg-surface); }
.pg-shaft { fill: color-mix(in oklab, var(--sim-stroke) 22%, var(--sim-bg-surface)); stroke: var(--sim-stroke); stroke-width: 2; }
.pg-rail { fill: color-mix(in oklab, var(--sim-stroke) 70%, var(--sim-bg-surface)); }
.pg-cable { stroke: var(--sim-label-muted); stroke-width: 3; }
.pg-car { fill: var(--sim-series-1); stroke: color-mix(in oklab, var(--sim-series-1) 55%, var(--sim-bg-deep)); stroke-width: 2.5; }
.pg-car-in { fill: var(--sim-bg-surface); stroke: var(--sim-stroke); stroke-width: 1.5; }
.pg-scale { fill: var(--sim-series-3); stroke: var(--sim-stroke); stroke-width: 1.5; }
.pg-skin { fill: color-mix(in oklab, var(--sim-warning) 48%, var(--sim-bg-surface)); stroke: var(--sim-stroke); stroke-width: 1.5; }
.pg-hair { fill: color-mix(in oklab, var(--sim-label) 80%, var(--sim-bg-deep)); }
.pg-shirt { fill: var(--sim-series-7); stroke: var(--sim-stroke); stroke-width: 1.5; }
.pg-arm { stroke: var(--sim-series-7); stroke-width: 3.5; stroke-linecap: round; }
.pg-pants { fill: var(--sim-series-5); stroke: var(--sim-stroke); stroke-width: 1.2; }
.pg-chev { fill: none; stroke: var(--sim-label-muted); stroke-width: 2.8; stroke-linecap: round; stroke-linejoin: round; }

/* Dashed glowing pseudo-force arrow */
.pg-glow { stroke: color-mix(in oklab, var(--sim-warning) 50%, var(--sim-error)); stroke-opacity: 0.3; stroke-width: 11; stroke-linecap: round; }
.pg-line { stroke: color-mix(in oklab, var(--sim-warning) 45%, var(--sim-error)); stroke-width: 4.2; stroke-linecap: round; stroke-dasharray: 6 4.5; }
.pg-head, .pg-dot { fill: color-mix(in oklab, var(--sim-warning) 45%, var(--sim-error)); stroke: var(--sim-bg-surface); stroke-width: 1.2; stroke-linejoin: round; }

/* Buttons: crisp theme surface, border, ink, lip shadow, >= 44 px target */
.pg-tap {
  min-height: 44px;
  cursor: pointer;
  user-select: none;
  touch-action: manipulation;
  font-family: var(--sim-font);
  color: var(--sim-label);
  box-shadow: 0 var(--sim-lift) 0 color-mix(in oklab, var(--sim-stroke) 72%, var(--sim-bg-deep));
  transition: border-color 140ms ease, background 140ms ease;
}
.pg-btn {
  background: var(--sim-surface-raised, var(--sim-bg-surface));
  border: var(--sim-border);
  border-radius: var(--sim-radius-md);
  font-size: var(--sim-text-md);
  font-weight: 800;
  padding: 4px 6px;
}
.pg-tap:focus-visible {
  outline: 3px solid var(--sim-accent);
  outline-offset: 2px;
}
.pg-chips {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 5px;
}
.pg-chip {
  width: 100%;
  text-align: center;
  white-space: nowrap;
  padding: 4px 4px;
}
.pg-chip[aria-pressed="true"] {
  border-color: var(--sim-accent);
  background: color-mix(in oklab, var(--sim-accent) 22%, var(--sim-bg-surface));
}
.pg-dial {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  gap: 6px;
  align-items: center;
}
.pg-dial label {
  font-size: var(--sim-text-md);
  font-weight: 800;
  color: var(--sim-label-muted);
}
.pg-dial input[type="range"] {
  width: 100%;
  min-width: 0;
  min-height: 28px;
}
.pg-val {
  min-width: 60px;
  text-align: center;
  padding: 2px 8px;
  border-radius: var(--sim-radius-pill);
  background: var(--sim-bg-cell);
  border: 2px solid var(--sim-stroke);
  color: var(--sim-label);
  font-family: var(--sim-font-numeral);
  font-size: var(--sim-text-md);
  font-weight: 800;
  font-variant-numeric: tabular-nums;
}
.pg-foot {
  display: flex;
  align-items: center;
  flex-wrap: nowrap;
  gap: 8px;
  padding-top: 2px;
}
.pg-check {
  min-width: 140px;
  border-color: var(--sim-accent);
  background: var(--sim-accent);
  color: var(--sim-ink-on-accent, var(--sim-bg-deep));
  font-size: var(--sim-text-md);
  box-shadow: 0 var(--sim-lift) 0 color-mix(in oklab, var(--sim-accent) 55%, var(--sim-bg-deep));
}
.pg-reset {
  min-width: 92px;
  font-size: var(--sim-text-md);
}
.pg-status {
  font-size: var(--sim-text-md);
  font-weight: 800;
  color: var(--sim-label-muted);
}
.pg-status[data-tone="ok"] { color: var(--sim-good); }
.pg-status[data-tone="miss"] { color: var(--sim-warning); }

/* Phone portrait 4-tab card pager (PORTRAIT_HEIGHT <= 460, zero fold clipping) */
.sim-dom-root--portrait .pg-wrap {
  padding: 6px;
  gap: 6px;
}
.sim-dom-root--portrait .pg-tabs {
  display: grid;
}
.sim-dom-root--portrait .pg-grid {
  grid-template-columns: minmax(0, 1fr);
}
.sim-dom-root--portrait .pg-card {
  padding: 8px 10px;
  gap: 6px;
}
.sim-dom-root--portrait .pg-card[data-active="0"] {
  display: none;
}
.sim-dom-root--portrait .pg-mid {
  grid-template-columns: minmax(0, 1fr);
  gap: 6px;
}
.sim-dom-root--portrait .pg-scene {
  height: 92px;
}
.sim-dom-root--portrait .pg-chips {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 6px;
}
.sim-dom-root--portrait .pg-foot {
  justify-content: space-between;
  flex-wrap: wrap;
}
.sim-dom-root--portrait .pg-tab {
  font-size: var(--sim-text-sm);
}
.sim-dom-root--portrait .pg-given,
.sim-dom-root--portrait .pg-chip,
.sim-dom-root--portrait .pg-status {
  font-size: var(--sim-text-sm);
}
.sim-dom-root--portrait .pg-check {
  flex: 1 1 130px;
}
.sim-dom-root--portrait .pg-reset {
  flex: 0 1 92px;
}
`;

export class PseudoArrowGameScene extends withChallenge(DomSimulation) {
  static WIDTH = 800;
  static HEIGHT = 412;
  static PORTRAIT_WIDTH = 360;
  static PORTRAIT_HEIGHT = 456;
  static SETTING = 'none';
  static SELF_CHECKING = true;
  static CONTROLS = [];
  static ARIA_LABEL =
    'Four illustrated bus and lift situation cards. For each card, pick the pseudo-force arrow direction and size, then check all four cards together.';
  static OBJECTIVE = {
    prompt: {
      en: 'Set the direction and size of the pseudo-force arrow on both bus cards and both lift cards, and get all four right at the same time.',
    },
  };
  static SCORING = { mode: 'accuracy' };

  async setup() {
    this._dir = CARDS.map(() => null);
    this._mag = CARDS.map(() => 0);
    this._marks = CARDS.map(() => '');
    this._activeTab = 0;
    this._won = false;
    this._celebrated = false;
    this._msg = '';
    this._msgTone = '';
    this._curVec = CARDS.map(() => ({ vx: 0, vy: 0 }));
    this._anims = CARDS.map(() => null);
    this._animHandle = 0;

    await super.setup();
    this.render({
      css: CSS,
      html: `<div class="pg-wrap">
        <div class="pg-tabs" role="tablist" aria-label="Choose a card">
          ${CARDS.map((rc, i) =>
            `<button class="pg-tap pg-btn pg-tab" type="button" role="tab" data-tab="${i}" data-state="" aria-selected="${i === 0 ? 'true' : 'false'}"><span class="pg-tab-dot" aria-hidden="true"></span><span>${rc.tab}</span></button>`
          ).join('')}
        </div>
        <div class="pg-grid">${CARDS.map(cardHtml).join('')}</div>
        <div class="pg-foot">
          <button class="pg-tap pg-btn pg-check" type="button" data-check>Check all four</button>
          <button class="pg-tap pg-btn pg-reset" type="button" data-reset>Reset</button>
          <span class="pg-status" data-status aria-live="polite"></span>
        </div>
      </div>`,
    });
    applyToneInks(this.root);

    const q = (s) => this.root?.querySelector(s);
    const qa = (s) => [...(this.root?.querySelectorAll?.(s) ?? [])];
    this._board = q('.pg-grid');
    this._status = q('[data-status]');
    this._cards = CARDS.map((_rc, i) => q(`[data-card="${i}"]`));
    this._arrowGs = CARDS.map((_rc, i) => q(`[data-arrow-g="${i}"]`));
    this._vals = CARDS.map((_rc, i) => q(`[data-val="${i}"]`));
    this._markText = CARDS.map((_rc, i) => q(`[data-marktext="${i}"]`));
    this._dials = CARDS.map((_rc, i) => q(`#pg-m${i}`));
    this._chips = qa('[data-chip]');
    this._tabs = qa('[data-tab]');

    for (const tab of this._tabs) {
      tab.addEventListener('click', () => this._selectTab(Number(tab.dataset.tab)));
    }
    for (const chip of this._chips) {
      chip.addEventListener('click', () => {
        const [idxStr, dir] = String(chip.dataset.chip).split(':');
        this._pick(Number(idxStr), dir);
      });
    }
    CARDS.forEach((_rc, i) => {
      this._dials[i]?.addEventListener('input', () => this._setMag(i, Number(this._dials[i].value)));
    });
    q('[data-check]')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this._grade();
    });
    q('[data-reset]')?.addEventListener('click', () => this.resetChallenge());

    this._paintAll(true);
  }

  refreshTheme() {
    super.refreshTheme?.();
    if (this.root) applyToneInks(this.root);
  }

  _selectTab(idx) {
    if (idx < 0 || idx >= CARDS.length) return;
    this._activeTab = idx;
    this._tabs.forEach((t, i) => t.setAttribute('aria-selected', String(i === idx)));
    this._cards.forEach((el, i) => { if (el) el.dataset.active = i === idx ? '1' : '0'; });
  }

  _pick(i, dir) {
    this._dir[i] = this._dir[i] === dir ? null : dir;
    this._retire(i);
    this._animateArrowTo(i);
    this._paintCard(i);
    this._paintBoard();
  }

  _setMag(i, value) {
    const v = Number.isFinite(value) ? Math.max(0, Math.min(250, Math.round(value / 10) * 10)) : 0;
    this._mag[i] = v;
    this._retire(i);
    this._animateArrowTo(i);
    this._paintCard(i);
    this._paintBoard();
  }

  _retire(i) {
    this._marks[i] = '';
    this._won = false;
    this._msg = '';
    this._msgTone = '';
  }

  _right(i) {
    return this._dir[i] === CARDS[i].dir && this._mag[i] === CARDS[i].mag;
  }

  _animateArrowTo(i, instant = false) {
    const dest = targetVec(this._dir[i], this._mag[i]);
    const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (instant || reduce || typeof requestAnimationFrame !== 'function') {
      this._anims[i] = null;
      this._curVec[i] = dest;
      this._drawArrow(i);
      return;
    }
    this._anims[i] = {
      fromVx: this._curVec[i].vx,
      fromVy: this._curVec[i].vy,
      toVx: dest.vx,
      toVy: dest.vy,
      t0: null,
    };
    this._kickAnim();
  }

  _kickAnim() {
    if (this._animHandle || typeof requestAnimationFrame !== 'function') return;
    const step = (now) => {
      this._animHandle = 0;
      if (!this.root) return;
      let any = false;
      for (let i = 0; i < CARDS.length; i++) {
        const an = this._anims[i];
        if (!an) continue;
        if (an.t0 === null) an.t0 = now;
        const u = Math.min(1, Math.max(0, (now - an.t0) / ANIM_MS));
        const k = 1 - (1 - u) ** 3;
        this._curVec[i] = {
          vx: an.fromVx + (an.toVx - an.fromVx) * k,
          vy: an.fromVy + (an.toVy - an.fromVy) * k,
        };
        this._drawArrow(i);
        if (u < 1) any = true;
        else this._anims[i] = null;
      }
      if (any) this._animHandle = requestAnimationFrame(step);
    };
    this._animHandle = requestAnimationFrame(step);
  }

  _drawArrow(i) {
    const g = this._arrowGs?.[i];
    if (!g) return;
    const o = ORIGIN[CARDS[i].kind];
    const v = this._curVec[i];
    g.innerHTML = arrowMarkup(o.x, o.y, v.vx, v.vy);
  }

  busy() {
    return this._anims.some(Boolean);
  }

  _paintCard(i) {
    const dir = this._dir[i];
    const mag = this._mag[i];
    if (this._vals?.[i]) this._vals[i].textContent = `${mag} N`;
    if (this._dials?.[i]) this._dials[i].value = String(mag);
    for (const chip of this._chips) {
      const [idxStr, val] = String(chip.dataset.chip).split(':');
      if (Number(idxStr) === i) chip.setAttribute('aria-pressed', String(dir === val));
    }
    const card = this._cards?.[i];
    if (card) card.dataset.mark = this._marks[i];
    if (this._markText?.[i]) {
      this._markText[i].textContent = this._marks[i] === 'ok' ? 'Matches' : this._marks[i] === 'miss' ? 'Re-check' : '';
    }
    const tab = this._tabs?.[i];
    if (tab) {
      tab.dataset.state = this._marks[i] || (dir && mag > 0 ? 'set' : '');
    }
  }

  _paintAll(instant = false) {
    CARDS.forEach((_rc, i) => {
      this._animateArrowTo(i, instant);
      this._paintCard(i);
    });
    this._paintBoard();
  }

  _paintBoard() {
    if (!this._status) return;
    this._status.textContent = this._msg;
    this._status.dataset.tone = this._msgTone;
  }

  celebrate() {
    if (this._celebrated || !this._board) return;
    this._celebrated = true;
    burst(this._board, 0, { el: this._status, key: 'solved' });
  }

  _grade() {
    const ready = CARDS.every((_rc, i) => this._dir[i] && this._mag[i] > 0);
    let okCount = 0;
    CARDS.forEach((_rc, i) => {
      const ok = this._right(i);
      this._marks[i] = ok ? 'ok' : 'miss';
      if (ok) okCount += 1;
    });
    if (okCount === CARDS.length) {
      this._won = true;
      this._msg = 'All four match!';
      this._msgTone = 'ok';
      this._paintAll(true);
      this.celebrate();
      this.requestCheck?.();
      return;
    }
    this._won = false;
    this._msg = ready
      ? `${okCount} of 4 match \u2014 re-check the amber cards.`
      : 'Pick a direction and size above 0 N on all four cards.';
    this._msgTone = 'miss';
    this._paintAll(true);
    if (ready) this.requestCheck?.();
  }

  checkObjective() {
    const ready = CARDS.every((_rc, i) => this._dir[i] && this._mag[i] > 0);
    if (!ready) return null;
    const ok = CARDS.every((_rc, i) => this._right(i));
    return {
      ok,
      hint: ok
        ? 'Every arrow matches m \u00d7 a opposite to the frame acceleration.'
        : 'Check the acceleration direction and m \u00d7 a on the marked cards.',
    };
  }

  resetChallenge() {
    super.resetChallenge();
    this._dir = CARDS.map(() => null);
    this._mag = CARDS.map(() => 0);
    this._marks = CARDS.map(() => '');
    this._won = false;
    this._celebrated = false;
    this._msg = '';
    this._msgTone = '';
    this._selectTab(0);
    this._paintAll(true);
  }

  testState() {
    return {
      titles: CARDS.map((rc) => rc.title),
      dirs: this._dir.slice(),
      mags: this._mag.slice(),
      marks: this._marks.slice(),
      activeTab: this._activeTab,
      won: this._won,
      celebrated: this._celebrated,
    };
  }

  destroy() {
    if (this._animHandle && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(this._animHandle);
    }
    this._animHandle = 0;
    this._anims = [];
    this._board = null;
    this._status = null;
    this._cards = null;
    this._arrowGs = null;
    this._vals = null;
    this._markText = null;
    this._dials = null;
    this._chips = null;
    this._tabs = null;
    super.destroy();
  }
}
