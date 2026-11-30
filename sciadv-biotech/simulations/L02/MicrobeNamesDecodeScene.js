// MicrobeNamesDecodeScene.js - L02 blk-l02-s04 (2 beats):
// NameDecoderScene subclass for biotechnology, microbe, and fermentation with
// custom token-only SVG biology emblems (leaf+DNA, rod+yeast, bubbling flask),
// corrected Greek/Latin root splits, compact 390px layout, and 1:1 data-narr cues
// (cards, tray).
import { NameDecoderScene } from 'simulations/base/kit/NameDecoderScene.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;',
}[ch]));

// Corrected etymology & plain-English descriptions (merged onto glossaryTerm(id)
// so glossary linkage is preserved while roots and emblems match L02 biology).
const TERM_OVERRIDES = {
  biotechnology: {
    term: 'Biotechnology',
    plain: 'Using living things as tools',
    roots: [
      { part: 'bio', means: 'life (Greek: bios)' },
      { part: 'techno', means: 'skill (Greek: techne)' },
      { part: 'logy', means: 'study of (Greek: logia)' },
    ],
    means: 'Using living organisms, or parts of them, to make products useful to humans.',
    face: { art: 'biotech', tone: 3 },
  },
  microbe: {
    term: 'Microbe',
    plain: 'Tiny living worker',
    roots: [
      { part: 'micro', means: 'tiny (Greek: mikros)' },
      { part: 'be', means: 'life (Greek: bios)' },
    ],
    means: 'A living thing too small to see without a microscope, such as bacteria, yeast, or fungi.',
    face: { art: 'microbe', tone: 2 },
  },
  fermentation: {
    term: 'Fermentation',
    plain: 'Bubbling work on sugar',
    roots: [
      { part: 'ferment', means: 'to boil (Latin: fervere)' },
      { part: 'ation', means: 'the process of (-ation)' },
    ],
    means: 'Microbes break down sugar and give off gas bubbles or alcohol, as in warm sugar water or rising dough.',
    face: { art: 'flask', tone: 4 },
  },
};

