// LabBudgetChallengeScene - mini-game@1, sciadv-microscopy L05 (blk-l05-s05).
// GameBoard challenge: match five lab jobs to four instruments (Light ₹0.5L, Phase-contrast ₹2L
// teaching figure, SEM ₹20L, TEM ₹50L) within the inclusive ₹73 lakh budget (total <= 73).
// Pre-selects Job 1 on open (zero empty board), fixes backwards open-jobs counter (5 - answered),
// uses OpticsKit & SpecimenKit visuals, and enforces physically accurate refusals.
// Tokens only: zero hardcoded colour literals.

import { GameBoard, mountGame, finishGame } from 'simulations/base/kit/GameFrame.js';
import { SIM_FIND_CSS, burst } from 'simulations/base/kit/SimFind.js';
import { esc } from 'simulations/base/SimUi.js';
import { microscopeSvg, electronColumnSvg } from '../shared/OpticsKit.js';
import { bloodSmearSvg, parameciumSvg } from '../shared/SpecimenKit.js';

const BUDGET = 73; // ₹73 lakh inclusive (total <= 73)

const JOBS = [
  {
    id: 'j1',
    n: 1,
    title: 'Transparent living protozoa',
    sub: 'Clear, unstained, moving in water',
    need: 'live-clear',
    kind: 'protozoa',
  },
  {
    id: 'j2',
    n: 2,
    title: 'Malaria smear (~1.5\u00A0µm)',
    sub: 'Stained parasites inside RBCs · fast check',
    need: 'smear',
    kind: 'smear',
  },
  {
    id: 'j3',
    n: 3,
    title: '3D pollen surface (20–100\u00A0µm)',
    sub: 'Exterior wall ridges & spines',
    need: 'surface',
    kind: 'pollen',
  },
  {
    id: 'j4',
    n: 4,
    title: 'Organelle interior (< 0.2\u00A0µm)',
    sub: 'Fine membranes inside a cell',
    need: 'interior',
    kind: 'organelle',
  },
  {
    id: 'j5',
    n: 5,
    title: 'River water algae (>= 5\u00A0µm)',
    sub: 'Pollution count · fast & affordable',
    need: 'algae',
    kind: 'algae',
  },
];

const INSTS = [
  {
    id: 'light',
    name: 'Light',
    short: 'Light',
    price: 0.5,
    family: 'light',
    vacuum: false,
    line: '0.2 µm · fast brightfield',
    specLine: '0.2 µm · fast brightfield',
  },
  {
    id: 'phase',
    name: 'Phase-contrast',
    short: 'Phase',
    price: 2,
    family: 'light',
    vacuum: false,
    line: '0.2 µm · clear living cells',
    specLine: '0.2 µm · clear living cells',
  },
  {
    id: 'sem',
    name: 'SEM',
    short: 'SEM',
    price: 20,
    family: 'electron',
    vacuum: true,
    line: 'Vacuum · 3D coated surface',
    specLine: 'Vacuum · 3D coated surface',
  },
  {
    id: 'tem',
    name: 'TEM',
    short: 'TEM',
    price: 50,
    family: 'electron',
    vacuum: true,
    line: 'Vacuum · 2D interior slice',
    specLine: 'Vacuum · 2D interior slice',
  },
];

const JOB = Object.fromEntries(JOBS.map((item) => [item.id, item]));
const INST = Object.fromEntries(INSTS.map((item) => [item.id, item]));

const stripNarr = (svg) => svg.replace(/\sdata-narr="[^"]*"/g, '');
const reducedMotion = () => !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const easeOutCubic = (u) => 1 - (1 - u) ** 3;

function formatLakh(v) {
  return `₹${Number.isInteger(v) ? v : v.toFixed(1)}L`;
}

function formatLakhFull(v) {
  return `₹${Number.isInteger(v) ? v : v.toFixed(1)} lakh`;
}

