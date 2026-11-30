// ControlDialChallengeScene.js - L01 mini-game@1 (tie level L3):
// Assign Steer microbes (cost 1) or Move gene (cost 3) across three jobs — Curd, Bread dough,
// and Bollworm-proof cotton — within a budget of 5 units (unique win: 1 + 1 + 3 = 5).
// Compact <=940px desktop GameBoard, immediately playable (no Begin lock), dark-safe .tap.btn
// contrast, and live Quill cast visuals reacting on every job card.
import { GameBoard, mountGame, onTap, finishGame } from 'simulations/base/kit/GameFrame.js';
import {
  loadColors, alpha, mix, lighten, darken, clamp01,
} from 'simulations/base/kit/SimLook.js';
import { burst, emitSolved } from 'simulations/base/kit/SimFind.js';
import {
  bioPalette, cushionBody, cushionDisc,
  drawBacterium, drawYeast, drawBubbles, drawCottonPlant, drawCaterpillar,
} from '../shared/index.js';

const BUDGET = 5;
const COST = { steer: 1, gene: 3 };
const JOBS = [
  { id: 'curd', title: 'Set thick curd', sub: 'Warm milk with starter microbes' },
  { id: 'dough', title: 'Raise bread dough', sub: 'Flour dough with living yeast' },
  { id: 'cotton', title: 'Bollworm-proof cotton', sub: 'Cotton plant facing caterpillars' },
];

const CV_W = 280;
const CV_H = 92;
const DPR = 2;

