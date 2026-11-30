/**
 * SeparateDyeChallengeScene - blk-l02-s07 (mini-game@1).
 * Playable-in-seconds column chromatography challenge built on GameBoard + Canvas
 * using shared LabBackdrop('bench') and ChromatoColumn.
 *
 * Pre-packed column (bottom + top glass wool ready) with clean controls:
 *   Packing (Short | Tall), Solvent (1 pour | 2 pours), Run, Swap flask, Check my answer, Reset.
 * Unified dye speed order: yellow-green (fastest) -> blue (medium) -> red (slowest).
 * Zero timers: pauses cleanly after each band on Tall packing so the learner taps Swap flask.
 *
 * Focus IDs:
 *   challenge-column, packing-picker, solvent-picker, flask-tray
 */
import { GameBoard, mountGame, finishGame as finishGameFrame, onTap } from 'simulations/base/kit/GameFrame.js';
import { SIM_FIND_CSS, burst } from 'simulations/base/kit/SimFind.js';
import { loadColors, mix, clamp01, inOutSine } from 'simulations/base/kit/SimLook.js';
import { narrOn } from 'simulations/base/kit/SimNarration.js';
import { drawLabBackdrop, labCssTokens } from '../shared/LabBackdrop.js';
import { drawChromatoColumn } from '../shared/ChromatoColumn.js';

const MAP_GAME = [[{ idx: 0, dwellMs: null }]];
const CANVAS_W = 380;
const CANVAS_H = 278;
const SEG_MS = 760;
const SETTLE_MS = 520;

const DYES = Object.freeze({
  yg: Object.freeze({ key: 'yg', name: 'Yellow-green', short: 'Y-green', css: 'color-mix(in oklab, var(--sim-series-3) 60%, var(--sim-gold))' }),
  b: Object.freeze({ key: 'b', name: 'Blue', short: 'Blue', css: 'var(--sim-series-1)' }),
  r: Object.freeze({ key: 'r', name: 'Red', short: 'Red', css: 'var(--sim-series-6)' }),
});

const reducedMotion = () => !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

function dyePaletteColor(pal, key) {
  if (key === 'yg') return mix(pal.s3, pal.gold, 0.45);
  if (key === 'b') return pal.s1;
  if (key === 'r') return pal.s6;
  return pal.water;
}

function blendKeys(pal, keys) {
  if (!keys || !keys.length) return pal.water;
  let out = dyePaletteColor(pal, keys[0]);
  for (let i = 1; i < keys.length; i++) {
    out = mix(out, dyePaletteColor(pal, keys[i]), 1 / (i + 1));
  }
  return out;
}

