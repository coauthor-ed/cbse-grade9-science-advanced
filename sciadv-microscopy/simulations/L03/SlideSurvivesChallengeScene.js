// SlideSurvivesChallengeScene - mini-game@1, sciadv-microscopy L03 (blk-l03-s06).
// Compact GameBoard bench: three slide-mounting jobs, six step chips, mini SpecimenKit.glassSlideSvg
// previews per job, and a 0.6 s time-check animation (drying/bubbles on failure vs crisp clear/swimming
// on success). Strict order validation:
//   Job 1 (1 h live check): water -> coverslip (no chemicals, coverslip after water) -> "1 h check: still swimming"
//   Job 2 (6 mo archive): fix -> stain -> dehydrate -> seal -> coverslip (rejects coverslip before seal) -> "6 mo check: still clear"
//   Job 3 (observe alive -> fresh permanent slide): water -> coverslip -> Observe alive (logs "Seen alive (1 h)"
//     and automatically clears tray for fresh permanent build) -> fix -> stain -> dehydrate -> seal -> coverslip
//     -> "Seen alive, then archived".
// Tokens only: zero hardcoded colour literals.

import { GameBoard, mountGame, finishGame } from 'simulations/base/kit/GameFrame.js';
import { SIM_FIND_CSS, burst } from 'simulations/base/kit/SimFind.js';
import { esc } from 'simulations/base/SimUi.js';
import { glassSlideSvg } from '../shared/SpecimenKit.js';

const STEPS = [
  { id: 'water', label: 'Water drop', short: 'Water' },
  { id: 'fix', label: 'Fix', short: 'Fix' },
  { id: 'stain', label: 'Stain', short: 'Stain' },
  { id: 'dehydrate', label: 'Dehydrate', short: 'Dehydrate' },
  { id: 'seal', label: 'Resin seal', short: 'Seal' },
  { id: 'coverslip', label: 'Coverslip', short: 'Coverslip' },
];
const SHORT_LABEL = Object.fromEntries(STEPS.map((s) => [s.id, s.short]));
const CHEMICAL = ['fix', 'stain', 'dehydrate', 'seal'];
const KILL_REASON = {
  fix: 'Fixative killed the protists',
  stain: 'Stain killed the protists',
  dehydrate: 'Dehydration dried out the protists',
  seal: 'Resin seal killed the protists',
};

const JOBS = [
  { id: 'j1', name: 'Job 1', badge: '1 h live', req: 'Pond protists still swimming at 1 h' },
  { id: 'j2', name: 'Job 2', badge: '6 mo archive', req: 'Sealed slide still clear at 6 mo' },
  { id: 'j3', name: 'Job 3', badge: '1 h → 6 mo', req: 'Observe alive, then fresh permanent slide' },
];

const PERM_ORDER = ['fix', 'stain', 'dehydrate', 'seal', 'coverslip'];
const MAX_STEPS = 6;
const CHECK_DUR_MS = 600;

const reducedMotion = () => !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const easeOutCubic = (u) => 1 - (1 - u) ** 3;

/* -------------------------------------------------------------- strict rules */

const isWaterMount = (steps) => (
  steps.length === 2 && steps[0] === 'water' && steps[1] === 'coverslip'
);

/** Job 1: 1-hour live check — strict water -> coverslip, zero chemicals. */
function judgeJob1(steps) {
  const killer = steps.find((s) => CHEMICAL.includes(s));
  if (killer) return { ok: false, text: KILL_REASON[killer], failMode: 'chemical' };
  const hasWater = steps.includes('water');
  const hasCov = steps.includes('coverslip');
  if (!hasWater) return { ok: false, text: 'No water drop: nothing keeps protists alive', failMode: 'dry' };
  if (!hasCov) return { ok: false, text: 'No coverslip: drop dries within the hour', failMode: 'dry' };
  if (steps.indexOf('coverslip') < steps.indexOf('water')) {
    return { ok: false, text: 'Coverslip before water: trapped dry air', failMode: 'dry' };
  }
  if (steps.length > 2) {
    return { ok: false, text: 'Extra step on water mount: use water then coverslip', failMode: 'dry' };
  }
  return { ok: true, text: '1 h check: still swimming', failMode: null };
}