const CSS = `
.cdg { gap: 5px; padding: 5px 12px 24px; }
.cdg .gm-head { display: none; }
.cdg-jobs { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; flex: 1 1 auto; align-items: stretch; }
.cdg-card {
  display: flex; flex-direction: column; gap: 3px; padding: 5px 8px;
  border-radius: var(--sim-radius-md, 12px);
  border: 2px solid color-mix(in oklab, var(--sim-stroke) 65%, transparent);
  background: var(--sim-bg-surface); min-width: 0;
}
.cdg-card[data-outcome="ok"] { border-color: var(--sim-good); background: color-mix(in oklab, var(--sim-good) 10%, var(--sim-bg-surface)); }
.cdg-card[data-outcome="fail"] { border-color: var(--sim-error, var(--sim-bad)); background: color-mix(in oklab, var(--sim-error, var(--sim-bad)) 10%, var(--sim-bg-surface)); }
.cdg-top { display: flex; justify-content: space-between; align-items: center; gap: 6px; }
.cdg-title { margin: 0; font-family: var(--sim-font-display, var(--sim-font)); font-size: 16px; font-weight: 800; color: var(--sim-label); line-height: 1.15; }
.cdg-badge {
  padding: 2px 8px; border-radius: 999px; font-size: 14px; font-weight: 800; white-space: nowrap;
  border: 1.5px solid color-mix(in oklab, var(--sim-stroke) 65%, transparent);
  background: var(--sim-bg-deep); color: var(--sim-label);
}
.cdg-badge[data-tone="ok"] { border-color: var(--sim-good); background: color-mix(in oklab, var(--sim-good) 20%, var(--sim-bg-surface)); color: var(--sim-label); }
.cdg-badge[data-tone="fail"] { border-color: var(--sim-error, var(--sim-bad)); background: color-mix(in oklab, var(--sim-error, var(--sim-bad)) 18%, var(--sim-bg-surface)); color: var(--sim-label); }
.cdg-vis {
  width: 100%; height: 92px; border-radius: 10px; overflow: hidden;
  border: 1.5px solid color-mix(in oklab, var(--sim-stroke) 45%, transparent);
  background: var(--sim-bg-deep);
}
.cdg-vis canvas { display: block; width: 100%; height: 100%; pointer-events: none; }
.cdg-sub { margin: 0; font-size: 14px; font-weight: 600; color: var(--sim-label-muted); line-height: 1.18; }
.cdg-picks { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 6px; margin-top: auto; }
.cdg .cdg-picks .btn {
  min-height: 44px; padding: 3px 6px; font-size: 14px; font-weight: 800; line-height: 1.15;
  display: flex; align-items: center; justify-content: center; text-align: center;
}
.cdg .cdg-picks .btn[aria-pressed="true"] {
  background: var(--sim-accent) !important;
  color: var(--sim-ink-on-accent, var(--sim-bg-deep)) !important;
  border-color: color-mix(in oklab, var(--sim-accent) 65%, var(--sim-label)) !important;
}

.cdg-bar {
  display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 10px; align-items: center;
  padding: 4px 10px; border-radius: var(--sim-radius-md, 12px);
  border: 2px solid color-mix(in oklab, var(--sim-stroke) 55%, transparent);
  background: var(--sim-bg-surface);
}
.cdg-budget { display: flex; align-items: center; gap: 10px; min-width: 0; }
.cdg-blabel { font-size: 15px; font-weight: 800; color: var(--sim-label); white-space: nowrap; }
.cdg-segs { display: flex; gap: 5px; flex: 1 1 auto; min-width: 90px; max-width: 240px; }
.cdg-seg {
  flex: 1; height: 16px; border-radius: 999px;
  background: color-mix(in oklab, var(--sim-stroke) 26%, var(--sim-bg-deep));
  border: 1.5px solid color-mix(in oklab, var(--sim-stroke) 55%, transparent);
}
.cdg-seg[data-fill="used"] { background: var(--sim-accent); border-color: color-mix(in oklab, var(--sim-accent) 65%, var(--sim-label)); }
.cdg-seg[data-fill="over"] { background: var(--sim-error, var(--sim-bad)); border-color: var(--sim-error, var(--sim-bad)); }
.cdg-seg[data-fill="win"] { background: var(--sim-good); border-color: var(--sim-good); }
.cdg-bread {
  font-family: var(--sim-font-display, var(--sim-font)); font-size: 16px; font-weight: 800;
  color: var(--sim-label); white-space: nowrap; font-variant-numeric: tabular-nums;
}
.cdg-bread[data-state="over"] { color: var(--sim-error, var(--sim-bad)); }
.cdg-bread[data-state="win"] { color: var(--sim-good); }
.cdg-acts { display: flex; gap: 8px; flex-wrap: nowrap; }
.cdg .cdg-acts .btn { min-height: 44px; padding: 0 16px; font-size: 15px; font-weight: 800; white-space: nowrap; }
.cdg .cdg-primary {
  background: var(--sim-accent) !important;
  color: var(--sim-ink-on-accent, var(--sim-bg-deep)) !important;
  border-color: color-mix(in oklab, var(--sim-accent) 65%, var(--sim-label)) !important;
}

.cdg-foot {
  display: flex; align-items: center; justify-content: space-between; gap: 8px; min-height: 28px;
  padding: 4px 10px; border-radius: var(--sim-radius-md, 12px);
  border: 1.5px solid color-mix(in oklab, var(--sim-stroke) 55%, transparent);
  background: var(--sim-bg-surface);
}
.cdg-foot[data-state="win"] { border-color: var(--sim-good); background: color-mix(in oklab, var(--sim-good) 16%, var(--sim-bg-surface)); }
.cdg-foot[data-state="miss"] { border-color: var(--sim-error, var(--sim-bad)); background: color-mix(in oklab, var(--sim-error, var(--sim-bad)) 14%, var(--sim-bg-surface)); }
.cdg-status { margin: 0; font-size: 14px; font-weight: 700; color: var(--sim-label); line-height: 1.2; }

.sim-dom-root--portrait .cdg { padding: 4px 5px 38px; gap: 3px; }
.sim-dom-root--portrait .cdg-jobs { grid-template-columns: minmax(0, 1fr); gap: 3px; flex: 0 0 auto; }
.sim-dom-root--portrait .cdg-card { display: grid; grid-template-columns: 74px minmax(0, 1fr); grid-template-rows: auto auto; gap: 3px 6px; padding: 4px 6px; align-items: center; }
.sim-dom-root--portrait .cdg-vis { grid-row: 1 / 3; height: auto; aspect-ratio: 4 / 3; }
.sim-dom-root--portrait .cdg-top { grid-column: 2; }
.sim-dom-root--portrait .cdg-title { font-size: 14px; }
.sim-dom-root--portrait .cdg-badge { font-size: 14px; padding: 1px 6px; }
.sim-dom-root--portrait .cdg-sub { display: none; }
.sim-dom-root--portrait .cdg-picks { grid-column: 2; gap: 5px; }
.sim-dom-root--portrait .cdg .cdg-picks .btn { min-height: 50px; font-size: 14px; padding: 2px 4px; }
.sim-dom-root--portrait .cdg-bar { grid-template-columns: minmax(0, 1fr); gap: 4px; padding: 4px 6px; }
.sim-dom-root--portrait .cdg-budget { justify-content: space-between; gap: 6px; }
.sim-dom-root--portrait .cdg-blabel { font-size: 14px; }
.sim-dom-root--portrait .cdg-bread { font-size: 14px; }
.sim-dom-root--portrait .cdg-acts { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 6px; }
.sim-dom-root--portrait .cdg .cdg-acts .btn { width: 100%; min-height: 50px; font-size: 14px; padding: 0 8px; }
.sim-dom-root--portrait .cdg-foot { padding: 4px 8px; }
.sim-dom-root--portrait .cdg-status { font-size: 14px; }
`;

