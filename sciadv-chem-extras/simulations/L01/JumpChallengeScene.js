/**
 * JumpChallengeScene - dual-mode scene for blk-l01-s09 (2-beat content-block preview)
 * and blk-l01-s10 (mini-game@1).
 *
 * Physics: 4-rung hydrogen ladder (n = 1..4) spaced strictly proportional to
 * 1 - 1/n^2 (0, 0.75, 0.8889, 0.9375) using shared drawEnergyLadder + LabBackdrop('field')
 * + drawPhotonWave.
 * Four spectral lines in Rₑ units:
 *   A: 0.75 Rₑ   -> 2 -> 1
 *   B: 0.50 Rₑ   -> Impossible (no pair of rungs n=1..4 gives 0.50)
 *   C: 0.1875 Rₑ -> 4 -> 2
 *   D: 0.1389 Rₑ -> 3 -> 2
 *
 * Focus IDs (blk-l01-s09.md):
 *   rung-ladder, line-strip, impossible-line, jump-action
 */
import { GameBoard, mountGame, finishGame as finishGameFrame, onTap } from 'simulations/base/kit/GameFrame.js';
import { SIM_FIND_CSS, burst } from 'simulations/base/kit/SimFind.js';
import { loadColors, alpha, lighten, darken, rr, font, inkOn, clamp01, inOutSine } from 'simulations/base/kit/SimLook.js';
import { narrOn } from 'simulations/base/kit/SimNarration.js';
import { drawLabBackdrop, isLightLab, labCssTokens } from '../shared/LabBackdrop.js';
import { drawEnergyLadder, drawPhotonWave } from '../shared/BohrAtom.js';

const MAP_GAME = [
  [{ idx: 0, dwellMs: null }], // s10 mini-game@1: interactive challenge board
];
const MAP_PREVIEW = [
  [{ idx: 0, dwellMs: null }], // s09 b0: 2->1 (0.75 Rₑ) animated bracket + photon to Line A
  [{ idx: 1, dwellMs: null }], // s09 b1: 3 real jump lines highlighted + 0.50 Rₑ ? impossible shimmer
];

const LINES = Object.freeze([
  Object.freeze({ id: 'A', gap: 0.75, gapLabel: '0.75', pair: [2, 1], toneKey: 's1', toneCss: 'var(--sim-series-1)' }),
  Object.freeze({ id: 'B', gap: 0.5, gapLabel: '0.50', pair: null, toneKey: 's8', toneCss: 'var(--sim-series-8)' }),
  Object.freeze({ id: 'C', gap: 0.1875, gapLabel: '0.1875', pair: [4, 2], toneKey: 's7', toneCss: 'var(--sim-series-7)' }),
  Object.freeze({ id: 'D', gap: 0.1389, gapLabel: '0.1389', pair: [3, 2], toneKey: 's6', toneCss: 'var(--sim-series-6)' }),
]);

const RUNGS = [1, 2, 3, 4];
const ANIM_MS = 650;
const CANVAS_W = 420;
const CANVAS_H = 290;
const RE_SYM = 'R\u2091';

const reducedMotion = () => !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const calcGap = (from, to) => (1 / (to * to)) - (1 / (from * from));
const fmtGap = (val) => Number(val.toFixed(4)).toString();