function emblemSvg(art) {
  if (art === 'microbe') {
    // Rod bacterium + budding yeast cell emblem (zero cartoon faces, token colours only)
    return `<svg class="ek-av mnd-av" viewBox="0 0 64 64" width="52" height="52" aria-hidden="true">
      <circle cx="32" cy="32" r="29" fill="color-mix(in oklab, var(--sim-series-2) 16%, var(--sim-bg-surface))" stroke="var(--sim-series-2)" stroke-width="2.5" />
      <g transform="translate(26 36) rotate(-26)">
        <rect x="-15" y="-8" width="30" height="16" rx="8" fill="var(--sim-series-2)" stroke="var(--sim-stroke)" stroke-width="2" />
        <rect x="-11" y="-5" width="22" height="4" rx="2" fill="var(--sim-bg-surface)" opacity="0.35" />
        <path d="M-7 1c3-3 6 3 9 0s4-3 6 0" fill="none" stroke="var(--sim-bg-surface)" stroke-width="2" stroke-linecap="round" />
        <path d="M15 0c4-3 6 3 10 0" fill="none" stroke="var(--sim-stroke)" stroke-width="2" stroke-linecap="round" />
      </g>
      <circle cx="43" cy="21" r="8" fill="var(--sim-series-4)" stroke="var(--sim-stroke)" stroke-width="2" />
      <circle cx="50" cy="14" r="4" fill="var(--sim-series-4)" stroke="var(--sim-stroke)" stroke-width="1.8" />
      <circle cx="41" cy="20" r="2.2" fill="var(--sim-bg-surface)" opacity="0.55" />
    </svg>`;
  }
  if (art === 'flask') {
    // Bubbling fermentation flask emblem
    return `<svg class="ek-av mnd-av" viewBox="0 0 64 64" width="52" height="52" aria-hidden="true">
      <circle cx="32" cy="32" r="29" fill="color-mix(in oklab, var(--sim-warning) 16%, var(--sim-bg-surface))" stroke="var(--sim-warning)" stroke-width="2.5" />
      <path d="M26 14h12v10l12 22a6 6 0 0 1-5.2 9H19.2a6 6 0 0 1-5.2-9l12-22z" fill="var(--sim-bg-surface)" stroke="var(--sim-stroke)" stroke-width="2.2" stroke-linejoin="round" />
      <path d="M19 39h26l4 7a4 4 0 0 1-3.5 6H18.5a4 4 0 0 1-3.5-6z" fill="var(--sim-warning)" opacity="0.88" />
      <path d="M20 38c3-3 6-3 9 0s6 3 9 0 5-2 6 0" fill="none" stroke="var(--sim-series-1)" stroke-width="3" stroke-linecap="round" />
      <rect x="23" y="11" width="18" height="4" rx="2" fill="var(--sim-stroke)" />
      <circle cx="28" cy="30" r="2.6" fill="var(--sim-series-1)" />
      <circle cx="36" cy="25" r="3" fill="var(--sim-series-1)" />
      <circle cx="31" cy="19" r="2" fill="var(--sim-series-1)" />
    </svg>`;
  }
  // Default: leaf + DNA double-strand emblem for biotechnology
  return `<svg class="ek-av mnd-av" viewBox="0 0 64 64" width="52" height="52" aria-hidden="true">
    <circle cx="32" cy="32" r="29" fill="color-mix(in oklab, var(--sim-good) 16%, var(--sim-bg-surface))" stroke="var(--sim-good)" stroke-width="2.5" />
    <path d="M14 44c2-18 14-28 32-28-2 18-14 28-32 28z" fill="var(--sim-good)" stroke="var(--sim-stroke)" stroke-width="2.2" stroke-linejoin="round" />
    <path d="M16 42c7-7 15-14 26-22" fill="none" stroke="var(--sim-bg-surface)" stroke-width="2" stroke-linecap="round" opacity="0.7" />
    <path d="M36 16c9 4 9 12 0 16s-9 12 0 16" fill="none" stroke="var(--sim-accent)" stroke-width="3" stroke-linecap="round" />
    <path d="M46 16c-9 4-9 12 0 16s9 12 0 16" fill="none" stroke="var(--sim-stroke)" stroke-width="2.6" stroke-linecap="round" />
    <line x1="36" y1="22" x2="46" y2="22" stroke="var(--sim-bg-surface)" stroke-width="2" stroke-linecap="round" />
    <line x1="36" y1="32" x2="46" y2="32" stroke="var(--sim-bg-surface)" stroke-width="2" stroke-linecap="round" />
    <line x1="36" y1="42" x2="46" y2="42" stroke="var(--sim-bg-surface)" stroke-width="2" stroke-linecap="round" />
  </svg>`;
}