const CSS = SIM_FIND_CSS + `
.sdc {
  ${labCssTokens()}
  gap: 5px;
  padding: 6px 10px;
  background: var(--sim-bg-deep);
  border-radius: var(--sim-radius-lg);
}
/* Reserve top-right safe space (>= 76px) so Quill mascot NEVER overlaps cards or controls */
.sdc .gm-head {
  max-width: none;
  padding-right: 110px;
  min-height: 76px;
  display: flex;
  flex-direction: column;
  justify-content: center;
}
.sdc .gm-head h2 {
  font-size: 20px;
  line-height: 1.16;
  margin: 0;
}
.sdc .gm-head .sub {
  font-size: 14px;
  margin: 2px 0 0;
  line-height: 1.2;
}

.sdc-body {
  flex: 1 1 auto;
  min-height: 0;
  display: grid;
  grid-template-columns: 336px minmax(0, 1fr);
  gap: 8px;
  align-items: stretch;
}

.sdc-stage-wrap {
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: center;
  min-width: 0;
  border-radius: var(--sim-radius-md);
}
.sdc-canvas {
  width: 100%;
  height: auto;
  aspect-ratio: 380 / 278;
  display: block;
  border-radius: var(--sim-radius-md);
  border: var(--sim-border);
}

.sdc-side {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 4px;
  min-width: 0;
}

.sdc-pickers {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 5px 7px;
  border-radius: var(--sim-radius-md);
  border: var(--sim-border);
  background: var(--sim-bg-surface);
}
.sdc-row {
  display: flex;
  align-items: center;
  gap: 5px;
  border-radius: var(--sim-radius-sm);
}
.sdc-row-lbl {
  font-size: 14px;
  font-weight: 800;
  color: var(--sim-label-muted);
  min-width: 60px;
}
.gm .sdc-opt {
  flex: 1 1 0;
  min-height: 44px;
  padding: 4px 8px;
  font-size: 14px;
  font-weight: 800;
}
.gm .sdc-opt[aria-pressed="true"] {
  background: var(--sim-accent);
  border-color: var(--sim-accent);
  color: var(--sim-ink-on-accent, var(--sim-bg-deep));
}

.sdc-actions {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 5px;
}
.gm .sdc-act {
  width: 100%;
  min-height: 44px;
  padding: 4px 8px;
  font-size: 14px;
  font-weight: 800;
}
.gm .sdc-act--primary {
  background: var(--sim-accent);
  border-color: var(--sim-accent);
  color: var(--sim-ink-on-accent, var(--sim-bg-deep));
}
.gm .sdc-act--swap[data-ready="true"] {
  background: var(--sim-good);
  border-color: var(--sim-good);
  color: var(--sim-bg-deep);
}
.sdc-check-slot {
  display: flex;
}
.gm .sdc-check-slot .gm-check {
  width: 100%;
  min-height: 44px;
  font-size: 14px;
  padding: 4px 8px;
}

.sdc-tray {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 4px;
  border-radius: var(--sim-radius-md);
}
.sdc-fslot {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1px;
  padding: 3px 4px;
  border-radius: var(--sim-radius-sm);
  border: 2px solid color-mix(in oklab, var(--sim-stroke) 65%, transparent);
  background: var(--sim-bg-surface);
  font-size: 14px;
  font-weight: 700;
  color: var(--sim-label);
  line-height: 1.1;
  text-align: center;
}
.sdc-fslot[data-active="true"] {
  border-color: var(--sim-accent);
}
.sdc-fslot[data-clean="true"] {
  border-color: var(--sim-good);
  background: color-mix(in oklab, var(--sim-good) 14%, var(--sim-bg-surface));
}
.sdc-fslot[data-mixed="true"] {
  border-color: var(--sim-error);
  background: color-mix(in oklab, var(--sim-error) 14%, var(--sim-bg-surface));
}
.sdc-fhead {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-weight: 800;
}
.sdc-dot {
  width: 10px;
  height: 10px;
  border-radius: var(--sim-radius-pill);
  border: 1.5px solid var(--sim-stroke);
  background: transparent;
  flex: 0 0 auto;
}
.sdc-fval {
  font-size: 14px;
  font-weight: 700;
  color: var(--sim-label-muted);
}

.sdc-feedback {
  min-height: 30px;
  padding: 3px 7px;
  border-radius: var(--sim-radius-sm);
  border: 2px solid color-mix(in oklab, var(--sim-stroke) 65%, transparent);
  background: var(--sim-bg-cell);
  font-size: 14px;
  font-weight: 700;
  color: var(--sim-label);
  display: flex;
  align-items: center;
  line-height: 1.14;
}
.sdc-feedback[data-tone="good"] {
  border-color: var(--sim-good);
  background: color-mix(in oklab, var(--sim-good) 14%, var(--sim-bg-surface));
}
.sdc-feedback[data-tone="bad"] {
  border-color: var(--sim-error);
  background: color-mix(in oklab, var(--sim-error) 14%, var(--sim-bg-surface));
}

/* Focus cues */
[data-narr-on~="challenge-column"] [data-narr="challenge-column"],
[data-narr-on~="packing-picker"] [data-narr="packing-picker"],
[data-narr-on~="solvent-picker"] [data-narr="solvent-picker"],
[data-narr-on~="flask-tray"] [data-narr="flask-tray"] {
  outline: 3px solid var(--sim-annot, var(--sim-accent));
  outline-offset: 2px;
}

/* Portrait (340px design frame for 390px phone: >= 68px top-right Quill clearance, targets >= 44px rendered, text >= 13px rendered) */
.sim-dom-root--portrait .sdc { padding: 4px 6px; gap: 3px; }
.sim-dom-root--portrait .sdc .gm-head { min-height: 68px; padding-right: 92px; }
.sim-dom-root--portrait .sdc .gm-head h2 { font-size: 16px; line-height: 1.15; }
.sim-dom-root--portrait .sdc .gm-head .sub { display: none; }
.sim-dom-root--portrait .sdc-body {
  grid-template-columns: minmax(0, 1fr);
  gap: 4px;
}
.sim-dom-root--portrait .sdc-canvas { max-height: 104px; object-fit: contain; background: var(--sim-bg-surface); }
.sim-dom-root--portrait .sdc-side { gap: 3px; }
.sim-dom-root--portrait .sdc-pickers { padding: 3px 5px; gap: 3px; }
.sim-dom-root--portrait .sdc-row { gap: 4px; }
.sim-dom-root--portrait .sdc-row-lbl { min-width: 58px; font-size: 15px; }
.sim-dom-root--portrait .gm .sdc-opt,
.sim-dom-root--portrait .gm .sdc-act,
.sim-dom-root--portrait .gm .sdc-check-slot .gm-check {
  min-height: 48px;
  padding: 3px 6px;
  font-size: 15px;
}
.sim-dom-root--portrait .sdc-actions { gap: 3px; }
.sim-dom-root--portrait .sdc-tray { gap: 3px; }
.sim-dom-root--portrait .sdc-fslot { padding: 2px 3px; font-size: 14.5px; }
.sim-dom-root--portrait .sdc-fval { font-size: 14.5px; }
.sim-dom-root--portrait .sdc-feedback { min-height: 24px; padding: 2px 6px; font-size: 14.5px; }
`;