const CSS = SIM_FIND_CSS + `
.jgc {
  ${labCssTokens()}
  gap: 6px;
  padding: 8px 10px;
  background: var(--sim-bg-deep);
  border-radius: var(--sim-radius-lg);
}
/* Reserve top-right height/width for Quill mascot in game mode so mascot NEVER overlaps B · 0.50 */
.jgc .gm-head {
  max-width: none;
  padding-right: 106px;
  min-height: 74px;
  display: flex;
  flex-direction: column;
  justify-content: center;
}
.jgc[data-preview="true"] .gm-head {
  padding-right: 0;
  min-height: 0;
}
.jgc .gm-head h2 { font-size: 20px; line-height: 1.2; margin: 0; }
.jgc .gm-head .sub { font-size: var(--sim-text-sm); margin: 3px 0 0; line-height: 1.25; }
.jgc[data-preview="true"] .jgc-game-sub { display: none; }

.jgc-body {
  flex: 1 1 auto;
  min-height: 0;
  display: grid;
  grid-template-columns: 382px minmax(0, 1fr);
  gap: 8px;
  align-items: stretch;
}
.jgc[data-preview="true"] .jgc-body {
  grid-template-columns: minmax(0, 1.32fr) minmax(0, 0.92fr);
}

.jgc-stage-wrap {
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: center;
  min-width: 0;
}
.jgc-canvas {
  width: 100%;
  height: auto;
  aspect-ratio: 420 / 290;
  display: block;
  border-radius: var(--sim-radius-md);
  border: var(--sim-border);
  cursor: pointer;
}
.jgc[data-preview="true"] .jgc-canvas { cursor: default; }
.jgc-narr-overlay {
  position: absolute;
  inset: 0;
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  pointer-events: none;
}
.jgc-narr-zone { border-radius: var(--sim-radius-md); }

.jgc-side {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 4px;
  min-width: 0;
}
.jgc-side[hidden] { display: none; }

.jgc-lines {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 4px;
}
.gm .jgc-line-btn {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 5px;
  min-height: 44px;
  padding: 5px 8px;
  text-align: left;
  font-size: var(--sim-text-sm);
}
.gm .jgc-line-btn[aria-pressed="true"] {
  background: var(--sim-accent);
  border-color: var(--sim-accent);
  color: var(--sim-ink-on-accent, var(--sim-bg-deep));
}
.gm .jgc-line-btn[data-state="ok"] {
  border-color: var(--sim-good);
  background: color-mix(in oklab, var(--sim-good) 16%, var(--sim-surface-raised, var(--sim-bg-surface)));
}
.gm .jgc-line-btn[data-state="ok"][aria-pressed="true"] {
  background: var(--sim-good);
  border-color: var(--sim-good);
  color: var(--sim-bg-deep);
}
.jgc-lhead { display: inline-flex; align-items: center; gap: 5px; font-weight: 800; }
.jgc-swatch { width: 10px; height: 10px; border-radius: var(--sim-radius-pill); flex: 0 0 auto; }
.jgc-lstat { font-size: var(--sim-text-sm); font-weight: 700; white-space: nowrap; }

.jgc-controls {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 5px 7px;
  border-radius: var(--sim-radius-md);
  border: var(--sim-border);
  background: var(--sim-bg-surface);
}
.jgc-row {
  display: flex;
  align-items: center;
  gap: 5px;
  flex-wrap: nowrap;
}
.jgc-row-label {
  font-size: var(--sim-text-sm);
  font-weight: 700;
  color: var(--sim-label-muted);
  min-width: 52px;
}
.gm .jgc-rung-btn {
  min-width: 44px;
  min-height: 44px;
  padding: 4px 8px;
  font-size: var(--sim-text-md);
  font-weight: 800;
  flex: 1 1 0;
}
.gm .jgc-rung-btn[aria-pressed="true"] {
  background: var(--sim-accent);
  border-color: var(--sim-accent);
  color: var(--sim-ink-on-accent, var(--sim-bg-deep));
}

.jgc-action-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 6px;
  align-items: stretch;
}
.gm .jgc-imp-btn {
  width: 100%;
  min-height: 44px;
  padding: 5px 8px;
  font-size: var(--sim-text-sm);
}
.gm .jgc-imp-btn[aria-pressed="true"] {
  background: var(--sim-error);
  border-color: var(--sim-error);
  color: var(--sim-bg-deep);
}
.jgc-check-slot { display: flex; }
.gm .jgc-check-slot .gm-check {
  width: 100%;
  min-height: 44px;
  font-size: var(--sim-text-sm);
  padding: 5px 8px;
}

.jgc-feedback {
  min-height: 30px;
  padding: 3px 8px;
  border-radius: var(--sim-radius-sm);
  border: 2px solid color-mix(in oklab, var(--sim-stroke) 60%, transparent);
  background: var(--sim-bg-cell);
  font-size: var(--sim-text-sm);
  font-weight: 600;
  color: var(--sim-label);
  display: flex;
  align-items: center;
  line-height: 1.18;
}
.jgc-feedback[data-tone="good"] {
  border-color: var(--sim-good);
  background: color-mix(in oklab, var(--sim-good) 14%, var(--sim-bg-surface));
}
.jgc-feedback[data-tone="bad"] {
  border-color: var(--sim-error);
  background: color-mix(in oklab, var(--sim-error) 14%, var(--sim-bg-surface));
}

/* Preview-mode compact card */
.jgc-preview-card {
  display: flex;
  flex-direction: column;
  gap: 7px;
  padding: 9px 10px;
  border-radius: var(--sim-radius-md);
  border: var(--sim-border);
  background: var(--sim-bg-surface);
}
.jgc-prev-line {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 6px 9px;
  border-radius: var(--sim-radius-sm);
  border: 2px solid color-mix(in oklab, var(--sim-stroke) 60%, transparent);
  background: var(--sim-bg-cell);
  font-size: var(--sim-text-sm);
  font-weight: 700;
  transition: opacity 0.25s ease, border-color 0.25s ease, background 0.25s ease;
}
.jgc-prev-line[data-dim="true"] { opacity: 0.56; }
.jgc-prev-line[data-hl="true"] {
  opacity: 1;
  border-color: var(--sim-accent);
  background: color-mix(in oklab, var(--sim-accent) 14%, var(--sim-bg-surface));
}
.jgc-prev-line[data-fake="true"] {
  opacity: 1;
  border-style: dashed;
  border-color: var(--sim-warning);
  background: color-mix(in oklab, var(--sim-warning) 14%, var(--sim-bg-surface));
}

/* Focus cues (active only during narration) */
[data-narr-on~="rung-ladder"] [data-narr="rung-ladder"],
[data-narr-on~="line-strip"] [data-narr="line-strip"],
[data-narr-on~="impossible-line"] [data-narr="impossible-line"],
[data-narr-on~="jump-action"] [data-narr="jump-action"] {
  outline: 3px solid var(--sim-annot, var(--sim-accent));
  outline-offset: 2px;
}

/* Portrait (390px phone): compact single-column fitting ladder + line cards + Check above fold, targets >= 44px rendered */
.sim-dom-root--portrait .jgc { padding: 4px 6px; gap: 3px; }
.sim-dom-root--portrait .jgc .gm-head { min-height: 28px; padding-right: 54px; }
.sim-dom-root--portrait .jgc[data-preview="true"] .gm-head { padding-right: 0; }
.sim-dom-root--portrait .jgc .gm-head h2 { font-size: 16.5px; }
.sim-dom-root--portrait .jgc .gm-head .sub { display: none; }
.sim-dom-root--portrait .jgc-body,
.sim-dom-root--portrait .jgc[data-preview="true"] .jgc-body {
  grid-template-columns: minmax(0, 1fr);
  gap: 3px;
}
.sim-dom-root--portrait .jgc-canvas { max-height: 126px; object-fit: contain; background: var(--sim-bg-surface); }
.sim-dom-root--portrait .jgc-side { gap: 3px; }
.sim-dom-root--portrait .jgc-lines { gap: 3px; }
.sim-dom-root--portrait .jgc-controls { padding: 4px 5px; gap: 3px; }
.sim-dom-root--portrait .jgc-action-row { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 4px; }
.sim-dom-root--portrait .gm .jgc-line-btn,
.sim-dom-root--portrait .gm .jgc-rung-btn,
.sim-dom-root--portrait .gm .jgc-imp-btn,
.sim-dom-root--portrait .gm .jgc-check-slot .gm-check { min-height: 48px; padding: 3px 6px; }
.sim-dom-root--portrait .jgc-feedback { min-height: 24px; padding: 2px 6px; }
.sim-dom-root--portrait .jgc-preview-card { padding: 6px 8px; gap: 5px; }
.sim-dom-root--portrait .jgc-prev-line { padding: 4px 8px; }
`;