/** Permanent chain: strict fix -> stain -> dehydrate -> seal -> coverslip (no water, coverslip strictly after seal). */
function judgePermanent(steps) {
  const has = (id) => steps.includes(id);
  const at = (id) => steps.indexOf(id);
  if (has('water')) return { ok: false, text: 'Water left on slide: rot and bubbles at 6 mo', failMode: 'dry' };
  if (!has('fix')) return { ok: false, text: 'No fixative: cells distorted and rotted', failMode: 'dry' };
  if (has('stain') && at('stain') < at('fix')) {
    return { ok: false, text: 'Stained before fixing: cells smeared', failMode: 'dry' };
  }
  if (!has('stain')) return { ok: false, text: 'No stain: clear cells stay washed out', failMode: 'dry' };
  if (has('seal') && (!has('dehydrate') || at('seal') < at('dehydrate'))) {
    return { ok: false, text: 'Sealed while wet: trapped cloudy bubbles', failMode: 'dry' };
  }
  if (!has('dehydrate')) return { ok: false, text: 'Not dehydrated: water left inside tissue', failMode: 'dry' };
  if (!has('seal')) return { ok: false, text: 'No resin seal: dried out before 6 mo', failMode: 'dry' };
  if (!has('coverslip')) return { ok: false, text: 'No coverslip: open to air and dust', failMode: 'dry' };
  if (at('coverslip') < at('seal')) {
    return { ok: false, text: 'Coverslip placed before seal: cannot seal underneath', failMode: 'dry' };
  }
  if (steps.length !== PERM_ORDER.length || !PERM_ORDER.every((id, i) => steps[i] === id)) {
    return { ok: false, text: 'Wrong order: fix, stain, dehydrate, seal, coverslip', failMode: 'dry' };
  }
  return { ok: true, text: '6 mo check: still clear', failMode: null };
}

function judgeJob(id, job) {
  if (id === 'j1') {
    if (!job.steps.length) return null;
    return judgeJob1(job.steps);
  }
  if (id === 'j2') {
    if (!job.steps.length) return null;
    return judgePermanent(job.steps);
  }
  // Job 3: observe alive (water -> coverslip -> Observe alive) -> fresh permanent slide
  if (!job.observed) {
    if (!job.steps.length) return null;
    if (isWaterMount(job.steps)) {
      return { ok: false, text: 'Press Observe alive first, then build the permanent slide', failMode: 'dry' };
    }
    return { ok: false, text: 'Never seen alive: build water mount and observe first', failMode: 'dry' };
  }
  if (!job.steps.length) {
    return { ok: false, text: 'Seen alive (1 h), now build a fresh permanent slide', failMode: 'dry' };
  }
  const chain = judgePermanent(job.steps);
  return chain.ok
    ? { ok: true, text: 'Seen alive, then archived', failMode: null }
    : chain;
}

/* -------------------------------------------------------------- mini slide SVG */

function slidePreviewSvg(id, job, sweepFrac) {
  const hasSeal = job.steps.includes('seal');
  const hasStain = job.steps.includes('stain');
  const hasWater = job.steps.includes('water');
  const line = job.line;

  let mount = hasSeal || (hasStain && !hasWater) ? 'permanent' : 'water';
  let months = 0;

  if (line) {
    if (line.ok) {
      if (id === 'j1') {
        mount = 'water';
        months = 0;
      } else {
        mount = 'permanent';
        months = 6 * sweepFrac;
      }
    } else {
      // Failed slide visibly dries / bubbles / shrivels during 0.6 s sweep
      mount = 'water';
      months = 6 * sweepFrac;
    }
  } else if (id === 'j3' && job.observed && !job.steps.length) {
    mount = 'permanent';
    months = 0;
  }

  let svg = glassSlideSvg({ mount, months, width: 92, height: 34 });

  // For passing Job 1 (1 h live check), overlay a tiny swimming protist glide during the 0.6 s check
  if (id === 'j1' && line && line.ok) {
    const swimX = (Math.sin(sweepFrac * Math.PI * 2) * 5).toFixed(1);
    const swimY = (Math.cos(sweepFrac * Math.PI * 2) * 2).toFixed(1);
    const protist = `<g transform="translate(${swimX},${swimY})">`
      + `<ellipse cx="105" cy="36" rx="10" ry="5" style="fill:var(--sim-good);fill-opacity:0.75;stroke:var(--sim-label);stroke-width:1.4"/>`
      + `</g>`;
    svg = svg.replace('</svg>', protist + '</svg>');
  }
  return svg;
}