export class ControlDialChallengeScene extends GameBoard {
  static WIDTH = 1080;
  static HEIGHT = 330;
  static PORTRAIT_WIDTH = 340;
  static PORTRAIT_HEIGHT = 508;
  static ARIA_LABEL = 'Control budget mini-game: assign Steer (1) or Move gene (3) to Set thick curd, Raise bread dough, and Bollworm-proof cotton within a budget of 5 units.';
  static OBJECTIVE = {
    prompt: {
      en: 'Finish all three jobs — curd, bread dough, and bollworm-proof cotton — within a budget of 5.',
    },
  };

  constructor(container, config) {
    super(container, config);
    this._picks = { curd: null, dough: null, cotton: null };
    this._tested = false;
    this._animP = 0; // 0..1 reaction animation after pressing Test batch
    this._verdict = null;
    this._msg = 'Pick Steer (1) or Move gene (3) for each job, then press Test batch.';
    this._footState = 'idle';
    this._celebrated = false;
    this._colors = null;
    this._frameId = 0;
    this._prevTs = 0;
  }

  async setup() {
    await super.setup();
    const cardsHtml = JOBS.map((j) => `
      <article class="cdg-card" id="cdg-card-${j.id}" data-job="${j.id}" data-outcome="idle">
        <div class="cdg-top">
          <h3 class="cdg-title">${j.title}</h3>
          <span class="cdg-badge" id="cdg-badge-${j.id}" data-tone="idle">Open</span>
        </div>
        <div class="cdg-vis"><canvas id="cdg-cv-${j.id}" aria-hidden="true"></canvas></div>
        <p class="cdg-sub">${j.sub}</p>
        <div class="cdg-picks">
          <button type="button" class="tap btn" id="cdg-pick-${j.id}-steer" data-pick="${j.id}:steer" aria-pressed="false">Steer (1)</button>
          <button type="button" class="tap btn" id="cdg-pick-${j.id}-gene" data-pick="${j.id}:gene" aria-pressed="false">Move gene (3)</button>
        </div>
      </article>
    `).join('');

    const segsHtml = Array.from({ length: BUDGET }, (_, idx) => `<span class="cdg-seg" id="cdg-seg-${idx}" data-fill="empty"></span>`).join('');

    mountGame(this, {
      check: false,
      mascot: false,
      css: CSS,
      onResize: () => this._paintAll(),
      html: `<div class="gm cdg">
        <div class="gm-head"><h2>Control budget</h2></div>
        <div class="cdg-jobs" data-narr="job-cards">${cardsHtml}</div>
        <div class="cdg-bar" data-narr="budget-bar">
          <div class="cdg-budget">
            <span class="cdg-blabel">Budget</span>
            <div class="cdg-segs">${segsHtml}</div>
            <span class="cdg-bread" id="cdg-bread" data-state="idle">0 / ${BUDGET}</span>
          </div>
          <div class="cdg-acts">
            <button type="button" class="tap btn cdg-primary" id="cdg-test">Test batch</button>
            <button type="button" class="tap btn" id="cdg-reset">Try again</button>
          </div>
        </div>
        <div class="cdg-foot" id="cdg-foot" data-state="idle">
          <p class="cdg-status" id="cdg-status" aria-live="polite">${this._msg}</p>
        </div>
      </div>`,
    });

    const q = (s) => this.root?.querySelector(s);
    this._breadEl = q('#cdg-bread');
    this._footEl = q('#cdg-foot');
    this._statusEl = q('#cdg-status');
    this._testBtn = q('#cdg-test');
    this._resetBtn = q('#cdg-reset');
    this._segs = [];
    for (let i = 0; i < BUDGET; i++) {
      const seg = q(`#cdg-seg-${i}`);
      if (seg) this._segs.push(seg);
    }
    this._canvases = {};
    this._cards = {};
    this._badges = {};
    this._pickBtns = {};

    for (const j of JOBS) {
      this._canvases[j.id] = q(`#cdg-cv-${j.id}`);
      this._cards[j.id] = q(`#cdg-card-${j.id}`);
      this._badges[j.id] = q(`#cdg-badge-${j.id}`);
      const steerBtn = q(`#cdg-pick-${j.id}-steer`);
      const geneBtn = q(`#cdg-pick-${j.id}-gene`);
      this._pickBtns[j.id] = { steer: steerBtn, gene: geneBtn };
      if (steerBtn) onTap(steerBtn, () => this._togglePick(j.id, 'steer'));
      if (geneBtn) onTap(geneBtn, () => this._togglePick(j.id, 'gene'));
    }

    if (this._testBtn) onTap(this._testBtn, () => this._onTest());
    if (this._resetBtn) onTap(this._resetBtn, () => this._onReset());

    this._colors = loadColors(this.container || this.root);
    this._syncUi();
    this._paintAll();
  }