export class JumpChallengeScene extends GameBoard {
  static WIDTH = 780;
  static HEIGHT = 388;
  static PORTRAIT_WIDTH = 340;
  static PORTRAIT_HEIGHT = 492;
  static CONTINUOUS = false;
  static BEAT_STEP_MAP = MAP_GAME;
  static BEAT_MAPS = {
    2: MAP_PREVIEW,
    1: MAP_GAME,
    0: MAP_GAME,
    [Number.MAX_SAFE_INTEGER]: MAP_GAME,
  };
  static ARIA_LABEL = 'Four-rung hydrogen energy ladder spaced as 1 - 1/n^2 beside four spectral lines in Rₑ units. Match the three real lines (0.75, 0.1875, 0.1389) to their rung pairs and mark 0.50 as impossible.';
  static OBJECTIVE = {
    prompt: { en: `Match the three real spectral lines to their rung jumps and mark 0.50 ${RE_SYM} as impossible.` },
  };

  constructor(container, config) {
    super(container, config);
    this._resetState();
  }

  _resetState() {
    this._previewMode = this.config?.mode === 'preview';
    this._picked = 'A';
    this._draftFrom = null;
    this._draftTo = null;
    this._assign = { A: null, B: null, C: null, D: null };
    this._impossible = new Set();
    this._msg = 'Pick a line, set Start n & End n, or mark Impossible.';
    this._msgTone = 'neutral';
    this._celebrated = false;
    this._palette = null;
    this._boardCanvas = null;
    this._boardCtx = null;
    this._stripHits = [];
    this._animHandle = 0;
    this._anim = null;
    this._previewStep = 0;
  }

  _isPreview() {
    return this._previewMode || this.config?.mode === 'preview';
  }