export class SeparateDyeChallengeScene extends GameBoard {
  static WIDTH = 780;
  static HEIGHT = 390;
  static PORTRAIT_WIDTH = 340;
  static PORTRAIT_HEIGHT = 482;
  static CONTINUOUS = false;
  static BEAT_STEP_MAP = MAP_GAME;
  static BEAT_MAPS = {
    0: MAP_GAME,
    1: MAP_GAME,
  };
  static ARIA_LABEL = 'Pre-packed column chromatography challenge: pick Short or Tall packing and 1 or 2 solvent pours, run the three dyes downward, and swap flasks to collect yellow-green, blue, and red cleanly.';
  static OBJECTIVE = {
    prompt: { en: 'Choose packing height and solvent pour, run the three-dye mixture, and swap flasks so yellow-green, blue, and red are each collected cleanly.' },
  };

  constructor(container, config) {
    super(container, config);
    this._resetAll();
  }

  _resetAll() {
    this._packing = 'short'; // 'short' | 'tall'
    this._pours = 1;         // 1 | 2
    this._phase = 'idle';    // 'idle' | 'anim' | 'pause-1' | 'pause-2' | 'done'
    this._activeFlask = 0;   // 0..2
    this._flasks = [[], [], []];
    this._eluted = { yg: false, b: false, r: false };
    this._bandPos = { yg: 0.06, b: 0.06, r: 0.06 };
    this._eluentLevel = 0.56;
    this._dropColorKey = null;
    this._dropPhase = 0;
    this._swapOffset = 0;
    this._stopcockOpen = false;
    this._msg = 'Pick Packing and Solvent, then tap Run.';
    this._msgTone = 'neutral';
    this._celebrated = false;
    this._animHandle = 0;
    this._palette = null;
    this._boardCanvas = null;
    this._boardCtx = null;
  }