/** Accurate science & workflow refusal rule; returns '' when valid. */
function refusalReason(jobId, instId) {
  const job = JOB[jobId];
  const inst = INST[instId];
  if (!job || !inst) return '';

  if (job.need === 'live-clear') {
    if (inst.vacuum) return `${inst.name} uses a vacuum: living protozoa die before you see them.`;
    if (inst.id === 'light') return 'Plain brightfield leaves clear living protozoa a faint ghost — use phase-contrast.';
    return '';
  }

  if (job.need === 'smear') {
    if (inst.id === 'sem') return 'Overkill for ~1.5 µm smears: SEM adds vacuum, prep hours, and ₹20L cost for no gain.';
    if (inst.id === 'tem') return 'Overkill for ~1.5 µm smears: TEM adds days of slicing, vacuum, and ₹50L cost.';
    return '';
  }

  if (job.need === 'surface') {
    if (inst.family === 'light') return `${inst.name} lacks 3D surface topography and depth — it cannot map exterior pollen relief.`;
    if (inst.id === 'tem') return 'TEM reads a flat 2D ultra-thin slice, losing the pollen grain’s 3D exterior.';
    return '';
  }

  if (job.need === 'interior') {
    if (inst.family === 'light') return `${inst.name} hits light’s 0.2 µm resolution wall — too coarse for fine organelle interiors.`;
    if (inst.id === 'sem') return 'SEM scans coated surfaces only — it cannot see inside a cell.';
    return '';
  }

  if (job.need === 'algae') {
    if (inst.id === 'sem') return 'Overkill for >= 5 µm algae: SEM adds slow prep, ₹20L cost, and loses optional live view.';
    if (inst.id === 'tem') return 'Overkill for >= 5 µm algae: TEM adds slicing, ₹50L cost, and loses optional live view.';
    return '';
  }

  return '';
}

function jobGlyphSvg(kind) {
  if (kind === 'smear') return bloodSmearSvg({ size: 24, infected: true });
  if (kind === 'protozoa') return parameciumSvg({ view: 'sketch', size: 24 });
  if (kind === 'pollen') {
    return `<svg viewBox="0 0 32 32" width="24" height="24" aria-hidden="true">
      <circle cx="16" cy="16" r="8" fill="var(--sim-series-2)" fill-opacity="0.4" stroke="var(--sim-series-2)" stroke-width="2"/>
      <path d="M16 4 V8 M16 24 V28 M4 16 H8 M24 16 H28 M8 8 L11 11 M21 21 L24 24 M24 8 L21 11 M11 21 L8 24" stroke="var(--sim-series-2)" stroke-width="2" stroke-linecap="round"/>
    </svg>`;
  }
  if (kind === 'organelle') {
    return `<svg viewBox="0 0 32 32" width="24" height="24" aria-hidden="true">
      <ellipse cx="16" cy="16" rx="11" ry="8" fill="var(--sim-series-5)" fill-opacity="0.25" stroke="var(--sim-series-5)" stroke-width="2"/>
      <path d="M9 13 Q16 10 23 13 M10 18 Q16 21 22 18" fill="none" stroke="var(--sim-series-5)" stroke-width="2" stroke-linecap="round"/>
    </svg>`;
  }
  return `<svg viewBox="0 0 32 32" width="24" height="24" aria-hidden="true">
    <circle cx="16" cy="16" r="12" fill="var(--sim-series-3)" fill-opacity="0.18" stroke="var(--sim-series-3)" stroke-width="2"/>
    <ellipse cx="12" cy="14" rx="4.5" ry="2.6" transform="rotate(-22 12 14)" fill="var(--sim-series-3)"/>
    <ellipse cx="20" cy="19" rx="4.5" ry="2.6" transform="rotate(20 20 19)" fill="var(--sim-series-3)"/>
    <circle cx="19" cy="11" r="2.2" fill="var(--sim-series-3)"/>
  </svg>`;
}

function instIconSvg(id) {
  if (id === 'light') return stripNarr(microscopeSvg({ width: 22, height: 28, showBeam: true }));
  if (id === 'phase') return stripNarr(microscopeSvg({ width: 22, height: 28, showBeam: true, activeObj: 2 }));
  if (id === 'sem') return stripNarr(electronColumnSvg({ mode: 'sem', width: 20, height: 28, showBeam: true }));
  return stripNarr(electronColumnSvg({ mode: 'tem', width: 20, height: 28, showBeam: true }));
}

