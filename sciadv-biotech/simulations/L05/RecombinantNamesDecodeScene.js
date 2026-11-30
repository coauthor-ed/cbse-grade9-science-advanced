// RecombinantNamesDecodeScene.js - L05 blk-l05-s05 (2 beats):
// NameDecoderScene subclass for restriction enzyme, DNA ligase, plasmid, and
// recombinant DNA with custom token-only SVG molecular emblems (scissor jaws,
// ligase clasp ring, plasmid DNA loop, two-colour recombinant helix), accurate
// root glosses, compact desktop (520x<=420) & 390px layout, and 1:1 data-narr
// cues (cards, tray).
import { NameDecoderScene } from 'simulations/base/kit/NameDecoderScene.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;',
}[ch]));

// Accurate L05 root glosses & plain labels (merged onto glossaryTerm(id) so
// glossary linkage stays intact while roots and molecular emblems match L05).
const TERM_OVERRIDES = {
  'restriction-enzyme': {
    term: 'Restriction enzyme',
    plain: 'DNA cutter',
    roots: [
      { part: 'restrict', means: 'cut at a specific site' },
      { part: 'enzyme', means: 'working protein' },
    ],
    means: 'A working protein that cuts DNA only at one exact short letter sequence.',
    face: { art: 'scissors', tone: 6 },
  },
  'dna-ligase': {
    term: 'DNA ligase',
    plain: 'DNA joiner',
    roots: [
      { part: 'lig', means: 'bind' },
      { part: 'ase', means: 'enzyme' },
    ],
    means: 'An enzyme that binds matching DNA ends and seals the backbone closed.',
    face: { art: 'ligase', tone: 3 },
  },
  plasmid: {
    term: 'Plasmid',
    plain: 'Extra DNA loop',
    roots: [
      { part: 'plasm', means: 'formed body' },
      { part: 'id', means: 'small unit' },
    ],
    means: 'A small extra loop of DNA inside a bacterium, separate from its main chromosome.',
    face: { art: 'plasmid', tone: 2 },
  },
  'recombinant-dna': {
    term: 'Recombinant DNA',
    plain: 'Combined DNA',
    roots: [
      { part: 're', means: 'again' },
      { part: 'combin', means: 'join together' },
      { part: 'ant', means: 'thing doing it' },
    ],
    means: 'DNA joined together again from two sources, such as a human gene inside a bacterial plasmid.',
    face: { art: 'recombinant', tone: 1 },
  },
};