/* -------------------------------------------------------------- styles */

const CSS = `
.gm.ssc {
  background: var(--sim-bg-deep);
  color: var(--sim-label);
  padding: 4px 7px;
  gap: 4px;
  border-radius: var(--sim-radius-lg);
}
.ssc-grid {
  flex: 1 1 auto;
  min-height: 0;
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr);
  gap: 8px;
  align-items: start;
}
.ssc-jobs {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}
.gm.ssc .ssc-job {
  width: 100%;
  min-height: 76px;
  padding: 4px 7px;
  display: grid;
  grid-template-columns: 94px minmax(0, 1fr);
  gap: 6px;
  align-items: center;
  text-align: left;
  font-size: 14px;
  line-height: 1.16;
}
.gm.ssc .ssc-job[aria-pressed="true"] {
  border-color: var(--sim-accent);
  background: color-mix(in oklab, var(--sim-accent) 16%, var(--sim-bg-surface));
  box-shadow: inset 0 0 0 1px var(--sim-accent);
}
.gm.ssc .ssc-job--ok {
  border-color: var(--sim-good);
  background: color-mix(in oklab, var(--sim-good) 14%, var(--sim-bg-surface));
}
.gm.ssc .ssc-job--bad {
  border-color: var(--sim-error);
  background: color-mix(in oklab, var(--sim-error) 12%, var(--sim-bg-surface));
}
.ssc-slide {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 3px;
}
.ssc-slide svg {
  display: block;
  width: 92px;
  height: 34px;
}
.ssc-badge {
  padding: 1px 6px;
  border-radius: var(--sim-radius-pill);
  border: 1.5px solid var(--sim-stroke);
  background: var(--sim-bg-cell);
  color: var(--sim-label);
  font-size: 14px;
  font-weight: 800;
  white-space: nowrap;
}
.ssc-body {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}
.ssc-top {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 6px;
}
.ssc-jname {
  font-size: 14px;
  font-weight: 800;
  color: var(--sim-label);
  white-space: nowrap;
}
.ssc-req {
  font-size: 14px;
  font-weight: 600;
  color: var(--sim-label-muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.ssc-strip {
  display: flex;
  flex-wrap: wrap;
  gap: 3px;
  min-height: 22px;
  align-items: center;
}
.ssc-chip-tag {
  padding: 1px 6px;
  border-radius: var(--sim-radius-pill);
  border: 1px solid var(--sim-stroke);
  background: var(--sim-bg-cell);
  color: var(--sim-label);
  font-size: 14px;
  font-weight: 700;
  line-height: 1.15;
}
.ssc-empty {
  font-size: 14px;
  color: var(--sim-label-muted);
}
.ssc-obs {
  padding: 1px 6px;
  border-radius: var(--sim-radius-pill);
  border: 1px solid var(--sim-good);
  background: color-mix(in oklab, var(--sim-good) 18%, var(--sim-bg-surface));
  color: var(--sim-label);
  font-size: 14px;
  font-weight: 800;
}
.ssc-verdict {
  font-size: 14px;
  font-weight: 700;
  color: var(--sim-label-muted);
  line-height: 1.15;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.ssc-verdict--ok,
.ssc-verdict--bad {
  color: var(--sim-label);
}

.ssc-right {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}
.ssc-panel {
  background: var(--sim-bg-surface);
  border: var(--sim-border);
  border-radius: var(--sim-radius-md);
  padding: 4px 6px;
  display: flex;
  flex-direction: column;
  gap: 3px;
}
.ssc-phead {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}
.ssc-ptitle {
  margin: 0;
  font-size: 14px;
  font-weight: 800;
  color: var(--sim-label);
}
.ssc-sweep {
  height: 5px;
  border-radius: var(--sim-radius-pill);
  background: var(--sim-bg-cell);
  border: 1px solid var(--sim-stroke);
  overflow: hidden;
}
.ssc-sweep__bar {
  height: 100%;
  width: 0%;
  background: var(--sim-accent);
  border-radius: var(--sim-radius-pill);
}
.ssc-tray {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 4px;
}
.gm.ssc .ssc-step-btn {
  min-height: 44px;
  padding: 3px 6px;
  font-size: 14px;
  font-weight: 800;
  text-align: center;
}
.ssc-acts {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 4px;
}
.gm.ssc .ssc-act-btn {
  min-height: 44px;
  padding: 3px 6px;
  font-size: 14px;
  font-weight: 800;
  text-align: center;
}
.gm.ssc .ssc-act-btn--obs {
  border-color: var(--sim-good);
  background: color-mix(in oklab, var(--sim-good) 20%, var(--sim-bg-surface));
  color: var(--sim-label);
}
.gm.ssc .ssc-act-btn:disabled {
  opacity: 0.45;
  cursor: default;
  box-shadow: none;
}
.ssc-go-row {
  display: flex;
  align-items: center;
  gap: 6px;
}
.gm.ssc .ssc-check {
  flex: 0 0 auto;
  min-height: 44px;
  padding: 4px 12px;
  background: var(--sim-accent);
  color: var(--sim-ink-on-accent, var(--sim-bg-deep));
  border-color: var(--sim-accent);
  font-size: 14px;
  font-weight: 800;
  white-space: nowrap;
}
.ssc-fb {
  flex: 1 1 0;
  min-width: 0;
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
.ssc-fb--ok {
  border-color: var(--sim-good);
  background: color-mix(in oklab, var(--sim-good) 14%, var(--sim-bg-surface));
  color: var(--sim-label);
}
.ssc-fb--bad {
  border-color: var(--sim-error);
  background: color-mix(in oklab, var(--sim-error) 12%, var(--sim-bg-surface));
  color: var(--sim-label);
}

/* Portrait (390 px): compact 3-row job stack so Step tray sits cleanly above fold */
.sim-dom-root--portrait .gm.ssc {
  padding: 4px;
  gap: 4px;
}
.sim-dom-root--portrait .ssc-grid {
  grid-template-columns: minmax(0, 1fr);
  gap: 5px;
}
.sim-dom-root--portrait .ssc-jobs {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.sim-dom-root--portrait .gm.ssc .ssc-job {
  grid-template-columns: 94px minmax(0, 1fr);
  min-height: 48px;
  gap: 6px;
  padding: 3px 6px;
  align-items: center;
}
.sim-dom-root--portrait .ssc-slide {
  gap: 2px;
}
.sim-dom-root--portrait .ssc-slide svg {
  width: 68px;
  height: 24px;
}
.sim-dom-root--portrait .ssc-badge {
  padding: 0 5px;
  line-height: 1.1;
}
.sim-dom-root--portrait .ssc-body {
  gap: 1px;
}
.sim-dom-root--portrait .ssc-req {
  display: none;
}
.sim-dom-root--portrait .ssc-verdict--idle {
  display: none;
}
.sim-dom-root--portrait .ssc-strip {
  min-height: 18px;
}
.sim-dom-root--portrait .ssc-verdict {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.sim-dom-root--portrait .ssc-tray {
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 3px;
}
.sim-dom-root--portrait .gm.ssc .ssc-step-btn {
  min-height: 48px;
  padding: 3px 4px;
}
.sim-dom-root--portrait .gm.ssc .ssc-act-btn {
  min-height: 48px;
}
.sim-dom-root--portrait .ssc-go-row {
  flex-direction: column;
  align-items: stretch;
  gap: 4px;
}
.sim-dom-root--portrait .gm.ssc .ssc-check {
  min-height: 48px;
  width: 100%;
}
`;

