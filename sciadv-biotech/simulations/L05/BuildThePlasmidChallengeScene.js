// BuildThePlasmidChallengeScene.js - L05 mini-game@1 (blk-l05-game):
// Compact 2-column desktop (940x310) & stacked portrait (340x360) restriction-enzyme deduction bench.
// Learner inspects short cut-site overhang patterns on Enzymes A, B, and C against the DNA bench
// (gene flanks, internal-gene site, plasmid site) — ZERO answer spoilers — then runs Cut & Seal to
// watch cast DNA, restriction jaws, plasmid ring, DNA ligase, and E. coli transformation animate.
// 3 deterministic rounds rotate the working enzyme across B -> C -> A so no letter is favoured and
// automated drive recipes win reliably. Theme tokens only; CONTINUOUS = false; mascot = false.
import { GameBoard, mountGame, onTap, finishGame } from 'simulations/base/kit/GameFrame.js';
import {
  loadColors, alpha, mix, darken, rr, font, clamp01, inOutSine, inkOn,
} from 'simulations/base/kit/SimLook.js';
import { burst, emitSolved } from 'simulations/base/kit/SimFind.js';
import {
  bioPalette, isDay, cushionBody, focusGlow,
  drawDnaStrand, drawRestrictionEnzyme, drawPlasmidRing, drawLigase, drawBacterium, drawScaleBadge,
} from '../shared/index.js';

// Three real 6-bp palindromic restriction cut-site puzzles; working enzyme rotates B -> C -> A.
const ROUNDS = [
  {
    id: 1,
    flankSite: 'G|AATT-C',
    internalSite: 'C|TCGA-G',
    plasmidSite: 'G|AATT-C',
    enzymes: [
      { id: 'A', label: 'Enzyme A', pattern: 'C|TCGA-G', role: 'internal' },
      { id: 'B', label: 'Enzyme B', pattern: 'G|AATT-C', role: 'match' },
      { id: 'C', label: 'Enzyme C', pattern: 'G|GATC-C', role: 'mismatch' },
    ],
  },
  {
    id: 2,
    flankSite: 'A|AGCT-T',
    internalSite: 'G|GATC-C',
    plasmidSite: 'A|AGCT-T',
    enzymes: [
      { id: 'A', label: 'Enzyme A', pattern: 'C|TGCA-G', role: 'mismatch' },
      { id: 'B', label: 'Enzyme B', pattern: 'G|GATC-C', role: 'internal' },
      { id: 'C', label: 'Enzyme C', pattern: 'A|AGCT-T', role: 'match' },
    ],
  },
  {
    id: 3,
    flankSite: 'G|GATC-C',
    internalSite: 'G|AATT-C',
    plasmidSite: 'G|GATC-C',
    enzymes: [
      { id: 'A', label: 'Enzyme A', pattern: 'G|GATC-C', role: 'match' },
      { id: 'B', label: 'Enzyme B', pattern: 'C|CATG-G', role: 'mismatch' },
      { id: 'C', label: 'Enzyme C', pattern: 'G|AATT-C', role: 'internal' },
    ],
  },
];

const RUN_DUR = 1.65;
const LAND_W = 660;
const LAND_H = 236;
const PORT_W = 520;
const PORT_H = 206;
const DPR = 2;