  async setup() {
    this._resetState();
    await super.setup();
    const preview = this._isPreview();

    const checkBtn = mountGame(this, {
      css: CSS,
      mascot: !preview,
      check: { label: 'Check', in: '.jgc-check-slot' },
      html: `
        <div class="gm jgc" data-preview="${preview ? 'true' : 'false'}">
          <div class="gm-head">
            <h2 id="jgc-title">${preview ? 'Preview: four-rung ladder &amp; line gaps' : 'Match each spectral line to its <b>Bohr jump</b>'}</h2>
            <p class="sub jgc-game-sub">Pick a line (${RE_SYM} units), set its starting and landing rungs, or mark the fake line impossible.</p>
          </div>
          <div class="jgc-body">
            <div class="jgc-stage-wrap">
              <canvas class="jgc-canvas" id="jgc-canvas" width="${CANVAS_W}" height="${CANVAS_H}"></canvas>
              <div class="jgc-narr-overlay" aria-hidden="true">
                <div class="jgc-narr-zone" data-narr="rung-ladder"></div>
                <div class="jgc-narr-zone"></div>
              </div>
            </div>

            <div class="jgc-side jgc-preview-side" id="jgc-preview-side"${preview ? '' : ' hidden'}>
              <div class="jgc-preview-card" data-narr="line-strip">
                ${LINES.map((ln) => `
                  <div class="jgc-prev-line" data-line="${ln.id}"${ln.id === 'B' ? ' data-narr="impossible-line"' : ''}>
                    <span class="jgc-lhead"><span class="jgc-swatch" style="background:${ln.toneCss}"></span>Line ${ln.id} · ${ln.gapLabel} ${RE_SYM}</span>
                    <span class="jgc-lstat" data-prev-stat="${ln.id}">${ln.id === 'A' ? '2 → 1' : '?'}</span>
                  </div>`).join('')}
              </div>
              <div class="jgc-feedback" data-narr="jump-action" id="jgc-prev-note">
                2 → 1 spans 0.75 ${RE_SYM}, matching Line A.
              </div>
            </div>

            <div class="jgc-side jgc-game-side" id="jgc-game-side"${preview ? ' hidden' : ''}>
              <div class="jgc-lines" role="group" aria-label="Spectral lines">
                ${LINES.map((ln) => `
                  <button type="button" class="tap btn jgc-line-btn" data-line="${ln.id}" aria-pressed="${ln.id === 'A' ? 'true' : 'false'}">
                    <span class="jgc-lhead"><span class="jgc-swatch" style="background:${ln.toneCss}"></span>${ln.id} · ${ln.gapLabel}</span>
                    <span class="jgc-lstat" data-stat="${ln.id}">?</span>
                  </button>`).join('')}
              </div>

              <div class="jgc-controls">
                <div class="jgc-row">
                  <span class="jgc-row-label">Start n</span>
                  ${RUNGS.map((n) => `<button type="button" class="tap btn jgc-rung-btn" data-role="from" data-n="${n}" aria-pressed="false">${n}</button>`).join('')}
                </div>
                <div class="jgc-row">
                  <span class="jgc-row-label">End n</span>
                  ${RUNGS.map((n) => `<button type="button" class="tap btn jgc-rung-btn" data-role="to" data-n="${n}" aria-pressed="false">${n}</button>`).join('')}
                </div>
                <div class="jgc-action-row">
                  <button type="button" class="tap btn jgc-imp-btn" id="jgc-imp" aria-pressed="false">Impossible</button>
                  <div class="jgc-check-slot"></div>
                </div>
              </div>

              <div class="jgc-feedback" id="jgc-feedback" aria-live="polite" data-tone="neutral">
                Pick a line, then set Start n and End n — or mark Impossible.
              </div>
            </div>
          </div>
        </div>`,
    });

    if (checkBtn) checkBtn.classList.add('btn');

    this._jgcEl = this.root?.querySelector?.('.jgc') ?? null;
    this._titleEl = this.root?.querySelector?.('#jgc-title') ?? null;
    this._previewSide = this.root?.querySelector?.('#jgc-preview-side') ?? null;
    this._gameSide = this.root?.querySelector?.('#jgc-game-side') ?? null;
    this._boardCanvas = this.root?.querySelector?.('#jgc-canvas') ?? null;
    this._boardCtx = this._boardCanvas?.getContext?.('2d') ?? null;
    this._palette = loadColors(this.container);
    this._elFeedback = this.root?.querySelector?.('#jgc-feedback') ?? null;
    this._elPrevNote = this.root?.querySelector?.('#jgc-prev-note') ?? null;
    this._elImp = this.root?.querySelector?.('#jgc-imp') ?? null;
    this._lineBtns = [...(this.root?.querySelectorAll?.('.jgc-line-btn') ?? [])];
    this._rungBtns = [...(this.root?.querySelectorAll?.('.jgc-rung-btn') ?? [])];
    this._prevRows = [...(this.root?.querySelectorAll?.('.jgc-prev-line') ?? [])];

    this._lineBtns.forEach((btn) => onTap(btn, () => this._selectLine(btn.dataset.line)));
    this._rungBtns.forEach((btn) => onTap(btn, () => this._tapRung(btn.dataset.role, Number(btn.dataset.n))));
    if (this._elImp) onTap(this._elImp, () => this._markImpossible());
    this._boardCanvas?.addEventListener('click', (ev) => this._onCanvasClick(ev));

    this._syncUi();
    if (preview) {
      this._enterPreviewBeat(this.stepIndex ?? 0);
    } else {
      this._drawCanvas();
    }
  }

  _applyPreviewMode(on) {
    const next = !!on;
    if (this._previewMode === next && this._jgcEl?.dataset?.preview === String(next)) return;
    this._previewMode = next;
    if (this._jgcEl?.dataset) this._jgcEl.dataset.preview = String(next);
    if (this._previewSide) this._previewSide.hidden = !next;
    if (this._gameSide) this._gameSide.hidden = next;
    if (this._titleEl) {
      this._titleEl.innerHTML = next
        ? 'Preview: four-rung ladder &amp; line gaps'
        : 'Match each spectral line to its <b>Bohr jump</b>';
    }
    if (next && this.quill) {
      this.quill.destroy?.();
      this.quill = null;
      this._scaleWrap?.classList.remove('gm-quill');
    }
    this.relayout?.();
  }

  onBeatChange(beat, beatCount) {
    // s09 is a 2-beat content-block@1 (beatCount === 2); s10 mini-game@1 calls MAX_SAFE_INTEGER or 1/0
    const isTwoBeatPreview = Number.isFinite(beatCount) && beatCount === 2;
    if (this.config?.mode === 'preview' || isTwoBeatPreview) {
      this._applyPreviewMode(true);
    }
    const maxIdx = this._isPreview() ? MAP_PREVIEW.length - 1 : 0;
    const idx = Math.max(0, Math.min(maxIdx, Math.trunc(Number.isFinite(beat) ? beat : 0)));
    this.stepIndex = idx;
    if (this.root) this.root.dataset.step = String(idx);
    if (this._isPreview()) {
      this._enterPreviewBeat(idx);
    } else {
      this._drawCanvas();
    }
    this.animateFor?.();
    this.requestUiUpdate?.();
  }