const MND_CSS = `
.mnd-root .nd-board { gap: 6px; }
.mnd-root .nd-stage { gap: 6px; }
.mnd-root .nd-head { margin-bottom: 0; }
.mnd-root .nd-prompt { font-size: var(--sim-text-md); color: var(--sim-label); line-height: 1.2; margin: 0; }
.mnd-root .nd-pieces { justify-content: center; flex-wrap: nowrap; gap: 4px; }
.mnd-root .nd-piece { min-width: 0; padding: 5px 6px; flex: 1 1 0; }
.mnd-root .nd-piece b { font-size: var(--sim-text-md); color: var(--sim-label); }
.mnd-root .nd-piece span { font-size: var(--sim-text-sm); color: var(--sim-label-muted); text-align: center; line-height: 1.2; }
.mnd-root .nd-plus { font-size: var(--sim-text-md); padding: 0; }
.mnd-root .nd-opts { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; }
.mnd-root .nd-opt {
  min-height: 70px;
  padding: 6px 5px;
  background: var(--sim-bg-surface);
  color: var(--sim-label);
  font-size: var(--sim-text-sm);
  font-weight: 700;
  line-height: 1.2;
}
.mnd-root .nd-opt.nd-yes {
  border-color: var(--sim-good);
  background: color-mix(in oklab, var(--sim-good) 20%, var(--sim-bg-surface));
  color: var(--sim-label);
}
.mnd-root .nd-opt.nd-no {
  border-color: var(--sim-warning);
  background: color-mix(in oklab, var(--sim-warning) 14%, var(--sim-bg-surface));
  color: var(--sim-label);
}
.mnd-root .nd-msg {
  padding: 6px 8px;
  font-size: var(--sim-text-sm);
  color: var(--sim-label);
}
.mnd-root .nd-name {
  padding: 8px 10px;
  background: var(--sim-bg-surface);
  color: var(--sim-label);
}
.mnd-root .nd-word { font-size: var(--sim-text-lg); color: var(--sim-label); }
.mnd-root .nd-word i {
  font-style: normal;
  background: color-mix(in oklab, var(--c) 22%, var(--sim-bg-surface));
  color: var(--sim-label);
  padding: 1px 4px;
  border-radius: 6px;
  margin-right: 2px;
}
.mnd-root .nd-plain { color: var(--sim-label-muted); font-size: var(--sim-text-sm); }
.mnd-root .nd-means { font-size: var(--sim-text-sm); color: var(--sim-label); }
.mnd-root .nd-av { width: 40px; height: 40px; flex: 0 0 auto; display: block; }
.mnd-root .nd-name .mnd-av { width: 46px; height: 46px; }
.mnd-root .nd-row .mnd-av { width: 34px; height: 34px; }
.mnd-root .ek-btn.ek-run {
  min-height: 44px;
  background: var(--sim-accent);
  color: var(--sim-bg-surface);
  border-color: var(--sim-accent);
  font-weight: 800;
}
.mnd-root .ek-btn {
  min-height: 44px;
  color: var(--sim-label);
  background: var(--sim-bg-surface);
}
.mnd-tray {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 6px 8px;
  border: 2px solid color-mix(in oklab, var(--sim-stroke) 65%, transparent);
  border-radius: var(--sim-radius-md);
  background: color-mix(in oklab, var(--sim-bg-cell) 55%, var(--sim-bg-surface));
}
.mnd-root[data-beat="1"] .mnd-tray {
  border-color: var(--sim-accent);
  background: color-mix(in oklab, var(--sim-accent) 10%, var(--sim-bg-surface));
}
.mnd-tray__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: var(--sim-text-sm);
  font-weight: 800;
  color: var(--sim-label);
}
.mnd-tray__slots {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 5px;
}
.mnd-slot {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
  text-align: center;
  padding: 4px 4px;
  min-height: 40px;
  border-radius: var(--sim-radius-sm);
  border: 2px dashed color-mix(in oklab, var(--sim-stroke) 70%, transparent);
  background: var(--sim-bg-surface);
  color: var(--sim-label-muted);
  font-size: var(--sim-text-sm);
  font-weight: 700;
  line-height: 1.2;
}
.mnd-slot--done {
  border-style: solid;
  border-color: var(--sim-good);
  background: color-mix(in oklab, var(--sim-good) 16%, var(--sim-bg-surface));
  color: var(--sim-label);
}
.mnd-slot__term,
.mnd-slot__role {
  display: block;
  line-height: 1.2;
}
.mnd-slot__role {
  font-size: var(--sim-text-sm);
  font-weight: 600;
  color: var(--sim-label-muted);
}
.sim-dom-root--portrait .nd-board { gap: 3px; }
.sim-dom-root--portrait .nd-stage { gap: 3px; }
.sim-dom-root--portrait .nd-head h3 { font-size: var(--sim-text-md); }
.sim-dom-root--portrait .nd-prompt { font-size: 15px; line-height: 1.15; }
.sim-dom-root--portrait .nd-pieces { gap: 3px; }
.sim-dom-root--portrait .nd-piece { padding: 3px 3px; }
.sim-dom-root--portrait .nd-piece b { font-size: 16px; }
.sim-dom-root--portrait .nd-piece span { font-size: 15px; line-height: 1.12; }
.sim-dom-root--portrait .nd-opts { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 4px; }
.sim-dom-root--portrait .nd-opt { min-height: 56px; padding: 3px 2px; gap: 2px; font-size: 15px; line-height: 1.12; }
.sim-dom-root--portrait .mnd-av { width: 28px; height: 28px; }
.sim-dom-root--portrait .mnd-tray { padding: 4px 5px; gap: 2px; }
.sim-dom-root--portrait .mnd-tray__head { font-size: 15px; }
.sim-dom-root--portrait .mnd-tray__slots { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 3px; }
.sim-dom-root--portrait .mnd-slot { min-height: 34px; padding: 2px 2px; font-size: 15px; }
.sim-dom-root--portrait .mnd-slot__role { font-size: 15px; }
`;