  async setup() {
    this._resetAll();
    await super.setup();

    const checkBtn = mountGame(this, {
      css: CSS,
      mascot: true,
      check: { label: 'Check my answer', in: '.sdc-check-slot' },
      html: `
        <div class="gm sdc">
          <div class="gm-head">
            <h2>Collect three <b>clean dye fractions</b></h2>
            <p class="sub">Pick packing height &amp; solvent pour, tap Run, and swap flasks between bands.</p>
          </div>
          <div class="sdc-body">
            <div class="sdc-stage-wrap" data-narr="challenge-column">
              <canvas class="sdc-canvas" id="sdc-canvas" width="${CANVAS_W}" height="${CANVAS_H}"></canvas>
            </div>

            <div class="sdc-side">
              <div class="sdc-pickers">
                <div class="sdc-row" data-narr="packing-picker" role="group" aria-label="Packing height">
                  <span class="sdc-row-lbl">Packing</span>
                  <button type="button" class="tap btn sdc-opt" data-pack="short" aria-pressed="true">Short</button>
                  <button type="button" class="tap btn sdc-opt" data-pack="tall" aria-pressed="false">Tall</button>
                </div>
                <div class="sdc-row" data-narr="solvent-picker" role="group" aria-label="Solvent pour">
                  <span class="sdc-row-lbl">Solvent</span>
                  <button type="button" class="tap btn sdc-opt" data-pours="1" aria-pressed="true">1 pour</button>
                  <button type="button" class="tap btn sdc-opt" data-pours="2" aria-pressed="false">2 pours</button>
                </div>
              </div>

              <div class="sdc-actions">
                <button type="button" class="tap btn sdc-act sdc-act--primary" id="sdc-run">Run</button>
                <button type="button" class="tap btn sdc-act sdc-act--swap" id="sdc-swap" disabled>Swap flask</button>
                <div class="sdc-check-slot"></div>
                <button type="button" class="tap btn sdc-act" id="sdc-reset">Reset</button>
              </div>

              <div class="sdc-tray" data-narr="flask-tray" aria-label="Collected flasks">
                ${[0, 1, 2].map((i) => `
                  <div class="sdc-fslot" data-fslot="${i}" data-active="${i === 0 ? 'true' : 'false'}">
                    <span class="sdc-fhead"><span class="sdc-dot" data-fdot="${i}"></span>Flask ${i + 1}</span>
                    <span class="sdc-fval" data-fval="${i}">Empty</span>
                  </div>`).join('')}
              </div>

              <div class="sdc-feedback" id="sdc-feedback" aria-live="polite" data-tone="neutral">
                Pick Packing and Solvent, then tap Run.
              </div>
            </div>
          </div>
        </div>`,
    });

    if (checkBtn) {
      checkBtn.classList.add('btn');
      checkBtn.addEventListener('click', () => {
        if (!this.requestCheck) {
          const res = this.checkObjective();
          if (res?.ok) this.finishGame();
        }
      });
    }

    this._boardCanvas = this.root?.querySelector?.('#sdc-canvas') ?? null;
    this._boardCtx = this._boardCanvas?.getContext?.('2d') ?? null;
    this._palette = loadColors(this.container);
    this._packBtns = [...(this.root?.querySelectorAll?.('[data-pack]') ?? [])];
    this._pourBtns = [...(this.root?.querySelectorAll?.('[data-pours]') ?? [])];
    this._runBtn = this.root?.querySelector?.('#sdc-run') ?? null;
    this._swapBtn = this.root?.querySelector?.('#sdc-swap') ?? null;
    this._resetBtn = this.root?.querySelector?.('#sdc-reset') ?? null;
    this._flaskSlots = [...(this.root?.querySelectorAll?.('[data-fslot]') ?? [])];
    this._feedbackEl = this.root?.querySelector?.('#sdc-feedback') ?? null;

    this._packBtns.forEach((btn) => onTap(btn, () => this._setPacking(btn.dataset.pack)));
    this._pourBtns.forEach((btn) => onTap(btn, () => this._setPours(Number(btn.dataset.pours))));
    if (this._runBtn) onTap(this._runBtn, () => this._onRun());
    if (this._swapBtn) onTap(this._swapBtn, () => this._onSwapFlask());
    if (this._resetBtn) onTap(this._resetBtn, () => this._resetRunOnly('Reset complete. Pick Packing and Solvent, then tap Run.'));

    this._syncUi();
    this._playSettle();
  }

  onBeatChange() {
    this.stepIndex = 0;
    if (this.root) this.root.dataset.step = '0';
    this._drawCanvas();
  }

  refreshTheme() {
    super.refreshTheme?.();
    this._palette = loadColors(this.container);
    this._drawCanvas();
  }