  refreshTheme() {
    super.refreshTheme?.();
    this._palette = loadColors(this.container);
    this._drawCanvas();
  }

  narrationFocus(focus) {
    narrOn(this, focus);
  }

  _enterPreviewBeat(idx) {
    this._previewStep = idx;
    if (this._elPrevNote) {
      this._elPrevNote.textContent = idx === 0
        ? `2 → 1 spans 0.75 ${RE_SYM}, matching Line A.`
        : `Three lines match real rung jumps; 0.50 ${RE_SYM} matches no pair.`;
    }
    this._prevRows.forEach((row) => {
      const id = row.dataset.line;
      row.dataset.hl = idx === 0 ? String(id === 'A') : String(id !== 'B');
      row.dataset.dim = idx === 0 ? String(id !== 'A') : 'false';
      row.dataset.fake = idx === 1 && id === 'B' ? 'true' : 'false';
      const stEl = row.querySelector('[data-prev-stat]');
      if (stEl) {
        if (idx === 0) stEl.textContent = id === 'A' ? '2 → 1 ✓' : '?';
        else stEl.textContent = id === 'B' ? '? no jump' : 'real jump';
      }
    });
    this._startAnim(idx === 0
      ? { kind: 'preview-b0', from: 2, to: 1, lineId: 'A', progress: 0 }
      : { kind: 'preview-b1', progress: 0 });
  }

  _selectLine(id) {
    if (this._isPreview()) return;
    if (!LINES.some((ln) => ln.id === id)) return;
    this._picked = id;
    const saved = this._assign[id];
    this._draftFrom = saved ? saved[0] : null;
    this._draftTo = saved ? saved[1] : null;
    const ln = LINES.find((item) => item.id === id);
    this._msg = `Line ${id} (${ln.gapLabel} ${RE_SYM}) selected — pick Start n and End n, or Impossible.`;
    this._msgTone = 'neutral';
    this._syncUi();
    this._drawCanvas();
  }

  _tapRung(role, n) {
    if (this._isPreview()) return;
    if (role === 'from') this._draftFrom = n;
    else this._draftTo = n;

    if (this._draftFrom && this._draftTo) {
      const from = this._draftFrom;
      const to = this._draftTo;
      if (to >= from) {
        this._msg = `A fall goes downward: pick End n below Start n = ${from}.`;
        this._msgTone = 'bad';
        this._syncUi();
        this._drawCanvas();
        return;
      }

      const id = this._picked;
      const ln = LINES.find((item) => item.id === id);
      const actual = calcGap(from, to);
      this._impossible.delete(id);
      this._assign[id] = [from, to];

      if (ln.pair && Math.abs(actual - ln.gap) < 0.002) {
        this._msg = `Match! ${from} → ${to} gives ${fmtGap(actual)} ${RE_SYM} for Line ${id}.`;
        this._msgTone = 'good';
        this._startAnim({ kind: 'match', from, to, lineId: id, toneKey: ln.toneKey, progress: 0 });
        this._checkWinAuto();
      } else {
        // Uniform neutral miss message across all lines (zero tell on Line B)
        this._msg = `${from} → ${to} gives ${fmtGap(actual)} ${RE_SYM}, not ${ln.gapLabel} ${RE_SYM} — try another pair or check if any pair matches.`;
        this._msgTone = 'bad';
        this._startAnim({ kind: 'mismatch', from, to, lineId: id, actual, progress: 0 });
      }
    } else {
      this._msg = this._draftFrom
        ? `Start n = ${this._draftFrom} chosen — now pick a lower End n.`
        : `End n = ${this._draftTo} chosen — now pick a higher Start n.`;
      this._msgTone = 'neutral';
    }
    this._syncUi();
    this._drawCanvas();
  }

  _markImpossible() {
    if (this._isPreview()) return;
    const id = this._picked;
    const ln = LINES.find((item) => item.id === id);
    this._assign[id] = null;
    this._draftFrom = null;
    this._draftTo = null;
    this._impossible.add(id);

    if (ln.pair === null) {
      this._msg = `Correct! No rung pair (n = 1..4) has a ${ln.gapLabel} ${RE_SYM} gap.`;
      this._msgTone = 'good';
      this._startAnim({ kind: 'impossible', lineId: id, progress: 0 });
      this._checkWinAuto();
    } else {
      this._msg = `Wait — check if a pair on n = 1..4 can give ${ln.gapLabel} ${RE_SYM}.`;
      this._msgTone = 'bad';
      this._startAnim({ kind: 'impossible', lineId: id, progress: 0 });
    }
    this._syncUi();
    this._drawCanvas();
  }

  _isLineSolved(ln) {
    if (ln.pair === null) return this._impossible.has(ln.id);
    const pair = this._assign[ln.id];
    return !!pair && pair[0] === ln.pair[0] && pair[1] === ln.pair[1];
  }

  checkObjective() {
    const unsolved = LINES.filter((ln) => !this._isLineSolved(ln));
    if (unsolved.length === 0) {
      this.celebrate();
      return { ok: true };
    }
    const names = unsolved.map((ln) => `Line ${ln.id}`).join(', ');
    return {
      ok: false,
      hint: `Check ${names}: match each real line to its exact rung gap and mark 0.50 ${RE_SYM} impossible.`,
    };
  }

  finishGame() {
    finishGameFrame(this);
  }

