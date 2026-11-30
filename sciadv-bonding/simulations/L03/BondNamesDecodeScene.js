/**
 * BondNamesDecodeScene - blk-l03-s07 (sciadv-bonding, lesson L03).
 * Thin NameDecoderScene subclass in decode mode fed by glossary.json:
 * delocalised (de + localis), malleability (malle), ductility (duct).
 *
 * Layout & Focus fixes:
 *  - WIDTH = 500 (<= 520 for split-pane right), HEIGHT = 416, PORTRAIT_WIDTH = 380,
 *    PORTRAIT_HEIGHT = 344 with compact header & 3-col portrait choice grid so
 *    portrait text (>= 17px CSS) renders >= 12.5px on 390x844 even with the Focus banner.
 *  - data-narr="decoder-board" on the board element + wireNarrationFocus for 0 CUE-UNKNOWN.
 *  - High-contrast light & dark tokens (>= 4.5:1) via applyToneInks().
 */
import { NameDecoderScene } from 'simulations/base/kit/NameDecoderScene.js';
import { applyToneInks } from 'simulations/base/kit/SimLookDom.js';
import { wireNarrationFocus } from '../shared/QuillHost.js';

export class BondNamesDecodeScene extends NameDecoderScene {
  static WIDTH = 500;
  static HEIGHT = 416;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 344;
  static MIN_SCALE = 1.0;
  static ARIA_LABEL = 'Take three name words apart: delocalised, malleability and ductility, read from their pieces';
  static CONFIG = {
    ariaLabel: 'Take three name words apart: delocalised, malleability and ductility, read from their pieces',
    mode: 'decode',
    noun: 'material',
    terms: ['delocalised', 'malleability', 'ductility'],
    pool: [],
  };