const CSS = `
.btp { gap: 5px; padding: 5px 10px; box-sizing: border-box; }
.btp .gm-head { display: none; }
.btp .btp-main {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 292px;
  gap: 10px;
  align-items: stretch;
  min-height: 0;
}
.btp .btp-stage {
  position: relative;
  width: 100%;
  aspect-ratio: 660 / 236;
  border-radius: var(--sim-radius-md, 12px);
  overflow: hidden;
  border: 2.5px solid color-mix(in oklab, var(--sim-stroke) 55%, transparent);
  background: var(--sim-bg-surface);
}
.btp .btp-stage canvas {
  display: block;
  width: 100% !important;
  height: 100% !important;
  pointer-events: none;
}

.btp .btp-panel {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 5px;
  min-width: 0;
}
.btp .btp-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}
.btp .btp-round {
  font-family: var(--sim-font-display, var(--sim-font));
  font-size: 14px;
  font-weight: 800;
  color: var(--sim-label);
  padding: 2px 9px;
  border-radius: 999px;
  border: 2px solid color-mix(in oklab, var(--sim-stroke) 55%, transparent);
  background: color-mix(in oklab, var(--sim-bg-cell) 55%, var(--sim-bg-surface));
  white-space: nowrap;
}
.btp .btp-hint {
  font-size: 14px;
  font-weight: 700;
  color: color-mix(in oklab, var(--sim-label) 82%, var(--sim-label-muted));
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.btp .btp-cards {
  display: flex;
  flex-direction: column;
  gap: 5px;
}
.btp .btp-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-height: 46px;
  padding: 4px 10px;
  font-size: 15px;
  font-weight: 800;
  text-align: left;
}
.btp .btp-cname {
  color: var(--sim-label);
  font-size: 15px;
  font-weight: 800;
  white-space: nowrap;
}
.btp .btp-cseq {
  font-family: var(--sim-font-display, var(--sim-font));
  font-size: 15px;
  font-weight: 800;
  letter-spacing: 0.03em;
  padding: 2px 8px;
  border-radius: var(--sim-radius-sm, 8px);
  border: 1.5px solid color-mix(in oklab, var(--sim-stroke) 55%, transparent);
  background: color-mix(in oklab, var(--sim-bg-deep) 65%, var(--sim-bg-surface));
  color: var(--sim-label);
  white-space: nowrap;
}
.btp .btp-card[aria-pressed="true"] {
  background: var(--sim-accent) !important;
  color: var(--sim-ink-on-accent, var(--sim-bg-deep)) !important;
  border-color: color-mix(in oklab, var(--sim-accent) 65%, var(--sim-label)) !important;
}
.btp .btp-card[aria-pressed="true"] .btp-cname {
  color: var(--sim-ink-on-accent, var(--sim-bg-deep)) !important;
}
.btp .btp-card[aria-pressed="true"] .btp-cseq {
  background: color-mix(in oklab, var(--sim-bg-surface) 92%, transparent);
  color: var(--sim-label);
  border-color: transparent;
}
.btp .btp-card[data-result="ok"] {
  border-color: var(--sim-good) !important;
}
.btp .btp-card[data-result="bad"] {
  border-color: var(--sim-bad) !important;
}

.btp .btp-acts {
  display: grid;
  grid-template-columns: minmax(0, 1.7fr) minmax(0, 1fr);
  gap: 6px;
}
.btp .btp-acts .btn {
  min-height: 44px;
  padding: 0 10px;
  font-size: 15px;
  font-weight: 800;
  white-space: nowrap;
}
.btp .btp-run {
  background: var(--sim-accent) !important;
  color: var(--sim-ink-on-accent, var(--sim-bg-deep)) !important;
  border-color: color-mix(in oklab, var(--sim-accent) 65%, var(--sim-label)) !important;
}
.btp .btp-run[data-mode="next"] {
  background: var(--sim-good) !important;
  color: var(--sim-ink-on-good, var(--sim-bg-deep)) !important;
  border-color: color-mix(in oklab, var(--sim-good) 65%, var(--sim-label)) !important;
}

.btp .btp-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-height: 34px;
  padding: 3px 10px;
  border-radius: var(--sim-radius-md, 12px);
  border: var(--sim-border);
  background: var(--sim-bg-surface);
}
.btp .btp-status {
  margin: 0;
  font-size: 14px;
  font-weight: 700;
  line-height: 1.2;
  color: var(--sim-label);
}
.btp .btp-score {
  font-family: var(--sim-font-display, var(--sim-font));
  font-size: 14px;
  font-weight: 800;
  color: var(--sim-label);
  padding: 2px 9px;
  border-radius: 999px;
  border: 2px solid color-mix(in oklab, var(--sim-stroke) 55%, transparent);
  background: color-mix(in oklab, var(--sim-bg-cell) 55%, var(--sim-bg-surface));
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}
.btp .btp-foot[data-state="win"] {
  border-color: var(--sim-good);
  background: color-mix(in oklab, var(--sim-good) 16%, var(--sim-bg-surface));
}
.btp .btp-foot[data-state="win"] .btp-score {
  border-color: var(--sim-good);
  background: var(--sim-good);
  color: var(--sim-ink-on-good, var(--sim-bg-deep));
}
.btp .btp-foot[data-state="miss"] {
  border-color: var(--sim-bad);
  background: color-mix(in oklab, var(--sim-bad) 14%, var(--sim-bg-surface));
}

.sim-dom-root--portrait .btp { padding: 4px 6px; gap: 4px; }
.sim-dom-root--portrait .btp .btp-main {
  grid-template-columns: minmax(0, 1fr);
  gap: 4px;
}
.sim-dom-root--portrait .btp .btp-stage {
  aspect-ratio: 520 / 206;
}
.sim-dom-root--portrait .btp .btp-panel { gap: 4px; }
.sim-dom-root--portrait .btp .btp-cards {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 4px;
}
.sim-dom-root--portrait .btp .btp-card {
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
  min-height: 48px;
  padding: 3px 2px;
  text-align: center;
}
.sim-dom-root--portrait .btp .btp-cname { font-size: 14px; }
.sim-dom-root--portrait .btp .btp-cseq { font-size: 14px; padding: 1px 4px; letter-spacing: 0; }
.sim-dom-root--portrait .btp .btp-acts .btn { min-height: 44px; font-size: 14px; }
.sim-dom-root--portrait .btp .btp-foot { padding: 3px 7px; min-height: 32px; }
`;

