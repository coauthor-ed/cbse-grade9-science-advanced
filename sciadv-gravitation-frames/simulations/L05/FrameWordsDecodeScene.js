/**
 * FrameWordsDecodeScene - blk-l05-s06 (sciadv-gravitation-frames, lesson L05).
 * The kit decoder board in decode mode, fed by glossary.json: centripetal
 * force (centri = centre + petal = seeking), centrifugal force (centri =
 * centre + fugal = fleeing) and tangent (tang = touching). The learner reads
 * the pieces and picks the plain meaning they describe; a wrong pick bounces
 * once with the kit's root hint, a right pick assembles the word. Every piece,
 * meaning and plain name comes from glossary.json ids centripetal-force,
 * centrifugal-force and tangent - nothing inline, no numbers, no verdict.
 *
 * Three beats drive the three rounds (0 = centripetal-force, 1 = centrifugal-
 * force, 2 = tangent) via onBeatChange; a fresh mount may open straight on any
 * beat, so jump directly. Compact phone and desktop framing keeps all three
 * choice cards above the fold with >= 14 px text and Focus data-narr tags
 * (word-chips, piece-cards, choice-cards) wired directly on rendered nodes.
 */
import { NameDecoderScene } from 'simulations/base/kit/NameDecoderScene.js';

export class FrameWordsDecodeScene extends NameDecoderScene {
  static WIDTH = 560;
  static HEIGHT = 370;
  static PORTRAIT_WIDTH = 356;
  static PORTRAIT_HEIGHT = 364;
  static ARIA_LABEL = 'Take three force words apart: centripetal force, centrifugal force and tangent, read from their pieces';
  static CONFIG = {
    ariaLabel: 'Take three force words apart: centripetal force, centrifugal force and tangent, read from their pieces',
    mode: 'decode',
    noun: 'word',
    terms: ['centripetal-force', 'centrifugal-force', 'tangent'],
    pool: [],
  };

  async setup() {
    await super.setup();
    this.injectStyle(`
      .ek-root { display: flex; flex-direction: column; padding: var(--sim-space-2) var(--sim-space-3); }
      .ek-av { display: none; }
      .ek-board.nd-board { flex: 1 1 auto; min-height: 0; gap: var(--sim-space-2); }
      .nd-stage { gap: var(--sim-space-2); }
      .fw-chips { display: flex; flex-wrap: wrap; gap: var(--sim-space-1) var(--sim-space-2); padding: 0 0 var(--sim-space-2) 0; }
      .fw-chip { padding: 3px 10px; border-radius: var(--sim-radius-pill); border: calc(2px * var(--look-rim)) solid var(--sim-border); background: var(--sim-bg-surface); color: var(--sim-label-muted); font-size: var(--sim-text-sm); font-weight: 800; line-height: 1.2; }
      .fw-chip.fw-now { border-color: var(--sim-accent); color: var(--sim-label); box-shadow: 0 calc(3px * var(--look-lip)) 0 var(--sim-accent); }
      .fw-chip.fw-done { border-color: var(--sim-success); background: var(--sim-success); color: var(--sim-bg-deep); }
      .nd-piece { min-width: 84px; padding: var(--sim-space-1) var(--sim-space-3); }
      .nd-piece b { font-size: var(--sim-text-lg); }
      .nd-piece span { font-size: var(--sim-text-sm); }
      .nd-opt { min-height: 60px; padding: var(--sim-space-2); font-size: var(--sim-text-sm); font-weight: 700; line-height: 1.25; }
      .nd-name { padding: var(--sim-space-2) var(--sim-space-3); }
      .nd-means { font-size: var(--sim-text-sm); line-height: 1.3; }
      .nd-foot { min-height: 36px; }
      .sim-dom-root--portrait.ek-root { padding: 4px 6px; }
      .sim-dom-root--portrait .ek-board.nd-board { gap: 3px; }
      .sim-dom-root--portrait .nd-stage { gap: 4px; }
      .sim-dom-root--portrait .fw-chips { gap: 3px 5px; padding: 0 0 3px 0; }
      .sim-dom-root--portrait .fw-chip { padding: 2px 6px; font-size: 16px; line-height: 1.15; }
      .sim-dom-root--portrait .ek-title { font-size: 17px; line-height: 1.15; }
      .sim-dom-root--portrait .nd-prompt { font-size: 16px; line-height: 1.18; }
      .sim-dom-root--portrait .nd-piece { min-width: 68px; padding: 3px 8px; }
      .sim-dom-root--portrait .nd-piece b { font-size: 17px; line-height: 1.15; }
      .sim-dom-root--portrait .nd-piece span { font-size: 16px; line-height: 1.15; }
      .sim-dom-root--portrait .nd-opts { grid-template-columns: minmax(0, 1fr); gap: 4px; }
      .sim-dom-root--portrait .nd-opt { min-height: 36px; padding: 5px 10px; font-size: 16px; line-height: 1.16; align-items: flex-start; text-align: left; }
      .sim-dom-root--portrait .nd-means { font-size: 16px; line-height: 1.2; }
      .sim-dom-root--portrait .nd-foot { min-height: 0; }
      .sim-dom-root--portrait .nd-msg { padding: 2px 8px; font-size: 16px; }
    `);
    this.chipRow = document.createElement('div');
    this.chipRow.className = 'fw-chips';
    this.chipRow.setAttribute('data-narr', 'word-chips');
    this.chipRow.setAttribute('aria-label', 'Words in this practice');
    this.root.insertBefore(this.chipRow, this.board);
    this._syncChips();
    this._tagNarr();
  }