function emblemSvg(art) {
  if (art === 'scissors') {
    // Stepped restriction-enzyme scissor jaws clamping a DNA ribbon
    return `<svg class="ek-av rnd-av" viewBox="0 0 64 64" width="48" height="48" aria-hidden="true">
      <circle cx="32" cy="32" r="29" fill="color-mix(in oklab, var(--sim-series-6) 16%, var(--sim-bg-surface))" stroke="var(--sim-series-6)" stroke-width="2.5" />
      <line x1="12" y1="32" x2="52" y2="32" stroke="var(--sim-series-1)" stroke-width="4" stroke-linecap="round" />
      <line x1="22" y1="27" x2="22" y2="37" stroke="var(--sim-stroke)" stroke-width="2" stroke-linecap="round" />
      <line x1="42" y1="27" x2="42" y2="37" stroke="var(--sim-stroke)" stroke-width="2" stroke-linecap="round" />
      <path d="M16 26L30 28L36 22L48 25C47 16 37 12 26 14C19 15 15 20 16 26Z" fill="var(--sim-series-6)" stroke="var(--sim-stroke)" stroke-width="2.2" stroke-linejoin="round" />
      <path d="M16 38L30 36L36 42L48 39C47 48 37 52 26 50C19 49 15 44 16 38Z" fill="var(--sim-series-6)" stroke="var(--sim-stroke)" stroke-width="2.2" stroke-linejoin="round" />
      <circle cx="21" cy="32" r="4.5" fill="var(--sim-bg-surface)" stroke="var(--sim-stroke)" stroke-width="2" />
      <circle cx="36" cy="32" r="2.6" fill="var(--sim-warning)" />
    </svg>`;
  }
  if (art === 'ligase') {
    // DNA ligase C-clasp sealing ring closing around a DNA seam
    return `<svg class="ek-av rnd-av" viewBox="0 0 64 64" width="48" height="48" aria-hidden="true">
      <circle cx="32" cy="32" r="29" fill="color-mix(in oklab, var(--sim-series-3) 16%, var(--sim-bg-surface))" stroke="var(--sim-series-3)" stroke-width="2.5" />
      <line x1="12" y1="32" x2="52" y2="32" stroke="var(--sim-series-2)" stroke-width="4.5" stroke-linecap="round" />
      <path d="M44 20A16 16 0 1 0 44 44" fill="none" stroke="var(--sim-stroke)" stroke-width="11" stroke-linecap="round" />
      <path d="M44 20A16 16 0 1 0 44 44" fill="none" stroke="var(--sim-series-3)" stroke-width="7" stroke-linecap="round" />
      <circle cx="44" cy="21" r="4" fill="var(--sim-warning)" stroke="var(--sim-stroke)" stroke-width="1.8" />
      <circle cx="44" cy="43" r="4" fill="var(--sim-warning)" stroke="var(--sim-stroke)" stroke-width="1.8" />
      <circle cx="46" cy="32" r="3.4" fill="var(--sim-good)" />
    </svg>`;
  }
  if (art === 'plasmid') {
    // Circular bacterial plasmid DNA loop with base-pair ticks
    return `<svg class="ek-av rnd-av" viewBox="0 0 64 64" width="48" height="48" aria-hidden="true">
      <circle cx="32" cy="32" r="29" fill="color-mix(in oklab, var(--sim-series-2) 16%, var(--sim-bg-surface))" stroke="var(--sim-series-2)" stroke-width="2.5" />
      <circle cx="32" cy="32" r="18" fill="none" stroke="var(--sim-stroke)" stroke-width="10.5" />
      <circle cx="32" cy="32" r="18" fill="none" stroke="var(--sim-series-2)" stroke-width="6.5" />
      <circle cx="32" cy="32" r="18" fill="none" stroke="var(--sim-bg-surface)" stroke-width="1.8" stroke-dasharray="3 6" opacity="0.7" />
      <line x1="32" y1="11" x2="32" y2="17" stroke="var(--sim-stroke)" stroke-width="2" />
      <line x1="32" y1="47" x2="32" y2="53" stroke="var(--sim-stroke)" stroke-width="2" />
      <line x1="11" y1="32" x2="17" y2="32" stroke="var(--sim-stroke)" stroke-width="2" />
      <line x1="47" y1="32" x2="53" y2="32" stroke="var(--sim-stroke)" stroke-width="2" />
    </svg>`;
  }
  // Two-colour recombinant DNA double helix emblem
  return `<svg class="ek-av rnd-av" viewBox="0 0 64 64" width="48" height="48" aria-hidden="true">
    <circle cx="32" cy="32" r="29" fill="color-mix(in oklab, var(--sim-series-1) 16%, var(--sim-bg-surface))" stroke="var(--sim-series-1)" stroke-width="2.5" />
    <line x1="23" y1="19" x2="41" y2="19" stroke="var(--sim-series-1)" stroke-width="2.8" stroke-linecap="round" />
    <line x1="26" y1="26" x2="38" y2="26" stroke="var(--sim-series-1)" stroke-width="2.8" stroke-linecap="round" />
    <line x1="26" y1="38" x2="38" y2="38" stroke="var(--sim-series-2)" stroke-width="2.8" stroke-linecap="round" />
    <line x1="23" y1="45" x2="41" y2="45" stroke="var(--sim-series-2)" stroke-width="2.8" stroke-linecap="round" />
    <path d="M21 13C35 19 35 28 21 32" fill="none" stroke="var(--sim-series-1)" stroke-width="4" stroke-linecap="round" />
    <path d="M43 13C29 19 29 28 43 32" fill="none" stroke="var(--sim-series-1)" stroke-width="4" stroke-linecap="round" />
    <path d="M21 32C35 36 35 45 21 51" fill="none" stroke="var(--sim-series-2)" stroke-width="4" stroke-linecap="round" />
    <path d="M43 32C29 36 29 45 43 51" fill="none" stroke="var(--sim-series-2)" stroke-width="4" stroke-linecap="round" />
    <circle cx="32" cy="32" r="3.4" fill="var(--sim-good)" stroke="var(--sim-stroke)" stroke-width="1.5" />
  </svg>`;
}