const CSS = `
.gm.lb {
  background: var(--sim-bg-deep);
  color: var(--sim-label);
  padding: 4px 8px;
  gap: 3px;
  border-radius: var(--sim-radius-lg);
}
.lb-grid {
  flex: 1 1 auto;
  min-height: 0;
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr);
  gap: 8px;
  align-items: start;
}
.lb-left, .lb-right {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}
.lb-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}
.lb-title {
  margin: 0;
  font-size: 14px;
  font-weight: 800;
  line-height: 1.12;
  color: var(--sim-label);
}
.lb-open {
  padding: 1px 8px;
  border-radius: var(--sim-radius-pill);
  border: 1.5px solid var(--sim-stroke);
  background: var(--sim-bg-surface);
  color: var(--sim-label);
  font-size: 14px;
  font-weight: 800;
  line-height: 1.1;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}
.lb-jobs {
  display: flex;
  flex-direction: column;
  gap: 3px;
}
.gm.lb .lb-job {
  min-height: 44px;
  padding: 2px 7px;
  display: grid;
  grid-template-columns: 24px minmax(0, 1fr) auto;
  align-items: center;
  gap: 6px;
  text-align: left;
  font-size: 14px;
  line-height: 1.12;
}
.gm.lb .lb-job[aria-pressed="true"] {
  border-color: var(--sim-accent);
  background: color-mix(in oklab, var(--sim-accent) 18%, var(--sim-bg-surface));
  box-shadow: inset 0 0 0 1px var(--sim-accent);
}
.gm.lb .lb-job--sent {
  border-color: var(--sim-good);
  background: color-mix(in oklab, var(--sim-good) 12%, var(--sim-bg-surface));
}
.gm.lb .lb-job--refused {
  border-color: var(--sim-error);
  background: color-mix(in oklab, var(--sim-error) 12%, var(--sim-bg-surface));
}
.lb-jglyph {
  width: 24px;
  height: 24px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
.lb-jglyph svg {
  display: block;
  width: 24px;
  height: 24px;
}
.lb-jtxt {
  display: flex;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
}
.lb-jname {
  font-size: 14px;
  font-weight: 800;
  color: var(--sim-label);
  line-height: 1.12;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.lb-jsub {
  font-size: 14px;
  font-weight: 600;
  color: var(--sim-label-muted);
  line-height: 1.12;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.lb-slot {
  padding: 1px 7px;
  border-radius: var(--sim-radius-pill);
  border: 1.5px solid var(--sim-stroke);
  background: var(--sim-bg-cell);
  color: var(--sim-label-muted);
  font-size: 14px;
  font-weight: 800;
  white-space: nowrap;
}
.lb-slot--set {
  border-color: var(--sim-good);
  background: color-mix(in oklab, var(--sim-good) 18%, var(--sim-bg-surface));
  color: var(--sim-label);
}
.lb-budget {
  background: var(--sim-bg-surface);
  border: var(--sim-border);
  border-radius: var(--sim-radius-md);
  padding: 4px 8px;
  display: flex;
  flex-direction: column;
  gap: 3px;
}
.lb-budget--over {
  border-color: var(--sim-error);
  background: color-mix(in oklab, var(--sim-error) 12%, var(--sim-bg-surface));
}
.lb-budget-row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 6px;
}
.lb-total {
  font-size: 14px;
  font-weight: 800;
  color: var(--sim-label);
  font-variant-numeric: tabular-nums;
}
.lb-cap {
  font-size: 14px;
  font-weight: 700;
  color: var(--sim-label-muted);
  font-variant-numeric: tabular-nums;
}
.lb-bar {
  width: 100%;
  height: 7px;
  border-radius: var(--sim-radius-pill);
  background: var(--sim-bg-cell);
  border: 1px solid var(--sim-stroke);
  overflow: hidden;
}
.lb-bar-fill {
  height: 100%;
  border-radius: var(--sim-radius-pill);
  background: var(--sim-good);
  width: 0%;
}
.lb-budget--over .lb-bar-fill {
  background: var(--sim-error);
}
.lb-insts {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 4px;
}
.gm.lb .lb-inst {
  min-height: 64px;
  padding: 4px 7px;
  display: flex;
  flex-direction: column;
  align-items: stretch;
  justify-content: space-between;
  gap: 2px;
  text-align: left;
  border-width: 2px;
  border-color: var(--lb-fam, var(--sim-stroke));
}
.gm.lb .lb-inst[aria-pressed="true"] {
  background: color-mix(in oklab, var(--lb-fam, var(--sim-accent)) 16%, var(--sim-bg-surface));
  box-shadow: inset 0 0 0 1px var(--lb-fam, var(--sim-accent));
}
.lb-inst-top {
  display: flex;
  align-items: center;
  gap: 5px;
}
.lb-iicon {
  flex: 0 0 auto;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
.lb-iicon svg {
  display: block;
}
.lb-iname-col {
  display: flex;
  flex-direction: column;
  min-width: 0;
  flex: 1 1 auto;
}
.lb-iname {
  font-size: 14px;
  font-weight: 800;
  color: var(--sim-label);
  line-height: 1.12;
  white-space: nowrap;
}
.lb-iprice {
  font-size: 14px;
  font-weight: 800;
  color: var(--sim-label);
  line-height: 1.12;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.lb-iline {
  font-size: 14px;
  font-weight: 600;
  color: var(--sim-label-muted);
  line-height: 1.12;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.lb-actions {
  display: flex;
  align-items: stretch;
  gap: 5px;
}
.lb-fb {
  flex: 1 1 0;
  min-height: 44px;
  margin: 0;
  padding: 4px 7px;
  border-radius: var(--sim-radius-sm);
  border: 1.5px solid var(--sim-stroke);
  background: var(--sim-bg-surface);
  font-size: 14px;
  font-weight: 700;
  line-height: 1.15;
  color: var(--sim-label-muted);
  display: flex;
  align-items: center;
}
.lb-fb--ok {
  border-color: var(--sim-good);
  background: color-mix(in oklab, var(--sim-good) 14%, var(--sim-bg-surface));
  color: var(--sim-label);
}
.lb-fb--bad {
  border-color: var(--sim-error);
  background: color-mix(in oklab, var(--sim-error) 12%, var(--sim-bg-surface));
  color: var(--sim-label);
}
.lb-btns {
  display: flex;
  flex-direction: column;
  gap: 4px;
  flex: 0 0 auto;
}
.gm.lb .lb-check {
  min-height: 44px;
  min-width: 80px;
  padding: 4px 12px;
  background: var(--sim-accent);
  color: var(--sim-ink-on-accent, var(--sim-bg-deep));
  border-color: var(--sim-accent);
  font-size: 15px;
  font-weight: 800;
}

.sim-dom-root--portrait .gm.lb {
  padding: 3px 4px;
  gap: 3px;
}
.sim-dom-root--portrait .lb-grid {
  grid-template-columns: minmax(0, 1fr);
  gap: 4px;
}
.sim-dom-root--portrait .lb-jobs {
  gap: 2px;
}
.sim-dom-root--portrait .gm.lb .lb-job {
  min-height: 48px;
  padding: 2px 5px;
  gap: 5px;
}
.sim-dom-root--portrait .lb-jsub {
  display: none;
}
.sim-dom-root--portrait .gm.lb .lb-inst {
  min-height: 48px;
  padding: 3px 5px;
  gap: 1px;
}
.sim-dom-root--portrait .lb-iline {
  display: none;
}
.sim-dom-root--portrait .lb-fb {
  min-height: 48px;
  padding: 3px 6px;
}
.sim-dom-root--portrait .gm.lb .lb-check {
  min-height: 48px;
}
`;

