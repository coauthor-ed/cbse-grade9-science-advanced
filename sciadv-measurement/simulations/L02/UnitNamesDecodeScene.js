/**
 * UnitNamesDecodeScene - blk-l02-s04 (measurement, lesson L02).
 * The kit decoder board in decode mode: centimetre, then kilogram, taken to
 * pieces (centi = hundredth + metre = measure; kilo = thousand + gram = a
 * small weight). The learner reads the pieces and picks the body they
 * describe; a wrong pick bounces once with the glossary hint, a right pick
 * assembles the name. Every piece card, face and meaning comes from
 * glossary.json ids centimetre and kilogram - nothing inline, no arithmetic:
 * the pieces describe the name, so no conversion ever appears.
 * The slide's beats drive the rounds (beat 0 = centimetre, beat 1 = kilogram)
 * via onBeatChange. No timers; every pick ends settled.
 */
import { NameDecoderScene } from 'simulations/base/kit/NameDecoderScene.js';

export class UnitNamesDecodeScene extends NameDecoderScene {
  static ARIA_LABEL = 'Take the unit names apart: centimetre and kilogram, from their word pieces';
  static CONFIG = {
    ariaLabel: 'Take the unit names apart: centimetre and kilogram, from their word pieces',
    mode: 'decode',
    noun: 'unit',
    terms: ['centimetre', 'kilogram'],
    pool: [],
  };

  // Real chip row above the kit board: the kit mounts its board with innerHTML,
  // so per-beat change must live in nodes the harness can see.
  async setup() {
    await super.setup();
    this.injectStyle(`
      .und-chips { display: flex; flex-wrap: wrap; gap: var(--sim-space-2); padding: var(--sim-space-2) var(--sim-space-3) 0; }
      .und-chip { padding: 2px 10px; border-radius: var(--sim-radius-pill); border: 1px solid var(--sim-border); background: var(--sim-bg-surface); color: var(--sim-label-muted); font-size: var(--sim-text-sm); }
      .und-chip.und-now { border-color: var(--sim-accent); color: var(--sim-label); font-weight: 600; }
      .und-chip.und-done { border-color: var(--sim-good); background: var(--sim-good); color: var(--sim-bg-surface); }
      .ek-root { display: flex; flex-direction: column; }
      .ek-board { flex: 1 1 auto; min-height: 0; }
    `);
    this.chipRow = document.createElement('div');
    this.chipRow.className = 'und-chips';
    this.chipRow.setAttribute('aria-label', 'Names in this practice');
    this.root.insertBefore(this.chipRow, this.board);
    this._syncChips();
  }

  _syncChips() {
    if (!this.chipRow) return;
    const names = this.items?.length
      ? this.items.map((t) => t.term)
      : (this.cfg.terms || []).map(String);
    this.chipRow.replaceChildren();
    names.forEach((name, i) => {
      const chip = document.createElement('span');
      const now = i === this.pos;
      const done = i < this.pos || (now && this.solved);
      chip.className = 'und-chip' + (now ? ' und-now' : '') + (done ? ' und-done' : '');
      chip.textContent = name;
      this.chipRow.appendChild(chip);
    });
    this.root.setAttribute('data-step', String(this.pos));
  }

  _render() {
    super._render();
    this._syncChips();
  }

  // Beat 0 is the centimetre round, beat 1 the kilogram round; a fresh mount
  // may open straight on beat 1 (resumed lesson), so jump, never step through.
  onBeatChange(beat) {
    const max = Math.max(0, (this.items?.length || this.cfg.terms?.length || 1) - 1);
    const at = Math.max(0, Math.min(beat, max));
    if (at === this.pos) {
      this._syncChips();
      return;
    }
    this.pos = at;
    if (this.items?.length) {
      this._reset();
      this._render();
    } else {
      this._syncChips();
    }
  }

  /** Plain values for the test harness: which round is live and its state. */
  testState() {
    const cur = this.queue && this.queue[this.pos];
    return { pos: this.pos, term: cur ? cur.term.id : null, solved: !!this.solved };
  }
}