  /** Attach Focus data-narr attributes onto the rendered decoder parts. */
  _tagNarr() {
    if (!this.board) return;
    const pieces = this.board.querySelector('.nd-pieces') || this.board.querySelector('.nd-name');
    if (pieces) pieces.setAttribute('data-narr', 'piece-cards');
    const opts = this.board.querySelector('.nd-opts');
    if (opts) opts.setAttribute('data-narr', 'choice-cards');
  }

  /** One pill per term: its pieces while pending, its name once decoded. */
  _syncChips() {
    if (!this.chipRow) return;
    const n = this.items?.length || this.cfg.terms.length;
    this.chipRow.replaceChildren();
    for (let i = 0; i < n; i++) {
      const t = this.items?.[i];
      const now = i === this.pos;
      const done = i < this.pos || (now && this.solved);
      const chip = document.createElement('span');
      chip.className = 'fw-chip' + (now ? ' fw-now' : '') + (done ? ' fw-done' : '');
      chip.textContent = !t ? '\u2026' : done ? t.term : (t.roots || []).map((r) => r.part).join(' + ');
      this.chipRow.appendChild(chip);
    }
    this.root?.setAttribute('data-step', String(this.pos));
  }

  _render() {
    super._render();
    this._syncChips();
    this._tagNarr();
    this._fit();
  }

  // Beat 0 = centripetal-force, beat 1 = centrifugal-force, beat 2 = tangent.
  onBeatChange(beat) {
    const max = Math.max(0, (this.items?.length || this.cfg.terms?.length || 1) - 1);
    const at = Math.max(0, Math.min(Number(beat) || 0, max));
    if (at === this.pos) { this._syncChips(); this._tagNarr(); return; }
    this.pos = at;
    if (this.items?.length) { this._reset(); this._render(); } else this._syncChips();
  }

  // Fallback wrong options when glossary entries have no face art.
  _options(term) {
    const faced = super._options(term);
    if (faced.length > 1 || !this.items?.length) return faced;
    const others = this.items.filter((t) => t.id !== term.id);
    const at = this.pos + this.items.findIndex((t) => t.id === term.id);
    const wrongs = [others[at % others.length], others[(at + 1) % others.length]]
      .filter((t, i, a) => t && a.indexOf(t) === i);
    const opts = [term, ...wrongs];
    const shift = (at + 1) % opts.length;
    return opts.map((_, i) => opts[(i + shift) % opts.length]);
  }

  // Distinct series colour per term when glossary carries no face tone.
  _tone(t) {
    if (t?.face?.tone) return t.face.tone;
    const i = this.items ? this.items.findIndex((x) => x.id === t?.id) : -1;
    return (i >= 0 ? i : 0) + 1;
  }

  /** Plain values for the test harness: active round, term order, solved flag. */
  testState() {
    const cur = this.queue && this.queue[this.pos];
    const ids = this.items?.length ? this.items.map((t) => t.id) : (this.cfg.terms || []);
    return { pos: this.pos, term: cur ? cur.term.id : (ids[this.pos] ?? null), order: ids.join(','), solved: !!this.solved };
  }
}