export class LabBudgetChallengeScene extends GameBoard {
  static WIDTH = 1020;
  static HEIGHT = 260;
  static PORTRAIT_WIDTH = 340;
  static PORTRAIT_HEIGHT = 478;
  static FIT = true;
  static CONTINUOUS = false;
  static ARIA_LABEL = 'Lab budget challenge: match all five jobs to instruments that can do them within the ₹73 lakh inclusive budget. Job 1 is pre-selected; tap an instrument to assign it, then press Check.';
  static OBJECTIVE = {
    prompt: {
      en: 'Match all five lab jobs to working instruments within the ₹73 lakh budget.',
    },
  };

  async setup() {
    this._animFrame = 0;
    this._barPct = 0;
    this._resetState();
    await super.setup();

    mountGame(this, {
      check: false,
      mascot: false,
      css: SIM_FIND_CSS + CSS,
      html: '<div class="gm lb"><div class="lb-grid" data-lb="grid"></div></div>',
    });

    this.root.addEventListener('click', (ev) => {
      const btn = ev.target?.closest?.('[data-act]');
      if (!btn || btn.disabled) return;
      this._onAction(btn.dataset.act, btn.dataset.val);
    });

    this._paint();
  }

  _resetState() {
    this._assign = {};
    this._sel = 'j1'; // Pre-select Job 1 on open (zero empty board)
    this._refusedJob = null;
    this._judged = false;
    this._celebrated = false;
    this._fb = { ok: null, text: 'Job 1 selected — pick an instrument on the right.' };
    this._barPct = 0;
  }