  narrationFocus(focus) {
    narrOn(this, focus);
  }

  _setPacking(val) {
    if (this._phase === 'anim') return;
    this._packing = val === 'tall' ? 'tall' : 'short';
    this._resetRunOnly(`${this._packing === 'tall' ? 'Tall' : 'Short'} packing selected — tap Run to test.`);
  }

  _setPours(val) {
    if (this._phase === 'anim') return;
    this._pours = val === 2 ? 2 : 1;
    this._resetRunOnly(`${this._pours === 2 ? '2 pours' : '1 pour'} of solvent ready — tap Run.`);
  }

  _resetRunOnly(msg) {
    this._cancelAnim();
    this._phase = 'idle';
    this._activeFlask = 0;
    this._flasks = [[], [], []];
    this._eluted = { yg: false, b: false, r: false };
    this._bandPos = { yg: 0.06, b: 0.06, r: 0.06 };
    this._eluentLevel = this._pours === 2 ? 0.92 : 0.56;
    this._dropColorKey = null;
    this._dropPhase = 0;
    this._swapOffset = 0;
    this._stopcockOpen = false;
    this._msg = msg;
    this._msgTone = 'neutral';
    this._syncUi();
    this._drawCanvas();
  }

  _playSettle() {
    this._cancelAnim();
    const targetLevel = this._pours === 2 ? 0.92 : 0.56;
    if (reducedMotion()) {
      this._eluentLevel = targetLevel;
      this._drawCanvas();
      return;
    }
    this.animateFor?.(SETTLE_MS + 120);
    let t0 = null;
    const stepFrame = (ts) => {
      if (t0 === null) t0 = ts;
      const frac = clamp01((ts - t0) / SETTLE_MS);
      const eased = inOutSine(frac);
      this._eluentLevel = targetLevel + (1 - eased) * 0.16;
      this._bandPos = { yg: 0.02 + eased * 0.04, b: 0.02 + eased * 0.04, r: 0.02 + eased * 0.04 };
      this._drawCanvas();
      if (frac < 1) {
        this._animHandle = requestAnimationFrame(stepFrame);
      } else {
        this._animHandle = 0;
        this._eluentLevel = targetLevel;
        this._bandPos = { yg: 0.06, b: 0.06, r: 0.06 };
        this._drawCanvas();
      }
    };
    this._animHandle = requestAnimationFrame(stepFrame);
  }

  _onRun() {
    if (this._phase === 'anim') return;

    // If paused between bands and learner taps Run WITHOUT swapping, next band drains into same flask (mixes!)
    if (this._phase === 'pause-1') {
      this._runTallBand2(false);
      return;
    }
    if (this._phase === 'pause-2') {
      this._runTallBand3(false);
      return;
    }

    // Fresh run from idle or done
    this._flasks = [[], [], []];
    this._activeFlask = 0;
    this._eluted = { yg: false, b: false, r: false };
    this._bandPos = { yg: 0.06, b: 0.06, r: 0.06 };
    this._eluentLevel = this._pours === 2 ? 0.92 : 0.56;

    if (this._packing === 'short') {
      this._runShortOverlap();
    } else {
      this._runTallBand1();
    }
  }

  _onSwapFlask() {
    if (this._phase === 'pause-1') {
      this._activeFlask = 1;
      this._runTallBand2(true);
    } else if (this._phase === 'pause-2') {
      this._activeFlask = 2;
      this._runTallBand3(true);
    }
  }

  _addToFlask(flaskIdx, dyeKey) {
    const arr = this._flasks[flaskIdx];
    if (!arr.includes(dyeKey)) arr.push(dyeKey);
    this._eluted[dyeKey] = true;
  }