  celebrate() {
    if (this._celebrated) return;
    this._celebrated = true;
    if (this.root) burst(this.root, 28, this._boardCanvas ?? this.root);
    this.quill?.celebrate?.('All 4 lines solved!');
  }

  _checkWinAuto() {
    if (LINES.every((ln) => this._isLineSolved(ln))) {
      this.celebrate();
      this.finishGame();
    }
  }

  _syncUi() {
    if (this._isPreview()) return;
    this._lineBtns.forEach((btn) => {
      const id = btn.dataset.line;
      const ln = LINES.find((item) => item.id === id);
      const solved = this._isLineSolved(ln);
      btn.setAttribute('aria-pressed', String(this._picked === id));
      btn.dataset.state = solved ? 'ok' : 'open';
      const stEl = btn.querySelector(`[data-stat="${id}"]`);
      if (stEl) {
        if (this._impossible.has(id)) stEl.textContent = solved ? '✕ Fake ✓' : '✕';
        else if (this._assign[id]) stEl.textContent = `${this._assign[id][0]}→${this._assign[id][1]}${solved ? ' ✓' : ''}`;
        else stEl.textContent = '?';
      }
    });

    this._rungBtns.forEach((btn) => {
      const role = btn.dataset.role;
      const n = Number(btn.dataset.n);
      const on = role === 'from' ? this._draftFrom === n : this._draftTo === n;
      btn.setAttribute('aria-pressed', String(on));
    });

    if (this._elImp) {
      this._elImp.setAttribute('aria-pressed', String(this._impossible.has(this._picked)));
    }

    if (this._elFeedback) {
      this._elFeedback.textContent = this._msg;
      this._elFeedback.dataset.tone = this._msgTone;
    }
  }

  _onCanvasClick(ev) {
    if (this._isPreview()) return;
    if (!this._boardCanvas || !this._stripHits.length) return;
    const rect = this._boardCanvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const px = ((ev.clientX - rect.left) / rect.width) * CANVAS_W;
    const py = ((ev.clientY - rect.top) / rect.height) * CANVAS_H;
    for (const hit of this._stripHits) {
      if (px >= hit.x && px <= hit.x + hit.w && py >= hit.y && py <= hit.y + hit.h) {
        this._selectLine(hit.id);
        return;
      }
    }
  }

  _cancelAnim() {
    if (this._animHandle) {
      cancelAnimationFrame(this._animHandle);
      this._animHandle = 0;
    }
  }

  _startAnim(spec) {
    this._cancelAnim();
    this._anim = { ...spec, progress: 0 };
    if (reducedMotion()) {
      this._anim.progress = 1;
      this._drawCanvas();
      return;
    }
    this.animateFor?.(ANIM_MS + 120);
    let t0 = null;
    const stepFrame = (ts) => {
      if (t0 === null) t0 = ts;
      const frac = clamp01((ts - t0) / ANIM_MS);
      this._anim = { ...spec, progress: frac };
      this._drawCanvas();
      if (frac < 1) {
        this._animHandle = requestAnimationFrame(stepFrame);
      } else {
        this._animHandle = 0;
      }
    };
    this._animHandle = requestAnimationFrame(stepFrame);
  }

  _drawCanvas() {
    const ctx = this._boardCtx;
    if (!ctx) return;
    const pal = this._palette || loadColors(this.container);
    if (!pal) return;
    const light = isLightLab(pal);

    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);

    // Shared Quill depth field backdrop
    drawLabBackdrop(ctx, CANVAS_W, CANVAS_H, pal, { mode: 'field', seed: 27, specks: 8 });

    // Left half: true 1 - 1/n^2 Bohr energy ladder
    const ladderRect = { x: 8, y: 26, w: 192, h: 252 };
    let jumpOpts = null;
    if (this._anim && (this._anim.kind === 'preview-b0' || this._anim.kind === 'match' || this._anim.kind === 'mismatch')) {
      const isBad = this._anim.kind === 'mismatch';
      const ln = LINES.find((item) => item.id === this._anim.lineId);
      const gapVal = calcGap(this._anim.from, this._anim.to);
      jumpOpts = {
        from: this._anim.from,
        to: this._anim.to,
        progress: this._anim.progress,
        colorToken: isBad ? 'error' : (ln?.toneKey ?? 's1'),
        badgeText: `${fmtGap(gapVal)} ${RE_SYM}`,
      };
    } else if (!this._isPreview()) {
      const curPair = this._assign[this._picked];
      const ln = LINES.find((item) => item.id === this._picked);
      if (curPair && curPair[0] > curPair[1]) {
        const solved = this._isLineSolved(ln);
        jumpOpts = {
          from: curPair[0],
          to: curPair[1],
          progress: 1,
          colorToken: solved ? ln.toneKey : 'error',
          badgeText: `${fmtGap(calcGap(curPair[0], curPair[1]))} ${RE_SYM}`,
        };
      }
    }

    const ladderInfo = drawEnergyLadder(ctx, ladderRect, pal, {
      maxN: 4,
      showInfinity: false,
      jump: jumpOpts,
      labelSize: 16,
    });