function buildHtml() {
  const cardsHtml = ['A', 'B', 'C'].map((id) => `
    <button type="button" class="tap btn btp-card" data-btp-enzyme="${id}" aria-pressed="false" data-result="idle">
      <span class="btp-cname">Enzyme ${id}</span>
      <span class="btp-cseq" data-btp-seq="${id}"></span>
    </button>`).join('');

  return `<div class="gm btp">
    <div class="gm-head"><h2>Build the Plasmid</h2></div>
    <div class="btp-main">
      <div class="btp-stage"><canvas data-btp="cv" aria-hidden="true"></canvas></div>
      <div class="btp-panel">
        <div class="btp-top">
          <span class="btp-round" data-btp="round">Round 1 / 3</span>
          <span class="btp-hint">Pick one cut pattern</span>
        </div>
        <div class="btp-cards" role="group" aria-label="Restriction enzyme choices">${cardsHtml}</div>
        <div class="btp-acts">
          <button type="button" class="tap btn btp-run" data-btp="run" data-mode="cut">Cut &amp; Seal</button>
          <button type="button" class="tap btn" data-btp="reset">Reset</button>
        </div>
      </div>
    </div>
    <div class="btp-foot" data-btp="foot" data-state="idle">
      <p class="btp-status" data-btp="status" aria-live="polite">Compare the DNA sites on the bench, pick an enzyme, and press Cut &amp; Seal.</p>
      <span class="btp-score" data-btp="score">0 / 3</span>
    </div>
  </div>`;
}