  _runShortOverlap() {
    const startElu = this._eluentLevel;
    const endElu = this._pours === 2 ? 0.14 : 0.02;
    this._animateSegment({
      dur: 900,
      fromPos: { yg: 0.06, b: 0.06, r: 0.06 },
      toPos: { yg: 1.0, b: 1.0, r: this._pours === 2 ? 1.0 : 0.68 },
      fromElu: startElu,
      toElu: endElu,
      dropKey: 'yg',
      swapSlide: false,
      onDone: () => {
        this._addToFlask(0, 'yg');
        this._addToFlask(0, 'b');
        if (this._pours === 2) this._addToFlask(0, 'r');
        this._phase = 'done';
        this._stopcockOpen = false;
        this._msg = 'Short packing kept bands overlapping — colours mixed in Flask 1. Try Tall packing!';
        this._msgTone = 'bad';
        this._syncUi();
        this._drawCanvas();
      },
    });
  }

  _runTallBand1() {
    const startElu = this._eluentLevel;
    const endElu = this._pours === 2 ? 0.62 : 0.28;
    this._animateSegment({
      dur: SEG_MS,
      fromPos: { yg: 0.06, b: 0.06, r: 0.06 },
      toPos: { yg: 1.0, b: 0.56, r: 0.28 },
      fromElu: startElu,
      toElu: endElu,
      dropKey: 'yg',
      swapSlide: false,
      onDone: () => {
        this._addToFlask(0, 'yg');
        this._phase = 'pause-1';
        this._stopcockOpen = false;
        this._msg = 'Yellow-green in Flask 1 — tap Swap flask for Blue!';
        this._msgTone = 'good';
        this._syncUi();
        this._drawCanvas();
      },
    });
  }

  _runTallBand2(swapped) {
    const startElu = this._eluentLevel;
    const endElu = this._pours === 2 ? 0.32 : 0.0;
    const redEnd = this._pours === 2 ? 0.62 : 0.54;
    this._animateSegment({
      dur: SEG_MS,
      fromPos: { yg: 1.0, b: 0.56, r: 0.28 },
      toPos: { yg: 1.0, b: 1.0, r: redEnd },
      fromElu: startElu,
      toElu: endElu,
      dropKey: 'b',
      swapSlide: swapped,
      onDone: () => {
        this._addToFlask(this._activeFlask, 'b');
        this._stopcockOpen = false;
        if (this._pours === 1) {
          this._phase = 'done';
          this._msg = 'Solvent ran out after 1 pour — Red is stranded in the column! Try 2 pours.';
          this._msgTone = 'bad';
        } else {
          this._phase = 'pause-2';
          if (swapped) {
            this._msg = 'Blue in Flask 2 — tap Swap flask for Red!';
            this._msgTone = 'good';
          } else {
            this._msg = 'Blue drained into Flask 1 and mixed! Tap Reset to try swapping flasks.';
            this._msgTone = 'bad';
          }
        }
        this._syncUi();
        this._drawCanvas();
      },
    });
  }

  _runTallBand3(swapped) {
    const startElu = this._eluentLevel;
    this._animateSegment({
      dur: SEG_MS,
      fromPos: { yg: 1.0, b: 1.0, r: 0.62 },
      toPos: { yg: 1.0, b: 1.0, r: 1.0 },
      fromElu: startElu,
      toElu: 0.08,
      dropKey: 'r',
      swapSlide: swapped,
      onDone: () => {
        this._addToFlask(this._activeFlask, 'r');
        this._phase = 'done';
        this._stopcockOpen = false;
        if (this._isCleanWin()) {
          this._msg = 'Three clean fractions collected! Tap Check my answer to finish.';
          this._msgTone = 'good';
        } else {
          this._msg = 'Two dyes entered the same flask — tap Reset and swap after each band.';
          this._msgTone = 'bad';
        }
        this._syncUi();
        this._drawCanvas();
      },
    });
  }

  _cancelAnim() {
    if (this._animHandle) {
      cancelAnimationFrame(this._animHandle);
      this._animHandle = 0;
    }
  }