  _used() {
    return [...new Set(Object.values(this._assign).filter(Boolean))];
  }

  _total() {
    return this._used().reduce((sum, id) => sum + INST[id].price, 0);
  }

  _answered() {
    return JOBS.filter((job) => Boolean(this._assign[job.id])).length;
  }

  _passing() {
    return this._answered() === JOBS.length && this._total() <= BUDGET;
  }

  checkObjective() {
    if (this._answered() < JOBS.length) return null;
    const total = this._total();
    if (total <= BUDGET) return { ok: true };
    return { ok: false, value: total, target: BUDGET };
  }

  resetChallenge() {
    super.resetChallenge();
    this._cancelAnim();
    this._resetState();
    this._paint();
  }

  testState() {
    return {
      sel: this._sel,
      assigned: { ...this._assign },
      answered: this._answered(),
      open: JOBS.length - this._answered(),
      total: this._total(),
      budget: BUDGET,
      used: this._used(),
      judged: this._judged,
      ok: this.checkObjective()?.ok ?? null,
      solved: this.solved,
    };
  }

  _onAction(act, val) {
    if (act === 'job') {
      if (!JOB[val]) return;
      this._sel = val;
      this._refusedJob = null;
      this._fb = { ok: null, text: `Job ${JOB[val].n} selected — pick an instrument.` };
      this._paint();
      return;
    }

    if (act === 'inst') {
      if (!INST[val]) return;
      const jobId = this._sel || JOBS[0].id;
      this._sel = jobId;
      const why = refusalReason(jobId, val);
      if (why) {
        this._refusedJob = jobId;
        this._judged = false;
        this._fb = { ok: false, text: `Job ${JOB[jobId].n}: ${why}` };
        this._paint();
        return;
      }

      const prevPct = this._barPct;
      this._assign[jobId] = val;
      this._refusedJob = null;
      this._judged = false;

      const nextOpen = JOBS.find((item) => !this._assign[item.id]);
      if (nextOpen) {
        this._sel = nextOpen.id;
        this._fb = { ok: null, text: `Assigned ${INST[val].short} to Job ${JOB[jobId].n}. Next: Job ${nextOpen.n}.` };
      } else {
        this._fb = { ok: null, text: `All 5 assigned (${formatLakhFull(this._total())}). Press Check.` };
      }

      const targetPct = Math.min(100, (this._total() / BUDGET) * 100);
      this._paint();
      this._animateBar(prevPct, targetPct);
      return;
    }

    if (act === 'check') {
      this._doCheck();
    }
  }

  _doCheck() {
    this._judged = true;
    const answered = this._answered();
    const total = this._total();

    if (answered < JOBS.length) {
      const openCount = JOBS.length - answered;
      const firstOpen = JOBS.find((item) => !this._assign[item.id]);
      if (firstOpen) this._sel = firstOpen.id;
      this._fb = { ok: false, text: `${openCount} of 5 jobs still open.` };
      this._paint();
      return;
    }

    if (total > BUDGET) {
      this._fb = { ok: false, text: `Over budget: ${formatLakhFull(total)} exceeds ${formatLakhFull(BUDGET)}.` };
      this._paint();
      this.requestCheck?.();
      return;
    }

    this._fb = { ok: true, text: `Solved! All 5 jobs covered for ${formatLakhFull(total)} (within ${formatLakhFull(BUDGET)}).` };
    this._paint();
    if (!this._celebrated) {
      this._celebrated = true;
      const anchor = this.root?.querySelector?.('[data-lb="budget"]');
      if (anchor) burst(this.root, 22, anchor);
    }
    finishGame(this);
  }

  _cancelAnim() {
    if (this._animFrame && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(this._animFrame);
      this._animFrame = 0;
    }
  }

  _animateBar(fromPct, toPct) {
    this._cancelAnim();
    if (reducedMotion() || typeof requestAnimationFrame !== 'function' || Math.abs(toPct - fromPct) < 0.5) {
      this._barPct = toPct;
      const fill = this.root?.querySelector?.('[data-lb="bar"]');
      if (fill) fill.style.width = `${toPct.toFixed(1)}%`;
      return;
    }
    const dur = 360;
    this.animateFor?.(dur + 60);
    let t0 = null;
    const tick = (ts) => {
      if (!this.root) { this._animFrame = 0; return; }
      if (t0 === null) t0 = ts;
      const u = Math.min(1, (ts - t0) / dur);
      const pct = fromPct + (toPct - fromPct) * easeOutCubic(u);
      this._barPct = pct;
      const fill = this.root.querySelector('[data-lb="bar"]');
      if (fill) fill.style.width = `${pct.toFixed(1)}%`;
      if (u < 1) {
        this._animFrame = requestAnimationFrame(tick);
      } else {
        this._animFrame = 0;
        this._barPct = toPct;
      }
    };
    this._animFrame = requestAnimationFrame(tick);
  }