const RND_CSS = `
.rnd-root .nd-board { gap: 6px; }
.rnd-root .nd-stage { gap: 6px; }
.rnd-root .ek-head { margin-bottom: 0; }
.rnd-root .nd-prompt { font-size: var(--sim-text-md); color: var(--sim-label); line-height: 1.2; margin: 0; }
.rnd-root .nd-pieces { justify-content: center; flex-wrap: nowrap; gap: 4px; }
.rnd-root .nd-piece { min-width: 0; padding: 5px 6px; flex: 1 1 0; }
.rnd-root .nd-piece b { font-size: var(--sim-text-md); color: var(--sim-label); }
.rnd-root .nd-piece span { font-size: var(--sim-text-sm); color: var(--sim-label-muted); text-align: center; line-height: 1.18; }
.rnd-root .nd-plus { font-size: var(--sim-text-md); padding: 0; }
.rnd-root .nd-opts { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; }
.rnd-root .nd-opt {
  min-height: 68px;
  padding: 5px 4px;
  background: var(--sim-bg-surface);
  color: var(--sim-label);
  font-size: var(--sim-text-sm);
  font-weight: 700;
  line-height: 1.18;
}
.rnd-root .ek-chipbtn:active,
.rnd-root .ek-btn:active {
  transform: none;
}
.rnd-root .nd-opt.nd-yes {
  border-color: var(--sim-good);
  background: color-mix(in oklab, var(--sim-good) 20%, var(--sim-bg-surface));
  color: var(--sim-label);
}
.rnd-root .nd-opt.nd-no {
  border-color: var(--sim-warning);
  background: color-mix(in oklab, var(--sim-warning) 14%, var(--sim-bg-surface));
  color: var(--sim-label);
}
.rnd-root .nd-msg {
  padding: 5px 8px;
  font-size: var(--sim-text-sm);
  color: var(--sim-label);
}
.rnd-root .nd-name {
  padding: 7px 9px;
  background: var(--sim-bg-surface);
  color: var(--sim-label);
}
.rnd-root .nd-word { font-size: var(--sim-text-lg); color: var(--sim-label); }
.rnd-root .nd-word i {
  font-style: normal;
  background: color-mix(in oklab, var(--c) 22%, var(--sim-bg-surface));
  color: var(--sim-label);
  padding: 1px 4px;
  border-radius: 6px;
  margin-right: 2px;
}
.rnd-root .nd-plain { color: var(--sim-label-muted); font-size: var(--sim-text-sm); }
.rnd-root .nd-means { font-size: var(--sim-text-sm); color: var(--sim-label); line-height: 1.28; }
.rnd-root .rnd-av { width: 38px; height: 38px; flex: 0 0 auto; display: block; }
.rnd-root .nd-name .rnd-av { width: 44px; height: 44px; }
.rnd-root .nd-row .rnd-av { width: 32px; height: 32px; }
.rnd-root .ek-btn.ek-run {
  min-height: 44px;
  background: var(--sim-accent);
  color: var(--sim-bg-surface);
  border-color: var(--sim-accent);
  font-weight: 800;
}
.rnd-root .ek-btn {
  min-height: 44px;
  color: var(--sim-label);
  background: var(--sim-bg-surface);
}
.rnd-tray {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 5px 7px;
  border: 2px solid color-mix(in oklab, var(--sim-stroke) 65%, transparent);
  border-radius: var(--sim-radius-md);
  background: color-mix(in oklab, var(--sim-bg-cell) 55%, var(--sim-bg-surface));
}
.rnd-root[data-beat="1"] .rnd-tray {
  border-color: var(--sim-accent);
  background: color-mix(in oklab, var(--sim-accent) 10%, var(--sim-bg-surface));
}
.rnd-tray__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: var(--sim-text-sm);
  font-weight: 800;
  color: var(--sim-label);
}
.rnd-tray__slots {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 4px;
}
.rnd-slot {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 1px;
  text-align: center;
  padding: 4px 3px;
  min-height: 38px;
  border-radius: var(--sim-radius-sm);
  border: 2px dashed color-mix(in oklab, var(--sim-stroke) 70%, transparent);
  background: var(--sim-bg-surface);
  color: var(--sim-label-muted);
  font-size: var(--sim-text-sm);
  font-weight: 700;
  line-height: 1.15;
}
.rnd-slot--done {
  border-style: solid;
  border-color: var(--sim-good);
  background: color-mix(in oklab, var(--sim-good) 16%, var(--sim-bg-surface));
  color: var(--sim-label);
}
.rnd-slot__term,
.rnd-slot__role {
  display: block;
  line-height: 1.15;
}
.rnd-slot__role {
  font-size: var(--sim-text-sm);
  font-weight: 600;
  color: var(--sim-label-muted);
}
.sim-dom-root--portrait .nd-board { gap: 3px; }
.sim-dom-root--portrait .nd-stage { gap: 3px; }
.sim-dom-root--portrait .ek-head { display: flex; align-items: center; justify-content: space-between; gap: 6px; margin: 0; }
.sim-dom-root--portrait .ek-head h3,
.sim-dom-root--portrait .ek-head h2 { font-size: 16px; line-height: 1.1; margin: 0; }
.sim-dom-root--portrait .nd-prompt { font-size: 14px; line-height: 1.14; }
.sim-dom-root--portrait .nd-sub { font-size: 14px; line-height: 1.14; }
.sim-dom-root--portrait .nd-pieces { gap: 3px; }
.sim-dom-root--portrait .nd-piece { padding: 3px 4px; }
.sim-dom-root--portrait .nd-piece b { font-size: 15px; line-height: 1.1; }
.sim-dom-root--portrait .nd-piece span { font-size: 14px; line-height: 1.1; }
.sim-dom-root--portrait .nd-opts { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 4px; }
.sim-dom-root--portrait .nd-opt { min-height: 48px; padding: 3px 2px; gap: 2px; font-size: 14px; line-height: 1.1; }
.sim-dom-root--portrait .nd-msg { padding: 3px 6px; font-size: 14px; line-height: 1.14; }
.sim-dom-root--portrait .nd-name { padding: 4px 6px; gap: 6px; }
.sim-dom-root--portrait .nd-word { font-size: 15px; }
.sim-dom-root--portrait .nd-means { font-size: 14px; line-height: 1.15; }
.sim-dom-root--portrait .nd-wrap { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 3px; }
.sim-dom-root--portrait .nd-row { padding: 3px 4px; gap: 4px; }
.sim-dom-root--portrait .nd-row b { font-size: 14px; }
.sim-dom-root--portrait .nd-row span { font-size: 14px; }
.sim-dom-root--portrait .rnd-av { width: 26px; height: 26px; }
.sim-dom-root--portrait .nd-name .rnd-av { width: 32px; height: 32px; }
.sim-dom-root--portrait .nd-row .rnd-av { width: 24px; height: 24px; }
.sim-dom-root--portrait .rnd-tray { padding: 3px 5px; gap: 3px; }
.sim-dom-root--portrait .rnd-tray__head { font-size: 14px; line-height: 1.1; }
.sim-dom-root--portrait .rnd-tray__slots { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 3px; }
.sim-dom-root--portrait .rnd-slot { flex-direction: row; justify-content: space-between; min-height: 24px; padding: 2px 5px; font-size: 14px; gap: 3px; }
.sim-dom-root--portrait .rnd-slot__role { font-size: 14px; }
`;