  _animateSegment(cfg) {
    this._cancelAnim();
    this._phase = 'anim';
    this._stopcockOpen = true;
    this._dropColorKey = cfg.dropKey;
    this._syncUi();

    if (reducedMotion()) {
      this._bandPos = { ...cfg.toPos };
      this._eluentLevel = cfg.toElu;
      this._swapOffset = 0;
      cfg.onDone();
      return;
    }

    this.animateFor?.(cfg.dur + 120);
    let t0 = null;
    const stepFrame = (ts) => {
      if (t0 === null) t0 = ts;
      const frac = clamp01((ts - t0) / cfg.dur);
      const eased = inOutSine(frac);
      this._swapOffset = cfg.swapSlide && frac < 0.28 ? (1 - frac / 0.28) * 0.9 : 0;
      this._bandPos = {
        yg: cfg.fromPos.yg + (cfg.toPos.yg - cfg.fromPos.yg) * eased,
        b: cfg.fromPos.b + (cfg.toPos.b - cfg.fromPos.b) * eased,
        r: cfg.fromPos.r + (cfg.toPos.r - cfg.fromPos.r) * eased,
      };
      this._eluentLevel = cfg.fromElu + (cfg.toElu - cfg.fromElu) * eased;
      this._dropPhase = (frac * 3) % 1;
      this._drawCanvas();
      if (frac < 1) {
        this._animHandle = requestAnimationFrame(stepFrame);
      } else {
        this._animHandle = 0;
        this._swapOffset = 0;
        cfg.onDone();
      }
    };
    this._animHandle = requestAnimationFrame(stepFrame);
  }

  _isCleanWin() {
    return (
      this._phase === 'done' &&
      this._eluted.yg && this._eluted.b && this._eluted.r &&
      this._flasks[0].length === 1 && this._flasks[0][0] === 'yg' &&
      this._flasks[1].length === 1 && this._flasks[1][0] === 'b' &&
      this._flasks[2].length === 1 && this._flasks[2][0] === 'r'
    );
  }

  checkObjective() {
    if (this._isCleanWin()) {
      this._msg = 'Solved! Yellow-green, blue, and red collected cleanly.';
      this._msgTone = 'good';
      this._syncUi();
      this.celebrate();
      return { ok: true };
    }
    let hint = 'Choose Tall packing and 2 pours, tap Run, and swap flasks after each band.';
    if (this._phase === 'idle') {
      hint = 'Tap Run after choosing Packing and Solvent to separate the three dyes.';
    } else if (this._phase === 'pause-1' || this._phase === 'pause-2') {
      hint = 'Tap Swap flask to bring the next empty flask under the stopcock.';
    } else if (this._packing === 'short') {
      hint = 'Short packing lets the bands overlap — switch to Tall packing and tap Run.';
    } else if (!this._eluted.r) {
      hint = 'Red is still stranded in the column — switch to 2 pours and tap Run.';
    } else if (this._flasks.some((arr) => arr.length > 1)) {
      hint = 'Two colours mixed in one flask — tap Reset and use Swap flask between bands.';
    }
    this._msg = hint;
    this._msgTone = 'bad';
    this._syncUi();
    return { ok: false, hint };
  }

  finishGame() {
    finishGameFrame(this);
  }

  celebrate() {
    if (this._celebrated) return;
    this._celebrated = true;
    if (this.root) burst(this.root, 26, this._boardCanvas ?? this.root);
    this.quill?.celebrate?.('Three clean fractions!');
  }

