/**
 * WordRootsScene - blk-l03-s04 (springs and machines, lesson L03).
 * The kit decoder board in decode mode: conservative force, equilibrium and elastic
 * taken to pieces before they are named. Every piece, meaning and face comes from
 * glossary.json; this file holds only the CONFIG and the beat-to-round jump.
 * Beat 0 opens the first word; beat 1 jumps to the second (the learner goes on to
 * the third and the finish list). No timers; every pick ends settled.
 */
import { NameDecoderScene } from 'simulations/base/kit/NameDecoderScene.js';

export class WordRootsScene extends NameDecoderScene {
  static ARIA_LABEL = 'Three long words read in pieces: pick the face the pieces describe, and the word assembles';
  static CONFIG = {
    ariaLabel: 'Three long words read in pieces: pick the face the pieces describe, and the word assembles',
    mode: 'decode',
    noun: 'word',
    terms: ['conservative-force', 'equilibrium', 'elastic'],
    pool: [],
  };

  // A strip of the three words above the kit board, built with createElement (the kit mounts its board with
  // innerHTML): a word not yet decoded shows only its pieces (from glossary.json), a decoded one its name.
  async setup() {
    await super.setup();
    this.injectStyle(`
      .wr-steps { display:flex; flex-wrap:wrap; gap:var(--sim-space-2); padding:var(--sim-space-2) var(--sim-space-3) 0; }
      .wr-step { padding:2px 12px; border-radius:var(--sim-radius-pill); border:2px solid var(--sim-border); background:var(--sim-bg-surface); color:var(--sim-label-muted); font-size:var(--sim-text-sm); font-weight:800; }
      .wr-step.wr-now { border-color:var(--sim-accent); color:var(--sim-label); box-shadow:0 3px 0 var(--sim-accent); }
      .wr-step.wr-done { border-color:var(--sim-good); background:var(--sim-good); color:var(--sim-bg-surface); }
      .ek-root { display:flex; flex-direction:column; }
      .ek-board { flex:1 1 auto; min-height:0; }
    `);
    this.stepRow = document.createElement('div');
    this.stepRow.className = 'wr-steps';
    this.stepRow.setAttribute('aria-label', 'Words in this practice');
    if (this.root && this.board) this.root.insertBefore(this.stepRow, this.board);
    this._syncSteps();
  }

  _syncSteps() {
    if (!this.stepRow) return;
    const n = this.items?.length || this.cfg.terms.length;
    this.stepRow.replaceChildren();
    for (let i = 0; i < n; i++) {
      const t = this.items?.[i], now = i === this.pos, done = i < this.pos || (now && this.solved);
      const chip = document.createElement('span');
      chip.className = 'wr-step' + (now ? ' wr-now' : '') + (done ? ' wr-done' : '');
      chip.textContent = !t ? '\u2026' : done ? t.term : (t.roots || []).map((r) => r.part).join(' + ');
      this.stepRow.appendChild(chip);
    }
    this.root?.setAttribute('data-step', String(this.pos));
  }

  _render() {
    super._render();
    this._syncSteps();
  }

  // Beat i opens round i (clamped); a fresh mount may open straight on beat 1, so jump, never step through.
  onBeatChange(beat) {
    const max = Math.max(0, (this.items?.length || this.cfg.terms?.length || 1) - 1);
    const at = Math.max(0, Math.min(beat, max));
    if (at === this.pos) { this._syncSteps(); return; }
    this.pos = at;
    if (this.items?.length) { this._reset(); this._render(); } else this._syncSteps();
  }

  /** Plain values for the test harness: which round is live and its state. */
  testState() {
    const cur = this.queue && this.queue[this.pos];
    return { pos: this.pos, term: cur ? cur.term.id : null, solved: !!this.solved };
  }
}