  refreshTheme() {
    super.refreshTheme();
    this._colors = loadColors(this.container || this.root);
    this._paintAll();
  }

  _spent() {
    let sum = 0;
    for (const j of JOBS) {
      const p = this._picks[j.id];
      if (p) sum += COST[p];
    }
    return sum;
  }

  _jobOutcome(id) {
    if (!this._tested) return 'idle';
    const p = this._picks[id];
    if (!p) return 'fail';
    if (id === 'cotton') return p === 'gene' ? 'ok' : 'fail';
    return 'ok';
  }

  _togglePick(jobId, tool) {
    this._stopAnim();
    this._picks[jobId] = this._picks[jobId] === tool ? null : tool;
    this._tested = false;
    this._animP = 0;
    this._verdict = null;
    this._footState = 'idle';
    const spent = this._spent();
    const chosen = JOBS.filter((j) => this._picks[j.id]).length;
    if (spent > BUDGET) {
      this._msg = `Plan costs ${spent} / ${BUDGET} units (over budget). Switch a job or test to see what happens.`;
    } else if (chosen === JOBS.length) {
      this._msg = `All three jobs assigned (${spent} / ${BUDGET} units). Press Test batch!`;
    } else {
      this._msg = 'Pick Steer (1) or Move gene (3) for every job, then press Test batch.';
    }
    this._syncUi();
    this._paintAll();
  }