  _paint() {
    const grid = this.root?.querySelector?.('[data-lb="grid"]');
    if (!grid) return;

    const answered = this._answered();
    const openCount = JOBS.length - answered;
    const total = this._total();
    const used = this._used();
    const over = total > BUDGET;

    const jobsHtml = JOBS.map((job) => {
      const assignedId = this._assign[job.id];
      const isSelected = this._sel === job.id;
      const isRefused = this._refusedJob === job.id;
      const stateCls = isRefused ? ' lb-job--refused' : assignedId ? ' lb-job--sent' : '';
      const slotCls = assignedId ? 'lb-slot lb-slot--set' : 'lb-slot';
      const slotTxt = assignedId
        ? `${this._judged ? '✓ ' : ''}${INST[assignedId].short}`
        : 'Open';
      return `<button type="button" class="tap btn lb-job${stateCls}" data-act="job" data-val="${job.id}" data-job="${job.id}" aria-pressed="${isSelected ? 'true' : 'false'}">
        <span class="lb-jglyph" aria-hidden="true">${jobGlyphSvg(job.kind)}</span>
        <span class="lb-jtxt">
          <span class="lb-jname">${job.n}. ${esc(job.title)}</span>
          <span class="lb-jsub">${esc(job.sub)}</span>
        </span>
        <span class="${slotCls}">${esc(slotTxt)}</span>
      </button>`;
    }).join('');

    const instsHtml = INSTS.map((inst) => {
      const inUse = used.includes(inst.id);
      const famVar = inst.family === 'light' ? 'var(--sim-series-1)' : 'var(--sim-series-5)';
      return `<button type="button" class="tap btn lb-inst" data-act="inst" data-val="${inst.id}" data-inst="${inst.id}" aria-pressed="${inUse ? 'true' : 'false'}" style="--lb-fam:${famVar}">
        <span class="lb-inst-top">
          <span class="lb-iicon" aria-hidden="true">${instIconSvg(inst.id)}</span>
          <span class="lb-iname-col">
            <span class="lb-iname">${esc(inst.name)}</span>
            <span class="lb-iprice">${formatLakh(inst.price)}${inUse ? ' · in use' : ''}</span>
          </span>
        </span>
        <span class="lb-iline">${esc(inst.specLine)}</span>
      </button>`;
    }).join('');

    const fbCls = this._fb.ok === true ? ' lb-fb--ok' : this._fb.ok === false ? ' lb-fb--bad' : '';
    const openLabel = openCount === 0 ? 'All 5 matched' : `${openCount} of 5 open`;

    grid.innerHTML = `<div class="lb-left">
        <div class="lb-head">
          <h3 class="lb-title">Five lab jobs</h3>
          <span class="lb-open" data-lb="open">${openLabel}</span>
        </div>
        <div class="lb-jobs">${jobsHtml}</div>
      </div>
      <div class="lb-right">
        <div class="lb-budget${over ? ' lb-budget--over' : ''}" data-lb="budget">
          <div class="lb-budget-row">
            <span class="lb-total" data-lb="total">In use: ${formatLakhFull(total)}</span>
            <span class="lb-cap">Budget: ${formatLakhFull(BUDGET)}</span>
          </div>
          <div class="lb-bar" aria-hidden="true"><div class="lb-bar-fill" data-lb="bar" style="width:${this._barPct.toFixed(1)}%"></div></div>
        </div>
        <div class="lb-insts">${instsHtml}</div>
        <div class="lb-actions">
          <p class="lb-fb${fbCls}" data-lb="fb" aria-live="polite">${esc(this._fb.text)}</p>
          <div class="lb-btns">
            <button type="button" class="tap btn lb-check" data-act="check" data-check="1">Check</button>
          </div>
        </div>
      </div>`;
  }

  destroy() {
    this._cancelAnim();
    super.destroy();
  }
}