const TRAY_META = [
  { id: 'restriction-enzyme', term: 'Restriction', role: 'cutter' },
  { id: 'dna-ligase', term: 'DNA ligase', role: 'joiner' },
  { id: 'plasmid', term: 'Plasmid', role: 'DNA loop' },
  { id: 'recombinant-dna', term: 'Recombinant', role: 'combined' },
];

export class RecombinantNamesDecodeScene extends NameDecoderScene {
  static WIDTH = 520;
  static HEIGHT = 415;
  static PORTRAIT_WIDTH = 352;
  static PORTRAIT_HEIGHT = 330;
  static FIT = true;
  static CONTINUOUS = false;
  static CONTROLS = [];
  static ARIA_LABEL = 'Decode restriction enzyme, DNA ligase, plasmid, and recombinant DNA from word parts and collect the solved names in the tray.';
  static CONFIG = {
    ariaLabel: 'Decode restriction enzyme, DNA ligase, plasmid, and recombinant DNA from word parts and collect the solved names in the tray.',
    mode: 'decode',
    noun: 'tool',
    title: 'Decode the lab names',
    terms: ['restriction-enzyme', 'dna-ligase', 'plasmid', 'recombinant-dna'],
    pool: [],
  };

  constructor(container, config) {
    super(container, config);
    this._decodedIds = new Set();
    this._activeBeat = 0;
  }

  async setup() {
    await super.setup();
    this.root.classList.add('rnd-root');
    this.root.dataset.beat = '0';
    this.injectStyle(RND_CSS);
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
    return emblemSvg(t?.face?.art || 'recombinant');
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
      const cls = done ? 'rnd-slot rnd-slot--done' : 'rnd-slot';
      const label = done ? `\u2713 ${item.term}` : `${i + 1}. ???`;
      return `<div class="${cls}"><span class="rnd-slot__term">${esc(label)}</span><span class="rnd-slot__role">${esc(item.role)}</span></div>`;
    }).join('');
    return `<div class="rnd-tray" data-narr="tray">`
      + `<div class="rnd-tray__head"><span>Solved names tray</span><span>${doneCount} / ${TRAY_META.length}</span></div>`
      + `<div class="rnd-tray__slots">${slots}</div>`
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