export class SlideSurvivesChallengeScene extends GameBoard {
  static WIDTH = 980;
  static HEIGHT = 256;
  static PORTRAIT_WIDTH = 340;
  static PORTRAIT_HEIGHT = 468;
  static CONTINUOUS = false;
  static ARIA_LABEL = 'Slide survival challenge: build all three slides in the right step order — 1-hour live water mount, 6-month archived permanent slide, and Job 3 observed alive first before building a fresh permanent slide.';
  static OBJECTIVE = {
    prompt: {
      en: 'Clear all three slide jobs in the right step order: pond protists still swimming at 1 h, a sealed slide clear at 6 mo, and a sample observed alive first before building a fresh permanent slide.',
    },
  };
  static SCORING = { mode: 'accuracy' };

  async setup() {
    this._animFrame = 0;
    this._sweepFrac = 0;
    this._resetState();
    await super.setup();

    mountGame(this, {
      check: false,
      mascot: false,
      css: SIM_FIND_CSS + CSS,
      html: '<div class="gm ssc"><div class="ssc-grid" data-ssc="grid"></div></div>',
    });

    this.root.addEventListener('click', (ev) => {
      const btn = ev.target?.closest?.('[data-act]');
      if (!btn || btn.disabled) return;
      this._onAction(btn.dataset.act, btn.dataset.val);
    });

    this._paint();
  }