    // Preview b1: draw all 3 real jump arrows cleanly on the ladder to contrast with the fake 0.50 Rₑ line
    const animProg = this._anim?.progress ?? 1;
    const pulse = Math.sin(animProg * Math.PI);
    const previewB1 = this._isPreview() && this._previewStep === 1;
    if (previewB1) {
      const realJumps = [
        { from: 2, to: 1, xOff: 0.25, col: pal.s1 },
        { from: 4, to: 2, xOff: 0.56, col: pal.s7 },
        { from: 3, to: 2, xOff: 0.80, col: pal.s6 },
      ];
      const rx0 = ladderRect.x + Math.max(52, Math.round(16 * 2.55)) + 12;
      const rSpan = ladderRect.w - (rx0 - ladderRect.x) - 10;
      const eased = inOutSine(animProg);
      for (const rj of realJumps) {
        const ax = rx0 + rSpan * rj.xOff;
        const y0 = ladderInfo.rungY[rj.from];
        const y1 = ladderInfo.rungY[rj.to];
        const curY = y0 + (y1 - y0) * eased;
        ctx.strokeStyle = alpha(rj.col, 0.3);
        ctx.lineWidth = 8;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(ax, y0);
        ctx.lineTo(ax, curY);
        ctx.stroke();
        ctx.strokeStyle = rj.col;
        ctx.lineWidth = 3.2;
        ctx.stroke();
        if (curY - y0 > 6) {
          ctx.fillStyle = rj.col;
          ctx.beginPath();
          ctx.moveTo(ax, curY);
          ctx.lineTo(ax - 5, curY - 8);
          ctx.lineTo(ax + 5, curY - 8);
          ctx.closePath();
          ctx.fill();
        }
      }
    }

    // Section titles
    ctx.font = font(pal, 700, 15.5, true);
    ctx.fillStyle = pal.labelMuted;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('H ladder (1 − 1/n²)', 12, 6);

    // Right half: 4-line spectral strip on 0..1 Rₑ axis
    const stripX = 248;
    const stripTop = 42;
    const stripBot = 264;
    const stripW = 160;
    const yOfGap = (g) => stripBot - g * (stripBot - stripTop);

    ctx.fillStyle = pal.labelMuted;
    ctx.fillText(`Gap strip (${RE_SYM})`, stripX - 4, 6);

    // Dark spectroscope strip backing
    const wellBg = light ? darken(pal.stroke, 0.58) : darken(pal.bgDeep, 0.42);
    const wellInk = inkOn(pal, wellBg);
    rr(ctx, stripX - 6, stripTop - 11, stripW + 10, (stripBot - stripTop) + 24, 11);
    ctx.fillStyle = wellBg;
    ctx.fill();
    ctx.strokeStyle = alpha(pal.stroke, 0.75);
    ctx.lineWidth = 2;
    ctx.stroke();

    // Scale axis 0..1
    ctx.strokeStyle = alpha(wellInk, 0.45);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(stripX + 8, stripTop);
    ctx.lineTo(stripX + 8, stripBot);
    ctx.stroke();

    ctx.font = font(pal, 700, 15, true);
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (const tick of [0, 0.25, 0.5, 0.75, 1]) {
      const ty = yOfGap(tick);
      ctx.strokeStyle = alpha(wellInk, 0.45);
      ctx.beginPath();
      ctx.moveTo(stripX + 4, ty);
      ctx.lineTo(stripX + 12, ty);
      ctx.stroke();
      ctx.fillStyle = pal.label;
      ctx.fillText(tick === 0 || tick === 1 ? String(tick) : tick.toFixed(2), stripX - 9, ty);
    }

    // Draw the 4 lines (with slight label offset for close C=0.1875 & D=0.1389)
    this._stripHits = [];

