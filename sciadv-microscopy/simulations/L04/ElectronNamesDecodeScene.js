// ElectronNamesDecodeScene.js - L04 blk-l04-s04 (2 beats, compact right-pane DomSimulation, FIT = true).
// Decodes the three electron-microscopy Greek/Latin terms: transmission, scanning, ultramicrotome.
// Uses clean local token-pure microscopy SVG icons (ZERO marine animal icons).
// Beat 0 highlights transmission & scanning; Beat 1 advances focus to ultramicrotome with a 0.4 s transition.
import { DomSimulation } from 'simulations/base/DomSimulation.js';
import { SIM_LOOK_DOM_CSS, applyToneInks, burst } from 'simulations/base/kit/SimLookDom.js';
import { esc } from 'simulations/base/SimUi.js';

const BEAT_STEP_MAP = [0, 1].map((i) => [{ idx: i, dwellMs: null }]);

// SVG CSS-var helpers (zero #hex / rgb / rgba)
const SV = (n) => 'var(--sim-series-' + n + ')';
const dk = (col, k) => 'hsl(from ' + col + ' h s calc(l * ' + (1 - k) + '))';
const lt = (col, k) => 'hsl(from ' + col + ' h s calc(l + (100 - l) * ' + k + '))';
const al = (col, a) => 'hsl(from ' + col + ' h s l / ' + a + ')';

const TERMS = [
  {
    id: 'transmission',
    term: 'transmission',
    plain: 'Through a slice',
    badge: 'TEM',
    tone: 1,
    roots: [
      { part: 'trans', means: 'across' },
      { part: 'mission', means: 'a sending' },
    ],
    means: 'Electrons travel straight through an ultra-thin slice onto a screen.',
  },
  {
    id: 'scanning',
    term: 'scanning',
    plain: 'Sweep a surface',
    badge: 'SEM',
    tone: 2,
    roots: [
      { part: 'scan', means: 'sweep across' },
    ],
    means: 'A focused beam sweeps line by line over a coated 3D surface.',
  },
  {
    id: 'ultramicrotome',
    term: 'ultramicrotome',
    plain: 'Shave 50–90 nm',
    badge: 'Slicer',
    tone: 5,
    roots: [
      { part: 'ultra', means: 'extreme' },
      { part: 'micro', means: 'small' },
      { part: 'tome', means: 'a cut' },
    ],
    means: 'Precision glass-knife slicer shaving 50–90 nm TEM sections.',
  },
];

const TERM_BY_ID = Object.fromEntries(TERMS.map((t) => [t.id, t]));