const TRAY_META = [
  { id: 'biotechnology', term: 'Biotechnology', role: 'the field' },
  { id: 'microbe', term: 'Microbe', role: 'tiny workers' },
  { id: 'fermentation', term: 'Fermentation', role: 'bubbling job' },
];

export class MicrobeNamesDecodeScene extends NameDecoderScene {
  static WIDTH = 520;
  static HEIGHT = 430;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 345;
  static FIT = true;
  static CONTINUOUS = false;
  static CONTROLS = [];
  static ARIA_LABEL = 'Decode biotechnology, microbe, and fermentation from Greek and Latin root cards and collect the assembled names in the tray.';
  static CONFIG = {
    ariaLabel: 'Decode biotechnology, microbe, and fermentation from Greek and Latin root cards and collect the assembled names in the tray.',
    mode: 'decode',
    noun: 'word',
    title: 'Decode the word pieces',
    terms: ['biotechnology', 'microbe', 'fermentation'],
    pool: [],
  };

  constructor(container, config) {
    super(container, config);
    this._decodedIds = new Set();
    this._activeBeat = 0;
  }

  async setup() {
    await super.setup();
    this.root.classList.add('mnd-root');
    this.root.dataset.beat = '0';
    this.injectStyle(MND_CSS);
    this._render();
  }

  _term(id) {
    const fromGlossary = super._term(id);
    const over = TERM_OVERRIDES[id];
    if (!over) return fromGlossary;
    return {
      ...(fromGlossary || { id }),
      id,
      term: over.term,
      plain: over.plain,
      roots: over.roots,
      means: over.means,
      face: over.face,
    };
  }

  _av(t) {
    return emblemSvg(t?.face?.art || 'biotech');
  }

  _start() {
    this._decodedIds = new Set();
    super._start();
  }

  _pick(id) {
    const cur = this.queue[this.pos];
    if (cur && !this.solved && !this.wrong.has(id) && id === cur.term.id) {
      this._decodedIds.add(cur.term.id);
    }
    super._pick(id);
  }

  onBeatChange(beat) {
    const idx = Number.isFinite(beat) && beat >= 1 ? 1 : 0;
    this._activeBeat = idx;
    if (this.root) this.root.dataset.beat = String(idx);
    this._render();
  }

  _trayHtml() {
    const doneCount = this._decodedIds.size;
    const slots = TRAY_META.map((item, i) => {
      const done = this._decodedIds.has(item.id);
      const cls = done ? 'mnd-slot mnd-slot--done' : 'mnd-slot';
      const label = done ? `\u2713 ${item.term}` : `${i + 1}. ???`;
      return `<div class="${cls}"><span class="mnd-slot__term">${esc(label)}</span><span class="mnd-slot__role">${esc(item.role)}</span></div>`;
    }).join('');
    return `<div class="mnd-tray" data-narr="tray">`
      + `<div class="mnd-tray__head"><span>Assembled word tray</span><span>${doneCount} / ${TRAY_META.length}</span></div>`
      + `<div class="mnd-tray__slots">${slots}</div>`
      + `</div>`;
  }

  _render() {
    if (!this.board) return;
    let body;
    if (!this.items?.length) {
      body = { stage: '<p class="nd-msg">This practice needs the course glossary.</p>', foot: '' };
    } else if (this.pos >= this.queue.length) {
      body = this._end();
    } else {
      body = this.mode === 'decode' ? this._decode() : this._recall();
    }
    const stageHtml = body.stage ?? body;
    const footHtml = body.foot ? `<div class="nd-foot">${body.foot}</div>` : '';
    this.board.innerHTML = this._head()
      + `<div class="nd-stage" data-narr="cards">${stageHtml}</div>`
      + footHtml
      + this._trayHtml();
    this._fit();
    this.requestUiUpdate?.();
  }

  testState() {
    return {
      beat: this._activeBeat,
      pos: this.pos,
      total: this.total,
      solved: this.solved,
      decoded: [...this._decodedIds],
      terms: (this.items || []).map((t) => ({ id: t.id, roots: t.roots.map((r) => r.part) })),
    };
  }
}