    LINES.forEach((ln) => {
      const trueY = yOfGap(ln.gap);
      const labelY = ln.id === 'C' ? trueY - 8 : ln.id === 'D' ? trueY + 9 : trueY;
      const lineCol = pal[ln.toneKey] ?? pal.accent;
      const brightLineCol = lighten(lineCol, light ? 0.16 : 0.18);
      const isPicked = !this._isPreview() && this._picked === ln.id;
      const solved = this._isLineSolved(ln);
      const isFake = ln.pair === null;
      const isHot = (this._anim?.lineId === ln.id) || (previewB1 && !isFake);

      this._stripHits.push({ id: ln.id, x: stripX + 8, y: labelY - 14, w: stripW - 8, h: 28 });

      if (isPicked) {
        rr(ctx, stripX + 14, labelY - 13, stripW - 16, 26, 8);
        ctx.fillStyle = alpha(brightLineCol, 0.22);
        ctx.fill();
        ctx.strokeStyle = brightLineCol;
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      // Spectral line bar at EXACT gap height
      const glowW = isHot ? 8 + pulse * 5 : (solved ? 7 : 4);
      ctx.strokeStyle = alpha(brightLineCol, isHot ? 0.55 : (solved ? 0.44 : 0.28));
      ctx.lineWidth = glowW;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(stripX + 16, trueY);
      ctx.lineTo(stripX + 74, trueY);
      ctx.stroke();

      ctx.strokeStyle = isFake && (previewB1 || this._impossible.has(ln.id))
        ? lighten(pal.warning, 0.2)
        : brightLineCol;
      ctx.lineWidth = isPicked || solved ? 3.8 : 2.8;
      if (isFake && (previewB1 || this._impossible.has(ln.id))) ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(stripX + 16, trueY);
      ctx.lineTo(stripX + 74, trueY);
      ctx.stroke();
      ctx.setLineDash([]);

      // Solid coloured letter badge
      const badgeCx = stripX + 87;
      ctx.beginPath();
      ctx.arc(badgeCx, labelY, 10, 0, Math.PI * 2);
      ctx.fillStyle = lineCol;
      ctx.fill();
      ctx.font = font(pal, 800, 13.5, true);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = inkOn(pal, lineCol);
      ctx.fillText(ln.id, badgeCx, labelY + 0.5);

      let badge = `${ln.gapLabel}`;
      let badgeCol = wellInk;
      if (this._isPreview()) {
        if (this._previewStep === 0 && ln.id === 'A') { badge = '0.75 ✓'; badgeCol = lighten(pal.good, 0.25); }
        else if (previewB1 && isFake) { badge = '? fake'; badgeCol = lighten(pal.warning, 0.25); }
        else if (previewB1 && !isFake) { badge = 'real ✓'; badgeCol = lighten(pal.good, 0.25); }
      } else if (solved) {
        badge = isFake ? '✕ Fake' : `${ln.pair[0]}→${ln.pair[1]} ✓`;
        badgeCol = isFake ? lighten(pal.warning, 0.25) : lighten(pal.good, 0.25);
      } else if (this._impossible.has(ln.id)) {
        badge = '✕?';
        badgeCol = lighten(pal.error, 0.25);
      }
      ctx.font = font(pal, 700, 13.5, true);
      ctx.textAlign = 'left';
      ctx.fillStyle = badgeCol;
      ctx.fillText(badge, stripX + 100, labelY + 0.5);

      // Shimmer highlight box on fake 0.50 line during preview b1
      if (previewB1 && isFake) {
        const ringAlpha = 0.55 + 0.45 * pulse;
        ctx.strokeStyle = alpha(lighten(pal.warning, 0.2), ringAlpha);
        ctx.lineWidth = 2.6;
        ctx.setLineDash([5, 3]);
        rr(ctx, stripX + 14, trueY - 13, stripW - 16, 26, 8);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    });

    // Animated wavy photon flying from ladder jump midpoint to target spectral line
    if (this._anim && (this._anim.kind === 'preview-b0' || this._anim.kind === 'match')) {
      const ln = LINES.find((item) => item.id === this._anim.lineId);
      const yFrom = ladderInfo.rungY[this._anim.from];
      const yTo = ladderInfo.rungY[this._anim.to];
      if (ln && yFrom != null && yTo != null) {
        const startX = ladderRect.x + ladderRect.w - 4;
        const startY = (yFrom + yTo) * 0.5;
        const endX = stripX + 16;
        const endY = yOfGap(ln.gap);
        const eased = inOutSine(animProg);
        const headU = Math.min(1, 0.25 + eased * 0.75);
        const tailU = Math.max(0, headU - 0.58);
        const p0x = startX + (endX - startX) * tailU;
        const p0y = startY + (endY - startY) * tailU;
        const p1x = startX + (endX - startX) * headU;
        const p1y = startY + (endY - startY) * headU;
        drawPhotonWave(ctx, pal, p0x, p0y, p1x, p1y, {
          colorToken: ln.toneKey,
          amp: 5.5,
          cycles: 3.5,
          phase: eased * Math.PI * 3,
          width: 3,
        });
      }
    }

    // Animated electron bead falling down the ladder during match / preview-b0
    if (this._anim && (this._anim.kind === 'preview-b0' || this._anim.kind === 'match')) {
      const yFrom = ladderInfo.rungY[this._anim.from];
      const yTo = ladderInfo.rungY[this._anim.to];
      if (yFrom != null && yTo != null) {
        const eased = inOutSine(animProg);
        const ex = ladderRect.x + 104;
        const ey = yFrom + (yTo - yFrom) * eased;
        ctx.beginPath();
        ctx.arc(ex, ey, 6.5, 0, Math.PI * 2);
        ctx.fillStyle = pal.accent;
        ctx.fill();
        ctx.strokeStyle = inkOn(pal, pal.accent);
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  testState() {
    return {
      mode: this._isPreview() ? 'preview' : 'game',
      step: this.stepIndex ?? 0,
      picked: this._picked,
      A: this._assign.A ? `${this._assign.A[0]}-${this._assign.A[1]}` : (this._impossible.has('A') ? 'impossible' : 'unset'),
      B: this._assign.B ? `${this._assign.B[0]}-${this._assign.B[1]}` : (this._impossible.has('B') ? 'impossible' : 'unset'),
      C: this._assign.C ? `${this._assign.C[0]}-${this._assign.C[1]}` : (this._impossible.has('C') ? 'impossible' : 'unset'),
      D: this._assign.D ? `${this._assign.D[0]}-${this._assign.D[1]}` : (this._impossible.has('D') ? 'impossible' : 'unset'),
      ok: LINES.every((ln) => this._isLineSolved(ln)),
    };
  }

  destroy() {
    this._cancelAnim();
    this._jgcEl = null;
    this._titleEl = null;
    this._previewSide = null;
    this._gameSide = null;
    this._boardCanvas = null;
    this._boardCtx = null;
    this._lineBtns = [];
    this._rungBtns = [];
    this._prevRows = [];
    super.destroy();
  }
}