  _resetState() {
    this._jobs = {
      j1: { steps: [], line: null },
      j2: { steps: [], line: null },
      j3: { steps: [], line: null, observed: false },
    };
    this._sel = 'j1'; // opens ready on Job 1 (no empty board)
    this._fb = { ok: null, text: 'Tap steps for Job 1, switch jobs, then run Time check.' };
    this._celebrated = false;
    this._sweepFrac = 0;
  }

  _onAction(act, val) {
    if (act === 'job') {
      if (!this._jobs[val]) return;
      this._sel = val;
      const meta = JOBS.find((j) => j.id === val);
      this._fb = { ok: null, text: `${meta.name} selected — ${meta.req}.` };
      this._paint();
      return;
    }

    if (act === 'step') {
      const job = this._jobs[this._sel];
      if (!job) return;
      if (job.steps.length >= MAX_STEPS) {
        this._fb = { ok: false, text: 'Slide tray full — press Reset job to rebuild.' };
        this._paint();
        return;
      }
      job.steps.push(val);
      job.line = null;
      if (this._sel === 'j3' && !job.observed && isWaterMount(job.steps)) {
        this._fb = { ok: null, text: 'Water mount ready on Job 3 — tap Observe alive now!' };
      } else {
        this._fb = { ok: null, text: `Added ${SHORT_LABEL[val]} to ${JOBS.find((j) => j.id === this._sel).name}.` };
      }
      this._paint();
      return;
    }

    if (act === 'observe') {
      const job = this._jobs.j3;
      if (!isWaterMount(job.steps) || job.observed) return;
      job.observed = true;
      // Automatically clear the slide tray for a fresh permanent slide (no double-coverslip bug!)
      job.steps = [];
      job.line = null;
      this._fb = { ok: true, text: 'Seen alive (1 h) — fresh slide ready for permanent build.' };
      this._paint();
      return;
    }

    if (act === 'reset') {
      const job = this._jobs[this._sel];
      if (!job) return;
      job.steps = [];
      job.line = null;
      if (this._sel === 'j3') job.observed = false;
      this._fb = { ok: null, text: `Cleared ${JOBS.find((j) => j.id === this._sel).name}.` };
      this._paint();
      return;
    }

    if (act === 'check') {
      this._runTimeCheck();
    }
  }