/** Crisp token-pure microscopy SVG icon for each term (ZERO marine animals). */
function microscopyIconSvg(id, size = 50) {
  const vac = dk('var(--sim-waste)', 0.72);
  const rim = dk('var(--sim-waste)', 0.42);
  const beam = 'color-mix(in srgb, ' + SV(5) + ' 65%, var(--sim-electron))';
  const slice = 'color-mix(in srgb, ' + SV(2) + ' 60%, ' + SV(8) + ')';
  const screen = SV(3);
  const bounce = SV(2);
  const glass = 'var(--sim-glass)';

  if (id === 'transmission') {
    // Through-beam slice icon: vertical beam passing straight through an ultra-thin slice onto a green screen
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true">
      <rect x="3" y="3" width="58" height="58" rx="12" style="fill:${vac};stroke:${rim};stroke-width:2.5"/>
      <polygon points="29,9 35,9 36,31 44,50 20,50 28,31" style="fill:${al(beam, 0.28)}"/>
      <line x1="32" y1="8" x2="32" y2="49" style="stroke:${beam};stroke-width:3.4;stroke-linecap:round"/>
      <polygon points="32,24 27,17 37,17" style="fill:${beam}"/>
      <polygon points="32,45 27,38 37,38" style="fill:${beam}"/>
      <rect x="11" y="29" width="42" height="5" rx="2" style="fill:${slice};stroke:${dk(slice, 0.4)};stroke-width:1.4"/>
      <rect x="14" y="50" width="36" height="6" rx="3" style="fill:${screen};stroke:${dk(screen, 0.4)};stroke-width:1.4"/>
    </svg>`;
  }

  if (id === 'scanning') {
    // Surface-sweep 3D icon: sweeping beam + dashed bounce rays off contoured 3D surface
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true">
      <rect x="3" y="3" width="58" height="58" rx="12" style="fill:${vac};stroke:${rim};stroke-width:2.5"/>
      <path d="M12 49 Q22 33 32 39 Q42 30 52 49 Z" style="fill:${slice};stroke:${dk(slice, 0.42)};stroke-width:2"/>
      <path d="M17 20 Q32 15 47 20" style="fill:none;stroke:${lt(beam, 0.35)};stroke-width:2;stroke-dasharray:4 3"/>
      <polygon points="48,20 42,16 43,23" style="fill:${lt(beam, 0.35)}"/>
      <line x1="30" y1="9" x2="29" y2="37" style="stroke:${beam};stroke-width:3.2;stroke-linecap:round"/>
      <line x1="29" y1="37" x2="49" y2="27" style="stroke:${bounce};stroke-width:2.4;stroke-dasharray:4 3;stroke-linecap:round"/>
      <rect x="47" y="21" width="9" height="10" rx="2.5" style="fill:${bounce};stroke:${dk(bounce, 0.4)};stroke-width:1.4"/>
    </svg>`;
  }

  // Ultramicrotome: bevelled glass knife shaving a thin curled 50-90 nm ribbon off a specimen block
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true">
    <rect x="3" y="3" width="58" height="58" rx="12" style="fill:${vac};stroke:${rim};stroke-width:2.5"/>
    <rect x="11" y="24" width="22" height="28" rx="4" style="fill:${slice};stroke:${dk(slice, 0.42)};stroke-width:2"/>
    <polygon points="36,12 53,24 33,34" style="fill:${al(glass, 0.85)};stroke:${dk(glass, 0.3)};stroke-width:2;stroke-linejoin:round"/>
    <path d="M33 34 Q42 38 40 46 Q38 52 49 52" style="fill:none;stroke:${lt(slice, 0.25)};stroke-width:3.2;stroke-linecap:round"/>
    <line x1="45" y1="14" x2="36" y2="28" style="stroke:${lt(glass, 0.65)};stroke-width:1.6;stroke-linecap:round"/>
  </svg>`;
}

function segmentWordHtml(termObj) {
  const low = termObj.term.toLowerCase();
  const parts = [];
  let cur = 0;
  termObj.roots.forEach((r, i) => {
    const at = low.indexOf(r.part.toLowerCase(), cur);
    if (at < 0) return;
    if (at > cur) parts.push(esc(termObj.term.slice(cur, at)));
    const toneIdx = ((termObj.tone + i - 1) % 8) + 1;
    parts.push(`<em class="ed-seg" style="--c:var(--sim-series-${toneIdx})">${esc(termObj.term.slice(at, at + r.part.length))}</em>`);
    cur = at + r.part.length;
  });
  if (cur < termObj.term.length) parts.push(esc(termObj.term.slice(cur)));
  return parts.join('');
}

const CSS = SIM_LOOK_DOM_CSS + `
.ed {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 6px 8px;
  color: var(--sim-label);
  font-family: var(--sim-font);
  box-sizing: border-box;
}
.ed * { box-sizing: border-box; }
.ed-tabs {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 5px;
}
.ed-tab {
  min-height: 44px;
  padding: 5px 6px;
  border-radius: var(--sim-radius-sm);
  border: var(--sim-border);
  background: var(--sim-bg-surface);
  color: var(--sim-label);
  font: 800 14px/1.15 var(--sim-font);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  text-align: center;
  transition: opacity 0.35s ease, border-color 0.25s ease, background-color 0.25s ease;
}
.ed-tab:focus-visible,
.ed-opt:focus-visible,
.ed-btn:focus-visible {
  outline: 3px solid var(--sim-accent);
  outline-offset: 2px;
}
.ed-tab[aria-pressed="true"] {
  border-color: var(--sim-accent);
  background: color-mix(in oklab, var(--sim-accent) 20%, var(--sim-bg-surface));
  box-shadow: inset 0 0 0 1px var(--sim-accent);
}
.ed-tab--dim {
  opacity: 0.56;
}
.ed-tab--done {
  border-color: var(--sim-good);
}
.ed-check {
  color: var(--sim-good);
  font-weight: 800;
}
.ed-board {
  background: var(--sim-bg-surface);
  border: var(--sim-border);
  border-radius: var(--sim-radius-md);
  padding: 8px;
  display: flex;
  flex-direction: column;
  gap: 7px;
}
.ed-board--slide {
  animation: ed-slide 0.4s cubic-bezier(0.22, 1, 0.36, 1) both;
}
.ed-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}
.ed-prompt {
  margin: 0;
  font-size: 14px;
  font-weight: 800;
  color: var(--sim-label);
  line-height: 1.2;
}
.ed-pips {
  font-size: 14px;
  font-weight: 800;
  color: var(--sim-label-muted);
  white-space: nowrap;
}
.ed-pieces {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 5px;
}
.ed-piece {
  display: inline-flex;
  flex-direction: column;
  align-items: center;
  gap: 5px;
  padding: 6px 10px;
  border-radius: var(--sim-radius-sm);
  border: 2px solid var(--c);
  background: color-mix(in oklab, var(--c) 12%, var(--sim-bg-cell));
  box-shadow: 0 2px 0 var(--c);
}
.ed-piece b {
  font-size: 15px;
  font-weight: 800;
  color: var(--sim-label);
  line-height: 1.25;
}
.ed-piece span {
  font-size: 14px;
  font-weight: 700;
  color: var(--sim-label);
  line-height: 1.25;
}
.ed-plus {
  font-size: 16px;
  font-weight: 800;
  color: var(--sim-label-muted);
}
.ed-opts {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 6px;
}
.ed-opt {
  min-height: 92px;
  padding: 6px 4px;
  border-radius: var(--sim-radius-sm);
  border: var(--sim-border);
  background: var(--sim-bg-cell);
  color: var(--sim-label);
  font: 700 14px/1.15 var(--sim-font);
  cursor: pointer;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 5px;
  text-align: center;
  transition: border-color 0.2s ease, background-color 0.2s ease;
}
.ed-opt--no {
  border-color: var(--sim-warning);
  opacity: 0.55;
  animation: ed-shake 0.35s ease;
}
.ed-opt--yes {
  border-color: var(--sim-good);
  background: color-mix(in oklab, var(--sim-good) 18%, var(--sim-bg-surface));
}
.ed-opt:disabled { cursor: default; }
.ed-reveal {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px;
  border-radius: var(--sim-radius-sm);
  border: 2px solid var(--sim-good);
  background: color-mix(in oklab, var(--sim-good) 12%, var(--sim-bg-surface));
  animation: ed-pop 0.35s ease-out both;
}
.ed-word {
  font-size: 18px;
  font-weight: 800;
  line-height: 1.15;
  color: var(--sim-label);
}
.ed-seg {
  font-style: normal;
  color: var(--sim-label);
  border-bottom: 3px solid var(--c);
  padding-bottom: 1px;
}
.ed-means {
  margin: 3px 0 0;
  font-size: 14px;
  font-weight: 600;
  line-height: 1.22;
  color: var(--sim-label);
}
.ed-msg {
  margin: 0;
  padding: 5px 8px;
  border-radius: var(--sim-radius-sm);
  border-left: 3px solid var(--sim-warning);
  background: var(--sim-bg-cell);
  font-size: 14px;
  font-weight: 700;
  line-height: 1.2;
  color: var(--sim-label);
}
.ed-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}
.ed-btn {
  min-height: 44px;
  padding: 5px 12px;
  border-radius: var(--sim-radius-sm);
  border: var(--sim-border);
  background: var(--sim-accent);
  color: var(--sim-ink-on-accent, var(--sim-bg-deep));
  font: 800 14px/1.1 var(--sim-font);
  cursor: pointer;
}
.ed-btn--ghost {
  background: var(--sim-bg-cell);
  color: var(--sim-label);
}
@keyframes ed-slide {
  from { opacity: 0.25; transform: translateX(10px); }
  to { opacity: 1; transform: translateX(0); }
}
@keyframes ed-pop {
  from { opacity: 0; transform: scale(0.95); }
  to { opacity: 1; transform: scale(1); }
}
@keyframes ed-shake {
  0%, 100% { transform: translateX(0); }
  25% { transform: translateX(-4px); }
  75% { transform: translateX(4px); }
}
@media (prefers-reduced-motion: reduce) {
  .ed-board--slide, .ed-reveal, .ed-opt--no { animation: none; }
}
.sim-dom-root--portrait .ed-opts {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}
`;

export class ElectronNamesDecodeScene extends DomSimulation {
  static WIDTH = 420;
  static HEIGHT = 340;
  static PORTRAIT_WIDTH = 340;
  static PORTRAIT_HEIGHT = 440;
  static FIT = true;
  static CONTINUOUS = false;
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static CONTROLS = [];
  static ARIA_LABEL = 'Decode three electron-microscopy words — transmission, scanning, and ultramicrotome — by matching their Greek and Latin root pieces to microscopy beam and slicer icons.';

  async setup() {
    this._stageIdx = 0;
    this._activeId = 'transmission';
    this._solved = new Set();
    this._wrong = new Set();
    this._slideFresh = false;

    await super.setup();
    this.render({
      css: CSS,
      html: '<div class="ed" data-ed="root"></div>',
    });
    applyToneInks(this.root);

    this.root.addEventListener('click', (e) => {
      const btn = e.target?.closest?.('[data-act]');
      if (!btn || btn.disabled) return;
      const act = btn.dataset.act;
      const val = btn.dataset.val;
      if (act === 'tab' && TERM_BY_ID[val]) {
        this._activeId = val;
        this._wrong = new Set();
        this._slideFresh = true;
        this._paint();
        this.refit?.();
      } else if (act === 'pick' && TERM_BY_ID[val]) {
        this._onPick(val);
      } else if (act === 'next') {
        const order = ['transmission', 'scanning', 'ultramicrotome'];
        const nextId = order.find((id) => !this._solved.has(id)) || order[(order.indexOf(this._activeId) + 1) % 3];
        this._activeId = nextId;
        this._wrong = new Set();
        this._slideFresh = true;
        this._paint();
        this.refit?.();
      } else if (act === 'reset') {
        this._solved = new Set();
        this._wrong = new Set();
        this._activeId = this._stageIdx === 1 ? 'ultramicrotome' : 'transmission';
        this._slideFresh = true;
        this._paint();
        this.refit?.();
      }
    });

    this.onStep(this.stepIndex ?? 0);
  }

  refreshTheme() {
    super.refreshTheme?.();
    if (this.root) applyToneInks(this.root);
  }

  onStep(curStep) {
    const s = Number.isFinite(curStep) ? Math.max(0, Math.min(1, curStep)) : 0;
    this._stageIdx = s;
    this._wrong = new Set();
    this._activeId = s === 1 ? 'ultramicrotome' : 'transmission';
    this._slideFresh = true;
    this._paint();
    this.refit?.();
  }

  _termData(id) {
    const base = TERM_BY_ID[id];
    const g = this.config?.glossaryTerm?.(id);
    if (!g || !Array.isArray(g.roots) || !g.roots.length) return base;
    return {
      ...base,
      roots: g.roots.map((r) => ({ part: r.part, means: typeof r.means === 'string' ? r.means : (r.means?.en || '') })),
    };
  }

  _onPick(pickedId) {
    if (this._solved.has(this._activeId)) return;
    if (pickedId === this._activeId) {
      this._solved.add(this._activeId);
      this._wrong = new Set();
      this._slideFresh = false;
      this._paint();
      this.refit?.();
      const target = this.root?.querySelector?.('[data-ed="reveal"]');
      if (target) burst(this.root, 16, target);
    } else {
      this._wrong.add(pickedId);
      this._slideFresh = false;
      this._paint();
      this.refit?.();
    }
  }

  _paint() {
    const host = this.root?.querySelector?.('[data-ed="root"]');
    if (!host) return;
    const s = this._stageIdx;
    const cur = this._termData(this._activeId);
    const isSolved = this._solved.has(cur.id);

    const tabsHtml = `<div class="ed-tabs" role="tablist" aria-label="Three microscopy terms">
      <button type="button" class="ed-tab${this._solved.has('transmission') ? ' ed-tab--done' : ''}${s === 1 && this._activeId !== 'transmission' ? ' ed-tab--dim' : ''}" data-act="tab" data-val="transmission" aria-pressed="${this._activeId === 'transmission' ? 'true' : 'false'}">
        ${this._solved.has('transmission') ? '<span class="ed-check" aria-hidden="true">✓</span>' : ''}<span>TEM</span>
      </button>
      <button type="button" class="ed-tab${this._solved.has('scanning') ? ' ed-tab--done' : ''}${s === 1 && this._activeId !== 'scanning' ? ' ed-tab--dim' : ''}" data-act="tab" data-val="scanning" aria-pressed="${this._activeId === 'scanning' ? 'true' : 'false'}">
        ${this._solved.has('scanning') ? '<span class="ed-check" aria-hidden="true">✓</span>' : ''}<span>SEM</span>
      </button>
      <button type="button" class="ed-tab${this._solved.has('ultramicrotome') ? ' ed-tab--done' : ''}${s === 0 && this._activeId !== 'ultramicrotome' ? ' ed-tab--dim' : ''}" data-act="tab" data-val="ultramicrotome" data-narr="slice-card" aria-pressed="${this._activeId === 'ultramicrotome' ? 'true' : 'false'}">
        ${this._solved.has('ultramicrotome') ? '<span class="ed-check" aria-hidden="true">✓</span>' : ''}<span>Slicer</span>
      </button>
    </div>`;

    const piecesHtml = cur.roots.map((r, i) => {
      const toneIdx = ((cur.tone + i - 1) % 8) + 1;
      return `<span class="ed-piece" style="--c:var(--sim-series-${toneIdx})"><b>${esc(r.part)}</b><span>${esc(r.means)}</span></span>`;
    }).join('<span class="ed-plus" aria-hidden="true">+</span>');

    const optsOrder = cur.id === 'transmission'
      ? [TERMS[1], TERMS[0], TERMS[2]]
      : cur.id === 'scanning'
        ? [TERMS[2], TERMS[1], TERMS[0]]
        : [TERMS[0], TERMS[2], TERMS[1]];

    const optsHtml = `<div class="ed-opts">${optsOrder.map((o) => {
      const isNo = this._wrong.has(o.id);
      const cls = isNo ? ' ed-opt--no' : '';
      return `<button type="button" class="ed-opt${cls}" data-act="pick" data-val="${o.id}"${isNo ? ' disabled' : ''}>
        ${microscopyIconSvg(o.id, 46)}
        <span>${esc(o.plain)}</span>
      </button>`;
    }).join('')}</div>`;

    const first = cur.roots[0];
    const hintHtml = this._wrong.size && !isSolved
      ? `<p class="ed-msg">Check the first piece: <b>${esc(first.part)}</b> = ${esc(first.means)}.</p>`
      : '';

    const revealHtml = `<div class="ed-reveal" data-ed="reveal">
        ${microscopyIconSvg(cur.id, 52)}
        <div>
          <div class="ed-word">${segmentWordHtml(cur)}</div>
          <p class="ed-means">${esc(cur.means)}</p>
        </div>
      </div>
      <div class="ed-foot">
        <button type="button" class="ed-btn ed-btn--ghost" data-act="reset">Reset</button>
        <button type="button" class="ed-btn" data-act="next">${this._solved.size >= 3 ? 'Review next' : 'Next word'}</button>
      </div>`;

    const boardCls = `ed-board${this._slideFresh ? ' ed-board--slide' : ''}`;
    const boardNarr = cur.id === 'ultramicrotome' ? ' data-narr="decode-board"' : ' data-narr="decode-board"';
    const promptTxt = isSolved
      ? 'Pieces joined:'
      : (cur.id === 'ultramicrotome' ? 'Match the slicer roots:' : 'Match the beam roots:');

    host.innerHTML = `${tabsHtml}
      <section class="${boardCls}"${boardNarr} aria-label="Word piece decoder">
        <div class="ed-head">
          <p class="ed-prompt">${esc(promptTxt)}</p>
          <span class="ed-pips">${this._solved.size}/3 decoded</span>
        </div>
        <div class="ed-pieces">${piecesHtml}</div>
        ${isSolved ? revealHtml : `${optsHtml}${hintHtml}`}
      </section>`;
  }

  testState() {
    return {
      step: this._stageIdx,
      active: this._activeId,
      solved: [...this._solved],
      solvedCount: this._solved.size,
      hasMarineAnimals: false,
    };
  }
}