  _onTest() {
    const missing = JOBS.filter((j) => !this._picks[j.id]);
    if (missing.length > 0) {
      this._tested = false;
      this._footState = 'miss';
      this._msg = `Choose a tool for ${missing.map((m) => m.title.toLowerCase()).join(' and ')} before testing.`;
      this._syncUi();
      return;
    }

    this._tested = true;
    const spent = this._spent();
    const cottonOk = this._picks.cotton === 'gene';
    const allOk = cottonOk;
    const won = allOk && spent <= BUDGET;

    if (won) {
      this._verdict = { ok: true, value: spent, target: BUDGET };
      this._footState = 'win';
      this._msg = `All three jobs succeeded in ${spent} / ${BUDGET} units! Steering handles microbes; gene transfer protects cotton.`;
      this.celebrate();
      finishGame(this);
    } else if (!cottonOk && spent > BUDGET) {
      this._verdict = { ok: false, value: spent, target: BUDGET, hint: 'Bollworms ate the cotton and the plan exceeded budget 5.' };
      this._footState = 'miss';
      this._msg = `Over budget (${spent} / ${BUDGET}) and bollworms ate the cotton — steering cannot add a new gene to a plant.`;
    } else if (!cottonOk) {
      this._verdict = { ok: false, value: spent, target: BUDGET, hint: 'Steering warmth or time cannot add a bollworm-resisting gene to cotton.' };
      this._footState = 'miss';
      this._msg = 'Bollworms damaged the cotton! Warmth and time cannot move a new gene into a plant. Try again.';
    } else {
      this._verdict = { ok: false, value: spent, target: BUDGET, hint: 'Over budget of 5 — use Steer (1) where natural microbes already do the job.' };
      this._footState = 'miss';
      this._msg = `All three worked, but ${spent} units broke the budget of ${BUDGET}. Use Steer (1) where natural microbes already work.`;
    }

    this._syncUi();
    this._startAnim();
    this.requestUiUpdate?.();
  }

  _onReset() {
    this._stopAnim();
    if (typeof this.resetChallenge === 'function') this.resetChallenge();
    this._picks = { curd: null, dough: null, cotton: null };
    this._tested = false;
    this._animP = 0;
    this._verdict = null;
    this._footState = 'idle';
    this._msg = 'Pick Steer (1) or Move gene (3) for each job, then press Test batch.';
    this._syncUi();
    this._paintAll();
  }

  celebrate() {
    if (this._celebrated) return;
    this._celebrated = true;
    try {
      if (this._footEl) burst(this._footEl, 24);
      emitSolved?.('control-dial-challenge');
    } catch { /* ignore headless */ }
  }