  _runTimeCheck() {
    this._cancelAnim();
    let anyJudged = false;
    for (const j of JOBS) {
      const res = judgeJob(j.id, this._jobs[j.id]);
      this._jobs[j.id].line = res;
      if (res) anyJudged = true;
    }

    if (!anyJudged) {
      this._fb = { ok: false, text: 'Stack steps on at least one slide before running Time check.' };
      this._paint();
      return;
    }

    const obj = this.checkObjective();
    if (obj?.ok) {
      this._fb = { ok: true, text: 'All three slides passed their time checks!' };
    } else if (obj && !obj.ok) {
      this._fb = { ok: false, text: obj.hint };
    } else {
      const firstFail = JOBS.find((j) => this._jobs[j.id].line && !this._jobs[j.id].line.ok);
      this._fb = firstFail
        ? { ok: false, text: `${firstFail.name}: ${this._jobs[firstFail.id].line.text}` }
        : { ok: null, text: 'Built slides checked — complete all 3 jobs to win.' };
    }

    this._sweepFrac = reducedMotion() ? 1 : 0;
    this._paint();
    this._animateTimeCheck();

    if (obj?.ok) {
      if (!this._celebrated) {
        this._celebrated = true;
        const anchor = this.root?.querySelector?.('[data-ssc="jobs"]');
        if (anchor) burst(this.root, 22, anchor);
      }
      finishGame(this);
    } else if (obj && !obj.ok) {
      this.requestCheck?.();
    }
  }

  _cancelAnim() {
    if (this._animFrame && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(this._animFrame);
      this._animFrame = 0;
    }
  }

  _animateTimeCheck() {
    this._cancelAnim();
    if (reducedMotion() || typeof requestAnimationFrame !== 'function') {
      this._sweepFrac = 1;
      this._applySweep(1);
      return;
    }
    let t0 = null;
    const stepFrame = (ts) => {
      if (!this.root) { this._animFrame = 0; return; }
      if (t0 === null) t0 = ts;
      const u = Math.min(1, (ts - t0) / CHECK_DUR_MS);
      const frac = easeOutCubic(u);
      this._sweepFrac = frac;
      this._applySweep(frac);
      if (u < 1) {
        this._animFrame = requestAnimationFrame(stepFrame);
      } else {
        this._animFrame = 0;
        this._sweepFrac = 1;
        this._applySweep(1);
      }
    };
    this._animFrame = requestAnimationFrame(stepFrame);
  }

  _applySweep(frac) {
    const bar = this.root?.querySelector?.('[data-ssc="sweep"]');
    if (bar) bar.style.width = `${(frac * 100).toFixed(1)}%`;
    for (const j of JOBS) {
      const slot = this.root?.querySelector?.(`[data-ssc-slide="${j.id}"]`);
      if (slot) slot.innerHTML = slidePreviewSvg(j.id, this._jobs[j.id], frac);
    }
  }

  checkObjective() {
    const lines = JOBS.map((j) => this._jobs[j.id].line);
    if (lines.some((l) => !l)) return null;
    if (lines.every((l) => l.ok)) return { ok: true };
    const failed = JOBS.find((j, i) => !lines[i].ok);
    return { ok: false, hint: `${failed.name}: ${this._jobs[failed.id].line.text}` };
  }

  resetChallenge() {
    super.resetChallenge();
    this._cancelAnim();
    this._resetState();
    this._paint();
  }

  testState() {
    const word = (id) => {
      const l = this._jobs[id].line;
      return l ? (l.ok ? 'pass' : 'fail') : null;
    };
    return {
      selected: this._sel,
      observed: this._jobs.j3.observed,
      j1Steps: this._jobs.j1.steps.slice(),
      j2Steps: this._jobs.j2.steps.slice(),
      j3Steps: this._jobs.j3.steps.slice(),
      j1: word('j1'),
      j2: word('j2'),
      j3: word('j3'),
      judgedAll: JOBS.every((j) => !!this._jobs[j.id].line),
      ok: this.checkObjective()?.ok ?? null,
      solved: this.solved,
    };
  }