  async setup() {
    this._narrCss = wireNarrationFocus(this, ['decoder-board']);
    await super.setup();
    if (this.board) this.board.setAttribute('data-narr', 'decoder-board');
    this.injectStyle((this._narrCss || '') + `
      .ek-root { display:flex; flex-direction:column; padding:10px 12px; }
      .bnd-steps { display:flex; flex-wrap:wrap; gap:6px; padding:0 0 6px; }
      .bnd-step { padding:2px 10px; border-radius:var(--sim-radius-pill); border:2px solid var(--sim-stroke); background:var(--sim-bg-surface); color:var(--sim-label); font-size:14px; font-weight:800; line-height:1.25; }
      .bnd-step.bnd-now { border-color:var(--sim-accent); color:var(--sim-label); box-shadow:0 2.5px 0 var(--sim-accent); }
      .bnd-step.bnd-done { border-color:var(--sim-good); background:var(--sim-good); color:var(--sim-ink-on-good, var(--sim-bg-deep)); }
      .ek-board.nd-board { flex:1 1 auto; min-height:0; gap:8px; }
      .ek-head { gap:6px 10px; }
      .ek-title { font-size:17px; line-height:1.15; }
      .nd-stage { gap:8px; }
      .nd-prompt { font-size:15px; line-height:1.25; }
      .nd-sub { font-size:14px; }
      .nd-pieces { gap:6px; }
      .nd-piece { min-width:78px; padding:5px 10px; gap:1px; }
      .nd-piece b { font-size:17px; color:var(--sim-label); }
      .nd-piece span { font-size:14px; color:var(--sim-label-muted); }
      .nd-plus { font-size:17px; }
      .nd-opts { grid-template-columns:repeat(3,minmax(0,1fr)); gap:8px; }
      .nd-opt { min-height:76px; padding:6px 6px; gap:4px; border:2px solid var(--sim-stroke); background:var(--sim-bg-surface); color:var(--sim-label); font-size:14px; font-weight:700; line-height:1.2; }
      .nd-opt .ek-av { width:38px; height:38px; }
      .nd-opt.nd-yes { border-color:var(--sim-good); background:var(--sim-good); color:var(--sim-ink-on-good, var(--sim-bg-deep)); }
      .nd-opt.nd-no { border-color:var(--sim-warning); background:var(--sim-bg-cell); color:var(--sim-label); }
      .nd-msg { padding:6px 10px; font-size:14px; line-height:1.25; color:var(--sim-label); }
      .nd-name { padding:8px 10px; gap:10px; }
      .nd-name .ek-av { width:44px; height:44px; }
      .nd-word { font-size:20px; color:var(--sim-label); }
      .nd-word i { color:var(--sim-accent); }
      .nd-plain { font-size:14px; }
      .nd-means { font-size:14px; line-height:1.3; color:var(--sim-label); }
      .nd-foot { min-height:44px; }
      .nd-foot .ek-btn { min-height:44px; font-size:15px; }
      .sim-dom-root--portrait .ek-root,
      .ek-root.sim-dom-root--portrait { padding:3px 6px; }
      .sim-dom-root--portrait .bnd-steps { gap:4px; padding:0 0 2px; }
      .sim-dom-root--portrait .bnd-step { padding:1px 7px; font-size:17px; line-height:1.1; }
      .sim-dom-root--portrait .ek-board.nd-board { gap:2px; }
      .sim-dom-root--portrait .ek-title { font-size:18px; line-height:1.08; }
      .sim-dom-root--portrait .nd-stage { gap:3px; }
      .sim-dom-root--portrait .nd-prompt { font-size:17px; line-height:1.1; }
      .sim-dom-root--portrait .nd-sub { font-size:17px; line-height:1.1; }
      .sim-dom-root--portrait .nd-pieces { gap:4px; }
      .sim-dom-root--portrait .nd-piece { min-width:72px; padding:2px 7px; gap:0; }
      .sim-dom-root--portrait .nd-piece b { font-size:18px; line-height:1.08; }
      .sim-dom-root--portrait .nd-piece span { font-size:17px; line-height:1.1; }
      .sim-dom-root--portrait .nd-plus { font-size:18px; }
      .sim-dom-root--portrait .nd-opts { grid-template-columns:repeat(3,minmax(0,1fr)); gap:4px; }
      .sim-dom-root--portrait .nd-opt { min-height:52px; padding:2px 2px; gap:1px; font-size:17px; line-height:1.08; }
      .sim-dom-root--portrait .nd-opt .ek-av { width:20px; height:20px; }
      .sim-dom-root--portrait .nd-msg { padding:2px 6px; font-size:17px; line-height:1.08; }
      .sim-dom-root--portrait .nd-name { padding:3px 6px; gap:6px; }
      .sim-dom-root--portrait .nd-name .ek-av { width:28px; height:28px; }
      .sim-dom-root--portrait .nd-word { font-size:19px; line-height:1.08; }
      .sim-dom-root--portrait .nd-plain { font-size:17px; line-height:1.08; }
      .sim-dom-root--portrait .nd-means { font-size:17px; line-height:1.1; }
      .sim-dom-root--portrait .nd-row { padding:2px 6px; gap:6px; }
      .sim-dom-root--portrait .nd-row .ek-av { width:26px; height:26px; }
      .sim-dom-root--portrait .nd-row b,
      .sim-dom-root--portrait .nd-row span { font-size:17px; line-height:1.1; }
      .sim-dom-root--portrait .nd-foot { min-height:44px; }
      .sim-dom-root--portrait .nd-foot .ek-btn { min-height:44px; font-size:17px; }
    `);
    this.stepRow = document.createElement('div');
    this.stepRow.className = 'bnd-steps';
    this.stepRow.setAttribute('aria-label', 'Words in this practice');
    if (this.root && this.board) this.root.insertBefore(this.stepRow, this.board);
    applyToneInks(this.root);
    this._syncSteps();
    this._fit();
  }

  refreshTheme() {
    if (this.root) applyToneInks(this.root);
  }

  /** One pill per term: its pieces while pending, its name once decoded. */
  _syncSteps() {
    if (!this.stepRow) return;
    const n = this.items?.length || this.cfg.terms.length;
    this.stepRow.replaceChildren();
    for (let i = 0; i < n; i++) {
      const t = this.items?.[i];
      const now = i === this.pos;
      const done = i < this.pos || (now && this.solved);
      const chip = document.createElement('span');
      chip.className = 'bnd-step' + (now ? ' bnd-now' : '') + (done ? ' bnd-done' : '');
      chip.textContent = !t ? '\u2026' : done ? t.term : (t.roots || []).map((r) => r.part).join(' + ');
      this.stepRow.appendChild(chip);
    }
    this.root?.setAttribute('data-step', String(this.pos));
  }

  _render() {
    super._render();
    if (this.board && !this.board.getAttribute('data-narr')) {
      this.board.setAttribute('data-narr', 'decoder-board');
    }
    if (this.root) applyToneInks(this.root);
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

  /** Plain values for the test harness: which word is live, the order, whether it is decoded. */
  testState() {
    const cur = this.queue && this.queue[this.pos];
    const ids = this.items?.length ? this.items.map((t) => t.id) : (this.cfg.terms || []);
    return {
      pos: this.pos,
      term: cur ? cur.term.id : (ids[this.pos] ?? null),
      order: ids.join(','),
      solved: !!this.solved,
      hasNarr: this.board?.getAttribute('data-narr') === 'decoder-board',
    };
  }
}