  _syncUi() {
    const busy = this._phase === 'anim';
    const canSwap = this._phase === 'pause-1' || this._phase === 'pause-2';

    this._packBtns?.forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.pack === this._packing));
      btn.disabled = busy;
    });
    this._pourBtns?.forEach((btn) => {
      btn.setAttribute('aria-pressed', String(Number(btn.dataset.pours) === this._pours));
      btn.disabled = busy;
    });
    if (this._runBtn) {
      this._runBtn.disabled = busy;
      this._runBtn.textContent = canSwap ? 'Keep flask' : 'Run';
    }
    if (this._swapBtn) {
      this._swapBtn.disabled = !canSwap;
      if (this._swapBtn.dataset) this._swapBtn.dataset.ready = String(canSwap);
    }
    if (this._resetBtn) this._resetBtn.disabled = busy;

    this._flaskSlots?.forEach((slot, i) => {
      const keys = this._flasks[i];
      const dot = slot.querySelector(`[data-fdot="${i}"]`);
      const val = slot.querySelector(`[data-fval="${i}"]`);
      const isClean = keys.length === 1;
      const isMixed = keys.length > 1;
      if (slot.dataset) {
        slot.dataset.active = String(i === this._activeFlask);
        slot.dataset.clean = String(isClean);
        slot.dataset.mixed = String(isMixed);
      }
      if (dot) {
        if (keys.length === 0) dot.style.background = 'transparent';
        else if (isClean) dot.style.background = DYES[keys[0]].css;
        else dot.style.background = 'var(--sim-error)';
      }
      if (val) {
        if (keys.length === 0) val.textContent = 'Empty';
        else if (isClean) val.textContent = DYES[keys[0]].short;
        else val.textContent = 'Mixed!';
      }
    });

    if (this._feedbackEl) {
      this._feedbackEl.textContent = this._msg;
      if (this._feedbackEl.dataset) this._feedbackEl.dataset.tone = this._msgTone;
    }
  }

  _drawCanvas() {
    const ctx = this._boardCtx;
    if (!ctx) return;
    const pal = this._palette || loadColors(this.container);
    if (!pal) return;

    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

    // Shared Quill indoor bench backdrop (ZERO sky/grass)
    drawLabBackdrop(ctx, CANVAS_W, CANVAS_H, pal, { mode: 'bench', benchY: 220, seed: 37 });

    // Build visible bands still inside the column
    const bands = [];
    if (!this._eluted.r) {
      bands.push({
        yFrac: this._bandPos.r,
        thickness: 0.14,
        color: dyePaletteColor(pal, 'r'),
        label: this._phase === 'idle' ? null : 'Red',
      });
    }
    if (!this._eluted.b) {
      bands.push({
        yFrac: this._bandPos.b,
        thickness: 0.14,
        color: dyePaletteColor(pal, 'b'),
        label: this._phase === 'idle' ? null : 'Blue',
      });
    }
    if (!this._eluted.yg) {
      bands.push({
        yFrac: this._bandPos.yg,
        thickness: 0.14,
        color: dyePaletteColor(pal, 'yg'),
        label: this._phase === 'idle' ? '3-dye mix' : 'Y-green',
      });
    }

    const activeKeys = this._flasks[this._activeFlask];
    const hasLiquid = activeKeys.length > 0 || (this._phase === 'anim' && this._dropPhase > 0.25);
    const flaskFill = activeKeys.length > 1 ? 0.72 : activeKeys.length === 1 ? 0.56 : (this._phase === 'anim' ? 0.34 : 0);
    const dropCol = this._dropColorKey ? dyePaletteColor(pal, this._dropColorKey) : pal.water;
    const flaskCol = activeKeys.length ? blendKeys(pal, activeKeys) : dropCol;

    drawChromatoColumn(ctx, { x: 10, y: 6, w: CANVAS_W - 20, h: CANVAS_H - 28 }, pal, {
      packingHeight: this._packing,
      eluentLevel: this._eluentLevel,
      topWool: true,
      bottomWool: true,
      bands,
      stopcockOpen: this._stopcockOpen,
      dropPhase: this._dropPhase,
      dropColor: dropCol,
      flaskFill: hasLiquid ? flaskFill : 0,
      flaskColor: flaskCol,
      flaskSwapOffset: this._swapOffset,
      flaskLabel: null,
      showStand: true,
      labelSize: 22,
    });

    ctx.restore();
  }

  testState() {
    return {
      packing: this._packing,
      pours: this._pours,
      phase: this._phase,
      activeFlask: this._activeFlask + 1,
      flasks: this._flasks.map((arr) => arr.join('+') || 'empty'),
      mixed: this._flasks.some((arr) => arr.length > 1),
      stranded: this._phase === 'done' && !this._eluted.r,
      exitOrder: 'yellow-green, blue, red',
      ok: this._isCleanWin(),
    };
  }

  destroy() {
    this._cancelAnim();
    this._boardCanvas = null;
    this._boardCtx = null;
    this._packBtns = [];
    this._pourBtns = [];
    this._flaskSlots = [];
    this._runBtn = null;
    this._swapBtn = null;
    this._resetBtn = null;
    this._feedbackEl = null;
    super.destroy();
  }
}