function reducedMotion() {
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export class BuildThePlasmidChallengeScene extends GameBoard {
  static WIDTH = 940;
  static HEIGHT = 310;
  static PORTRAIT_WIDTH = 340;
  static PORTRAIT_HEIGHT = 360;
  static CONTINUOUS = false;
  static CONTROLS_IN_SIGHT = true;
  static SETTING = 'lab';
  static ARIA_LABEL = 'Build the plasmid challenge: inspect the cut-site overhang patterns on Enzymes A, B, and C, pick the cutter that opens both gene flanks and the plasmid without cutting inside the insulin gene, then press Cut and Seal to transform E. coli.';
  static OBJECTIVE = {
    prompt: {
      en: 'Pick the enzyme that cuts both gene flanks and the plasmid with matching ends\u2014never inside the gene\u2014then seal with DNA ligase and transform E. coli.',
    },
  };

  constructor(container, config) {
    super(container, config);
    this._frameId = 0;
    this._prevTs = 0;
    this._colors = null;
    this._celebrated = false;
    this._resetState();
  }

  _resetState() {
    this._roundIdx = 0;
    this._solvedRounds = 0;
    this._selectedId = null;
    this._phase = 'idle'; // 'idle' | 'running' | 'done'
    this._animT = 0;
    this._outcome = null; // null | 'match' | 'internal' | 'mismatch'
    this._roundPassed = false;
    this._verdict = null;
    this._statusText = 'Compare the bench DNA sites, pick Enzyme A, B, or C, and press Cut & Seal.';
  }

  _currentRound() {
    return ROUNDS[this._roundIdx] || ROUNDS[0];
  }

  _enzymeById(id) {
    return this._currentRound().enzymes.find((e) => e.id === id) || null;
  }

  async setup() {
    await super.setup();
    mountGame(this, {
      check: false,
      mascot: false,
      css: CSS,
      onResize: () => this._paintCanvas(),
      html: buildHtml(),
    });

    const q = (sel) => this.root?.querySelector(sel);
    this._cv = q('[data-btp="cv"]');
    this._roundEl = q('[data-btp="round"]');
    this._runBtn = q('[data-btp="run"]');
    this._resetBtn = q('[data-btp="reset"]');
    this._footEl = q('[data-btp="foot"]');
    this._statusEl = q('[data-btp="status"]');
    this._scoreEl = q('[data-btp="score"]');

    for (const id of ['A', 'B', 'C']) {
      const btn = q(`[data-btp-enzyme="${id}"]`);
      if (btn) onTap(btn, () => this._onPickEnzyme(id));
    }
    if (this._runBtn) onTap(this._runBtn, () => this._onPrimaryAction());
    if (this._resetBtn) onTap(this._resetBtn, () => this._onReset());

    this._colors = loadColors(this.container || this.root);
    this._syncUi();
    this._paintCanvas();
  }

  refreshTheme() {
    super.refreshTheme();
    this._colors = loadColors(this.container || this.root);
    this._paintCanvas();
  }

  destroy() {
    this._stopLoop();
    super.destroy();
  }

  _onPickEnzyme(id) {
    if (this._roundPassed && this._solvedRounds < ROUNDS.length) return;
    if (this._solvedRounds >= ROUNDS.length) return;
    this._stopLoop();
    this._selectedId = id;
    this._phase = 'idle';
    this._animT = 0;
    this._outcome = null;
    this._verdict = null;
    const enz = this._enzymeById(id);
    this._statusText = `${enz.label} (${enz.pattern}) ready on the bench. Press Cut & Seal to test.`;
    this._syncUi();
    this._paintCanvas();
  }

  _onPrimaryAction() {
    if (this._roundPassed && this._roundIdx < ROUNDS.length - 1) {
      this._advanceRound();
      return;
    }
    if (this._solvedRounds >= ROUNDS.length) {
      this._onReset();
      return;
    }
    if (!this._selectedId) {
      this._statusText = 'Pick Enzyme A, B, or C first, then press Cut & Seal.';
      this._syncUi();
      return;
    }
    const enz = this._enzymeById(this._selectedId);
    if (!enz) return;
    this._stopLoop();
    this._outcome = enz.role;
    this._phase = 'running';
    this._animT = 0;
    this._prevTs = 0;
    this._statusText = `Testing ${enz.label} (${enz.pattern}) on the insulin gene and plasmid\u2026`;
    this._syncUi();
    if (reducedMotion()) {
      this._animT = 1;
      this._completeRun();
    } else {
      this._startLoop();
    }
  }

  _advanceRound() {
    this._stopLoop();
    this._roundIdx = Math.min(ROUNDS.length - 1, this._roundIdx + 1);
    this._selectedId = null;
    this._phase = 'idle';
    this._animT = 0;
    this._outcome = null;
    this._roundPassed = false;
    this._verdict = null;
    this._statusText = `Round ${this._roundIdx + 1}: compare the new DNA sites, pick one enzyme, and press Cut & Seal.`;
    this._syncUi();
    this._paintCanvas();
  }

  _onReset() {
    this._stopLoop();
    this._resetState();
    this._syncUi();
    this._paintCanvas();
  }

  _startLoop() {
    this._stopLoop();
    if (typeof requestAnimationFrame !== 'function') {
      this._animT = 1;
      this._completeRun();
      return;
    }
    const tick = (ts) => {
      this._frameId = 0;
      if (this._phase !== 'running' || !this.root) return;
      const dt = this._prevTs ? Math.min(0.05, Math.max(0, (ts - this._prevTs) / 1000)) : 0.016;
      this._prevTs = ts;
      this._animT = clamp01(this._animT + dt / RUN_DUR);
      this._paintCanvas();
      if (this._animT >= 1) {
        this._completeRun();
        return;
      }
      this._frameId = requestAnimationFrame(tick);
    };
    this._frameId = requestAnimationFrame(tick);
  }

  _stopLoop() {
    if (this._frameId && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(this._frameId);
    }
    this._frameId = 0;
  }

  celebrate() {
    if (this._celebrated) return;
    this._celebrated = true;
    try {
      if (this._footEl) burst(this._footEl, 26);
      emitSolved?.('build-the-plasmid');
    } catch { /* ignore in headless */ }
  }

  _completeRun() {
    this._stopLoop();
    this._phase = 'done';
    this._animT = 1;
    const round = this._currentRound();
    const enz = this._enzymeById(this._selectedId);

    if (this._outcome === 'match') {
      this._roundPassed = true;
      this._solvedRounds = Math.max(this._solvedRounds, this._roundIdx + 1);
      if (this._solvedRounds >= ROUNDS.length) {
        this._verdict = { ok: true, value: 'all-built' };
        this._statusText = 'All 3 recombinant plasmids sealed \u2014 transformed <em>E. coli</em> builds human insulin!';
        this._syncUi();
        this._paintCanvas();
        this.celebrate();
        finishGame(this);
        return;
      }
      this._verdict = { ok: false, value: 'round-cleared' };
      this._statusText = `${enz.pattern} matched flanks &amp; plasmid! Recombinant <em>E. coli</em> makes insulin \u2014 press Next round.`;
    } else if (this._outcome === 'internal') {
      this._verdict = { ok: false, value: 'gene-broken' };
      this._statusText = `Gene broken \u2014 ${enz.pattern} cuts inside the insulin gene. Pick another enzyme.`;
    } else {
      this._verdict = { ok: false, value: 'overhang-mismatch' };
      this._statusText = `Site does not match \u2014 ${enz.pattern} cannot cut ${round.plasmidSite}, so DNA stays uncut and ligase stays idle.`;
    }
    this._syncUi();
    this._paintCanvas();
  }

  checkObjective() {
    if (this._solvedRounds >= ROUNDS.length) {
      return { ok: true, value: 'all-built' };
    }
    return this._verdict;
  }

  testState() {
    return {
      round: this._roundIdx + 1,
      roundsTotal: ROUNDS.length,
      solvedRounds: this._solvedRounds,
      selectedEnzyme: this._selectedId,
      phase: this._phase,
      outcome: this._outcome,
      solved: Boolean(this.solved || this._solvedRounds >= ROUNDS.length),
    };
  }

  _syncUi() {
    if (!this.root) return;
    const round = this._currentRound();
    if (this._roundEl) {
      this._roundEl.textContent = `Round ${this._roundIdx + 1} / ${ROUNDS.length}`;
    }
    for (const enz of round.enzymes) {
      const btn = this.root.querySelector(`[data-btp-enzyme="${enz.id}"]`);
      const seq = this.root.querySelector(`[data-btp-seq="${enz.id}"]`);
      if (seq) seq.textContent = enz.pattern;
      if (btn) {
        const picked = this._selectedId === enz.id;
        btn.setAttribute('aria-pressed', picked ? 'true' : 'false');
        btn.setAttribute('data-pattern', enz.pattern);
        const res = picked && this._phase === 'done'
          ? (this._outcome === 'match' ? 'ok' : 'bad')
          : 'idle';
        btn.setAttribute('data-result', res);
      }
    }
    if (this._runBtn) {
      if (this._roundPassed && this._roundIdx < ROUNDS.length - 1) {
        this._runBtn.textContent = 'Next round';
        this._runBtn.setAttribute('data-mode', 'next');
      } else if (this._solvedRounds >= ROUNDS.length) {
        this._runBtn.textContent = 'Play again';
        this._runBtn.setAttribute('data-mode', 'next');
      } else {
        this._runBtn.textContent = 'Cut & Seal';
        this._runBtn.setAttribute('data-mode', 'cut');
      }
    }
    if (this._statusEl) this._statusEl.innerHTML = this._statusText;
    if (this._scoreEl) this._scoreEl.textContent = `${this._solvedRounds} / ${ROUNDS.length}`;
    if (this._footEl) {
      const st = this._solvedRounds >= ROUNDS.length || (this._phase === 'done' && this._outcome === 'match')
        ? 'win'
        : (this._phase === 'done' && this._outcome && this._outcome !== 'match')
          ? 'miss'
          : 'idle';
      this._footEl.setAttribute('data-state', st);
    }
  }

  _drawPill(ctx, cols, text, cx, cy, opts = {}) {
    const day = isDay(cols);
    const px = opts.px ?? 22;
    const bg = opts.bg ?? (day ? cols.bgSurface : mix(cols.bgSurface, cols.bgDeep, 0.2));
    const rim = opts.rim ?? darken(cols.stroke, 0.25);
    const ink = opts.ink ?? (opts.solid ? inkOn(cols, bg) : cols.label);
    ctx.save();
    ctx.font = font(cols, 800, px, Boolean(opts.display));
    const tw = ctx.measureText(text).width;
    const pw = tw + (opts.pad ?? 16);
    const ph = px + 9;
    const x = cx - pw / 2;
    const y = cy - ph / 2;
    rr(ctx, x, y + 2, pw, ph, ph / 2);
    ctx.fillStyle = alpha(darken(rim, 0.35), 0.3);
    ctx.fill();
    rr(ctx, x, y, pw, ph, ph / 2);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.strokeStyle = rim;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, cx, cy + 1);
    ctx.restore();
  }

  _paintCanvas() {
    const cv = this._cv;
    if (!cv || !this.root) return;
    const portrait = this._scaleWrap?.classList.contains('sim-dom-root--portrait')
      || this.root.closest('.sim-dom-root--portrait') !== null;
    const cw = portrait ? PORT_W : LAND_W;
    const ch = portrait ? PORT_H : LAND_H;
    if (cv.width !== cw * DPR || cv.height !== ch * DPR) {
      cv.width = cw * DPR;
      cv.height = ch * DPR;
    }
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    const cols = this._colors || loadColors(this.container || this.root);
    const pal = bioPalette(cols);
    const day = isDay(cols);
    const round = this._currentRound();

    ctx.save();
    ctx.scale(DPR, DPR);

    // Clean lab bench surface (theme tokens only)
    const wallBg = day ? mix(cols.bgSurface, cols.s1, 0.06) : mix(cols.bgDeep, cols.bgSurface, 0.32);
    const benchBg = day ? mix(cols.bgSurface, cols.s2, 0.1) : mix(cols.bgSurface, cols.bgDeep, 0.16);
    ctx.fillStyle = wallBg;
    ctx.fillRect(0, 0, cw, ch);
    const benchY = ch * 0.72;
    ctx.fillStyle = benchBg;
    ctx.fillRect(0, benchY, cw, ch - benchY);
    ctx.strokeStyle = alpha(cols.stroke, 0.4);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, benchY);
    ctx.lineTo(cw, benchY);
    ctx.stroke();

    // Scale badge top-left (kept clear above Flanks pill in light, dark, and 390 portrait!)
    const scaleBg = day ? darken(cols.s1, 0.32) : cols.s1;
    const scaleInk = day ? cols.bgSurface : inkOn(cols, scaleBg);
    drawScaleBadge(ctx, 10, portrait ? 16 : 18, portrait ? 19 : 20, { label: 'zoomed in', align: 'left', bg: scaleBg, ink: scaleInk }, cols);

    // Animation phase weights
    const t = this._phase === 'idle' ? 0 : this._animT;
    const role = this._outcome;
    const cutP = inOutSine(clamp01(t / 0.34));
    const joinP = inOutSine(clamp01((t - 0.34) / 0.34));
    const transP = inOutSine(clamp01((t - 0.68) / 0.32));

    // Three clean horizontal zones: Human DNA (left), Plasmid (center), E. coli + meter (right)
    const dnaX = portrait ? 102 : 132;
    const dnaY = portrait ? 112 : 122;
    const plasX = portrait ? 280 : 360;
    const plasY = portrait ? 98 : 112;
    const bacX = portrait ? 442 : 562;
    const bacY = portrait ? 98 : 108;
    const bottomRowY = portrait ? 176 : 198;
    const pillPx = portrait ? 18 : 19;
    const pillPad = portrait ? 12 : 16;

    // --- ZONE 1: Human DNA strip with flank + internal sequence tags ---
    const isInternal = role === 'internal' && t > 0.02;
    const isMatch = role === 'match' && t > 0.02;
    const isMismatch = role === 'mismatch' && t > 0.02;
    const dnaLen = portrait ? 156 : 196;
    const dnaH = portrait ? 36 : 40;

    if (isInternal) {
      // Broken insulin gene sliced down the middle!
      drawDnaStrand(ctx, dnaX, dnaY, dnaLen, {
        height: dnaH,
        pairs: 10,
        mode: 'ladder',
        cutT: cutP,
        excise: false,
        overhang: 'mismatch',
        geneColor: pal.danger,
        backboneColor: pal.danger,
      }, cols);
      if (cutP > 0.4) {
        ctx.save();
        ctx.strokeStyle = pal.danger;
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(dnaX - 11, dnaY - 11); ctx.lineTo(dnaX + 11, dnaY + 11);
        ctx.moveTo(dnaX + 11, dnaY - 11); ctx.lineTo(dnaX - 11, dnaY + 11);
        ctx.stroke();
        ctx.restore();
      }
    } else {
      drawDnaStrand(ctx, dnaX, dnaY, dnaLen, {
        height: dnaH,
        pairs: 10,
        geneRange: [0.28, 0.72],
        mode: isMatch && cutP > 0.04 ? 'ladder' : 'helix',
        cutT: isMatch ? cutP : 0,
        excise: isMatch && cutP > 0.04,
        overhang: 'match',
        glow: isMatch && cutP > 0.2 && joinP < 0.8,
      }, cols);
    }

    // Restriction jaws: clamp on match/internal, or approach and bounce back uncut on mismatch!
    if (t > 0.02 && t < 0.56) {
      if (isMismatch) {
        const bounce = Math.sin(clamp01(t / 0.56) * Math.PI);
        const jawY = plasY - (portrait ? 54 : 62) + bounce * 10;
        drawRestrictionEnzyme(ctx, plasX, jawY, portrait ? 44 : 50, { cutT: 0, angle: Math.PI * 0.45 }, cols);
      } else if (t < 0.46) {
        const jawAlpha = t < 0.36 ? 1 : clamp01(1 - (t - 0.36) / 0.1);
        ctx.save();
        ctx.globalAlpha = jawAlpha;
        const jawX = isInternal ? dnaX : dnaX - 32;
        const jawY = dnaY - (portrait ? 28 : 32);
        drawRestrictionEnzyme(ctx, jawX, jawY, portrait ? 46 : 52, { cutT: cutP, angle: Math.PI * 0.45 }, cols);
        ctx.restore();
      }
    }

    // Bench sequence clues (ZERO spoilers — just raw sequences on flanks, inside gene, plasmid!)
    const tagBg = day ? cols.bgSurface : mix(cols.bgSurface, cols.bgDeep, 0.22);
    this._drawPill(ctx, cols, `Flanks ${round.flankSite}`, portrait ? dnaX + 6 : dnaX, portrait ? 52 : 56, {
      px: pillPx,
      pad: pillPad,
      bg: tagBg,
      rim: darken(pal.gene, 0.2),
      ink: cols.label,
    });
    this._drawPill(ctx, cols, `Inside ${round.internalSite}`, dnaX, bottomRowY, {
      px: pillPx,
      pad: pillPad,
      bg: isInternal ? (day ? darken(pal.danger, 0.18) : pal.danger) : tagBg,
      rim: isInternal ? darken(pal.danger, 0.45) : darken(cols.stroke, 0.25),
      ink: isInternal ? (day ? cols.bgSurface : inkOn(cols, pal.danger)) : cols.label,
    });

    // --- ZONE 2: Circular plasmid ring + DNA ligase ---
    // Biologically: mismatch enzyme does NOT recognize plasmidSite, so plasmid stays completely UNCUT!
    const plasSize = portrait ? 90 : 102;
    const plasCut = isMatch ? cutP : 0;
    const plasInsert = isMatch ? joinP : 0;
    const plasSeal = isMatch ? clamp01((joinP - 0.45) / 0.55) : 0;

    drawPlasmidRing(ctx, plasX, plasY, plasSize, {
      cutT: plasCut,
      insertT: plasInsert,
      sealT: plasSeal,
      match: true,
      recombinant: isMatch && plasSeal >= 0.98,
      glow: isMatch && plasSeal > 0.3,
    }, cols);

    // Clear no-cut indicator when a mismatched enzyme cannot bind or cut the plasmid site
    if (isMismatch && t > 0.22) {
      const noCutX = plasX;
      const noCutY = plasY - plasSize * 0.46;
      ctx.save();
      ctx.strokeStyle = pal.danger;
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(noCutX - 10, noCutY - 10); ctx.lineTo(noCutX + 10, noCutY + 10);
      ctx.moveTo(noCutX + 10, noCutY - 10); ctx.lineTo(noCutX - 10, noCutY + 10);
      ctx.stroke();
      ctx.restore();
    }

    // DNA ligase clasp active on match seal, idle/dim beside uncut plasmid on mismatch
    if (isMatch && joinP > 0.28 && transP < 0.5) {
      const ligA = transP < 0.05 ? 1 : clamp01(1 - transP * 2);
      ctx.save();
      ctx.globalAlpha = ligA;
      drawLigase(ctx, plasX, plasY - plasSize * 0.48, 44, {
        sealT: plasSeal,
        glow: plasSeal > 0.2,
      }, cols);
      ctx.restore();
    } else if (isMismatch && t > 0.32) {
      ctx.save();
      ctx.globalAlpha = 0.52;
      drawLigase(ctx, plasX + plasSize * 0.44, plasY - plasSize * 0.4, 40, { sealT: 0 }, cols);
      ctx.restore();
    }

    this._drawPill(ctx, cols, `Plasmid ${round.plasmidSite}`, plasX, bottomRowY, {
      px: pillPx,
      pad: pillPad,
      bg: isMatch && plasSeal >= 0.95
        ? (day ? darken(cols.good, 0.3) : cols.good)
        : isMismatch && t > 0.35
          ? (day ? darken(pal.danger, 0.18) : pal.danger)
          : tagBg,
      rim: isMatch && plasSeal >= 0.95 ? darken(cols.good, 0.45) : darken(pal.plasmid, 0.25),
      ink: (isMatch && plasSeal >= 0.95) || (isMismatch && t > 0.35)
        ? (day ? cols.bgSurface : inkOn(cols, isMatch ? cols.good : pal.danger))
        : cols.label,
    });

    // --- ZONE 3: E. coli transformation + Insulin readout meter ---
    const transformed = isMatch && transP > 0.55;
    if (isMatch && transP > 0.02 && transP < 0.85) {
      // Glowing recombinant loop travelling from plasmid station into E. coli!
      const gx = plasX + (bacX - plasX) * transP;
      const gy = plasY + (bacY - plasY) * transP - Math.sin(transP * Math.PI) * 24;
      drawPlasmidRing(ctx, gx, gy, 32, { recombinant: true, glow: true }, cols);
    }

    if (transformed) {
      focusGlow(ctx, () => {
        ctx.beginPath();
        ctx.ellipse(bacX, bacY, 58, 30, 0, 0, Math.PI * 2);
      }, cols.good, 8);
    }
    drawBacterium(ctx, bacX, bacY, portrait ? 100 : 116, {
      plasmids: transformed ? 2 : 0,
      recombinant: transformed,
      flagellum: true,
      waveT: t * 0.6,
    }, cols);

    // Compact Insulin meter directly under E. coli
    const meterW = portrait ? 120 : 140;
    const meterH = portrait ? 27 : 28;
    const meterX = bacX - meterW / 2;
    const meterY = bottomRowY - meterH / 2;
    cushionBody(ctx, meterX, meterY, meterW, meterH, 10, day ? cols.bgSurface : mix(cols.bgDeep, cols.bgSurface, 0.4), {
      rimCol: transformed ? darken(cols.good, 0.35) : darken(cols.stroke, 0.25),
      lw: 2.2,
      hi: false,
    });
    const fillFrac = isMatch ? clamp01((transP - 0.35) / 0.65) : 0;
    if (fillFrac > 0.02) {
      cushionBody(ctx, meterX + 3, meterY + 3, (meterW - 6) * fillFrac, meterH - 6, 7, cols.good, {
        rimCol: darken(cols.good, 0.35),
        lw: 1.5,
      });
    }
    const meterText = fillFrac > 0.6 ? 'Insulin made' : 'Insulin: 0';
    ctx.font = font(cols, 800, portrait ? 18 : 19, true);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = fillFrac > 0.6
      ? (day ? darken(cols.good, 0.56) : inkOn(cols, cols.good))
      : cols.label;
    ctx.fillText(meterText, bacX, meterY + meterH / 2 + 1);

    // Italic E. coli label above bacterium
    ctx.font = `italic ${font(cols, 800, portrait ? 20 : 22, true)}`;
    ctx.fillStyle = cols.label;
    ctx.fillText('E. coli', bacX, portrait ? 32 : 34);

    ctx.restore();
  }
}