  _startAnim() {
    this._stopAnim();
    const reduced = typeof globalThis.matchMedia === 'function'
      && globalThis.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || typeof requestAnimationFrame !== 'function') {
      this._animP = 1;
      this._paintAll();
      return;
    }
    this._animP = 0;
    this._prevTs = 0;
    const dur = 0.65;
    const step = (ts) => {
      this._frameId = 0;
      if (!this.root) return;
      const dt = this._prevTs ? Math.min(0.05, Math.max(0, (ts - this._prevTs) / 1000)) : 0.016;
      this._prevTs = ts;
      this._animP = clamp01(this._animP + dt / dur);
      this._paintAll();
      if (this._animP < 1) {
        this._frameId = requestAnimationFrame(step);
      }
    };
    this._frameId = requestAnimationFrame(step);
  }

  _stopAnim() {
    if (this._frameId && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(this._frameId);
    }
    this._frameId = 0;
  }

  _syncUi() {
    const spent = this._spent();
    const won = this._verdict?.ok === true;
    const over = spent > BUDGET;

    if (this._breadEl) {
      this._breadEl.textContent = `${spent} / ${BUDGET}`;
      this._breadEl.dataset.state = won ? 'win' : over ? 'over' : 'idle';
    }
    for (let i = 0; i < this._segs.length; i++) {
      const seg = this._segs[i];
      if (won) seg.dataset.fill = 'win';
      else if (over) seg.dataset.fill = 'over';
      else seg.dataset.fill = i < spent ? 'used' : 'empty';
    }

    for (const j of JOBS) {
      const pick = this._picks[j.id];
      const out = this._jobOutcome(j.id);
      const card = this._cards[j.id];
      const badge = this._badges[j.id];
      if (card) card.dataset.outcome = out;
      if (badge) {
        badge.dataset.tone = out;
        if (!this._tested) {
          badge.textContent = pick === 'steer' ? 'Steer (1)' : pick === 'gene' ? 'Gene (3)' : 'Open';
        } else if (out === 'ok') {
          badge.textContent = j.id === 'curd' ? 'Thick curd' : j.id === 'dough' ? 'Risen dough' : 'Protected';
        } else {
          badge.textContent = j.id === 'cotton' ? 'Eaten!' : 'Failed';
        }
      }
      const btns = this._pickBtns[j.id];
      if (btns?.steer) btns.steer.setAttribute('aria-pressed', String(pick === 'steer'));
      if (btns?.gene) btns.gene.setAttribute('aria-pressed', String(pick === 'gene'));
    }

    if (this._footEl) this._footEl.dataset.state = this._footState;
    if (this._statusEl) {
      this._statusEl.textContent = this._msg;
      if (won) this._statusEl.setAttribute('data-sim-found', '');
      else this._statusEl.removeAttribute('data-sim-found');
    }
  }

  _paintAll() {
    const c = this._colors || loadColors(this.container || this.root);
    this._colors = c;
    const pal = bioPalette(c);
    for (const j of JOBS) {
      const cv = this._canvases[j.id];
      if (!cv) continue;
      if (cv.width !== CV_W * DPR || cv.height !== CV_H * DPR) {
        cv.width = CV_W * DPR;
        cv.height = CV_H * DPR;
      }
      const ctx = cv.getContext?.('2d');
      if (!ctx) continue;
      ctx.save();
      ctx.scale(DPR, DPR);
      this._drawJobCanvas(ctx, c, pal, j.id);
      ctx.restore();
    }
  }

  _drawJobCanvas(ctx, c, pal, id) {
    const bgTop = pal.day ? lighten(c.bgSurface, 0.2) : c.bgDeep;
    const bench = pal.day ? mix(c.bgSurface, c.s8, 0.14) : mix(c.bgDeep, c.stroke, 0.25);
    ctx.fillStyle = bgTop;
    ctx.fillRect(0, 0, CV_W, CV_H);
    ctx.fillStyle = bench;
    ctx.fillRect(0, CV_H - 18, CV_W, 18);

    const p = this._tested ? this._animP : 0;
    const out = this._jobOutcome(id);

    if (id === 'curd') {
      this._drawCurdBowl(ctx, c, pal, out === 'ok' ? p : 0);
    } else if (id === 'dough') {
      this._drawDoughBowl(ctx, c, pal, out === 'ok' ? p : 0);
    } else {
      this._drawCottonField(ctx, c, pal, out, p);
    }
  }

  _drawCurdBowl(ctx, c, pal, thick) {
    const cx = CV_W * 0.5;
    const cy = 57;
    const milkCol = pal.day ? lighten(c.bgSurface, 0.45) : mix(c.label, c.bgSurface, 0.25);
    const curdCol = mix(milkCol, c.gold, 0.24 * thick);
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(cx, cy - 8 - thick * 4, 54, 12 + thick * 4, 0, 0, Math.PI * 2);
    ctx.fillStyle = curdCol;
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.5);
    ctx.lineWidth = 2;
    ctx.stroke();

    if (thick > 0.2) {
      ctx.globalAlpha = clamp01((thick - 0.15) / 0.6);
      cushionDisc(ctx, cx - 20, cy - 10, 10 * thick, curdCol, { lw: 1.4, shade: 0.12 });
      cushionDisc(ctx, cx + 16, cy - 9, 11 * thick, curdCol, { lw: 1.4, shade: 0.12 });
      cushionDisc(ctx, cx, cy - 13, 12 * thick, curdCol, { lw: 1.4, shade: 0.12 });
      ctx.globalAlpha = 1;
    }

    ctx.beginPath();
    ctx.moveTo(cx - 56, cy - 8);
    ctx.quadraticCurveTo(cx - 50, cy + 24, cx, cy + 26);
    ctx.quadraticCurveTo(cx + 50, cy + 24, cx + 56, cy - 8);
    ctx.closePath();
    ctx.fillStyle = pal.ceramic;
    ctx.fill();
    ctx.strokeStyle = darken(pal.ceramic, 0.4);
    ctx.lineWidth = 2.4;
    ctx.stroke();

    const nRods = thick > 0.2 ? 3 : 1;
    for (let i = 0; i < nRods; i++) {
      const rx = cx - 42 + i * 42;
      const ry = 18 + (i % 2) * 7;
      drawBacterium(ctx, rx, ry, 28, { plasmids: 0, flagellum: false, angle: -0.2 + i * 0.2 }, c);
    }
    ctx.restore();
  }

  _drawDoughBowl(ctx, c, pal, rise) {
    const cx = CV_W * 0.5;
    const cy = 60;
    const doughCol = mix(pal.yeast, pal.riceWhite, 0.52);

    ctx.save();
    const domeH = 14 + rise * 24;
    const domeW = 48 + rise * 12;
    ctx.beginPath();
    ctx.ellipse(cx, cy - 6 - rise * 4, domeW, domeH, 0, Math.PI, Math.PI * 2);
    ctx.lineTo(cx + domeW, cy - 3);
    ctx.lineTo(cx - domeW, cy - 3);
    ctx.closePath();
    ctx.fillStyle = doughCol;
    ctx.fill();
    ctx.strokeStyle = darken(doughCol, 0.36);
    ctx.lineWidth = 2.2;
    ctx.stroke();

    if (rise > 0.1) {
      drawBubbles(ctx, { x: cx - 44, y: 6, w: 88, h: 34 }, rise * 0.85, {
        count: 6, seed: 29, minR: 3, maxR: 5.5, tint: pal.coolant, alpha: 0.85 * rise,
      }, c);
      drawYeast(ctx, cx - 76, 26, 24, { budT: rise * 0.85 }, c);
      drawYeast(ctx, cx + 76, 24, 22, { budT: rise * 0.7 }, c);
    } else {
      drawYeast(ctx, cx - 74, 30, 22, { budT: 0 }, c);
    }

    cushionBody(ctx, cx - 54, cy - 6, 108, 26, 12, pal.ceramic, { lw: 2.2 });
    ctx.restore();
  }

  _drawCottonField(ctx, c, pal, out, p) {
    const damaged = out === 'fail' ? p : 0;
    const protectedGlow = out === 'ok' && p > 0.2;
    drawCottonPlant(ctx, CV_W * 0.42, CV_H - 8, 82, {
      damaged,
      btGlow: protectedGlow,
      bolls: 4,
    }, c);

    const catX = out === 'fail'
      ? CV_W * 0.62 - 20 * p
      : out === 'ok'
        ? CV_W * 0.72 + 16 * p
        : CV_W * 0.72;
    const catY = out === 'fail' ? 50 : 62;
    drawCaterpillar(ctx, catX, catY, 50, {
      crawlT: p * 1.5,
      sickT: out === 'ok' ? p : 0,
      facing: out === 'ok' ? 1 : -1,
    }, c);
  }

  checkObjective() {
    return this._verdict;
  }

  testState() {
    return {
      picks: { ...this._picks },
      spent: this._spent(),
      budget: BUDGET,
      tested: this._tested,
      ok: this._verdict ? this._verdict.ok === true : null,
      celebrated: this._celebrated,
    };
  }

  destroy() {
    this._stopAnim();
    this._canvases = null;
    this._cards = null;
    this._badges = null;
    this._pickBtns = null;
    super.destroy();
  }
}