  _jobCardHtml(meta) {
    const st = this._jobs[meta.id];
    const sel = this._sel === meta.id;
    const stateCls = st.line ? (st.line.ok ? ' ssc-job--ok' : ' ssc-job--bad') : '';

    const obsPill = meta.id === 'j3' && st.observed
      ? '<span class="ssc-obs">Seen alive (1 h)</span>'
      : '';
    const stepTags = st.steps.length
      ? st.steps.map((id, i) => `<span class="ssc-chip-tag">${i + 1}.${esc(SHORT_LABEL[id])}</span>`).join('')
      : `<span class="ssc-empty">${meta.id === 'j3' && st.observed ? 'Build fresh permanent slide' : 'Tap steps →'}</span>`;

    const verdict = st.line
      ? `<span class="ssc-verdict ${st.line.ok ? 'ssc-verdict--ok' : 'ssc-verdict--bad'}">${st.line.ok ? '✓ ' : '✗ '}${esc(st.line.text)}</span>`
      : `<span class="ssc-verdict${meta.id === 'j3' && !st.observed ? '' : ' ssc-verdict--idle'}">${meta.id === 'j3' && !st.observed ? 'Water mount → Observe alive first' : 'Ready for time check'}</span>`;

    return `<button type="button" class="tap btn ssc-job${stateCls}" data-act="job" data-val="${meta.id}" aria-pressed="${sel ? 'true' : 'false'}">
      <span class="ssc-slide">
        <span data-ssc-slide="${meta.id}">${slidePreviewSvg(meta.id, st, this._sweepFrac)}</span>
        <span class="ssc-badge">${esc(meta.badge)}</span>
      </span>
      <span class="ssc-body">
        <span class="ssc-top">
          <span class="ssc-jname">${esc(meta.name)}</span>
          <span class="ssc-req">${esc(meta.req)}</span>
        </span>
        <span class="ssc-strip">${obsPill}${stepTags}</span>
        ${verdict}
      </span>
    </button>`;
  }

  _paint() {
    const grid = this.root?.querySelector?.('[data-ssc="grid"]');
    if (!grid) return;
    const selMeta = JOBS.find((j) => j.id === this._sel) || JOBS[0];
    const j3 = this._jobs.j3;
    const canObserve = this._sel === 'j3' && isWaterMount(j3.steps) && !j3.observed;

    const trayHtml = STEPS.map((s) => (
      `<button type="button" class="tap btn ssc-step-btn" data-act="step" data-val="${s.id}">${esc(s.label)}</button>`
    )).join('');

    const fbCls = this._fb.ok === true ? ' ssc-fb--ok' : this._fb.ok === false ? ' ssc-fb--bad' : '';

    grid.innerHTML = `<div class="ssc-jobs" data-ssc="jobs">${JOBS.map((j) => this._jobCardHtml(j)).join('')}</div>
      <div class="ssc-right">
        <div class="ssc-panel">
          <div class="ssc-phead">
            <h4 class="ssc-ptitle">Step tray · ${esc(selMeta.name)}</h4>
            <span class="ssc-badge">${esc(selMeta.badge)}</span>
          </div>
          <div class="ssc-tray">${trayHtml}</div>
          <div class="ssc-acts">
            <button type="button" class="tap btn ssc-act-btn${canObserve ? ' ssc-act-btn--obs' : ''}" data-act="observe" data-val="j3"${canObserve ? '' : ' disabled'}>${j3.observed ? '✓ Observed' : 'Observe alive'}</button>
            <button type="button" class="tap btn ssc-act-btn" data-act="reset" data-val="${esc(this._sel)}">Reset job</button>
          </div>
          <div class="ssc-sweep" aria-hidden="true"><div class="ssc-sweep__bar" data-ssc="sweep" style="width:${(this._sweepFrac * 100).toFixed(1)}%"></div></div>
        </div>
        <div class="ssc-go-row">
          <p class="ssc-fb${fbCls}" aria-live="polite">${esc(this._fb.text)}</p>
          <button type="button" class="tap btn ssc-check" data-act="check" data-check="1">Time check</button>
        </div>
      </div>`;
  }

  destroy() {
    this._cancelAnim();
    super.destroy();
  }
}
