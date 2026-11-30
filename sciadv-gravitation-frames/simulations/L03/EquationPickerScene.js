// EquationPickerScene.js - Match 4 kinematic equations 1-to-1 with 4 word-problem tasks
// by comparing given and wanted letter sets (blk-l03-s05). Distinguishes total displacement s
// from 1-second interval distance s_n. Uses DOM scene kit + withClock for bounded sweep/shake.
// Focus data-narr IDs: eq-board, task-board, eq-4, eq-1, eq-3-not, eq-2.
import { DomSimulation } from 'simulations/base/DomSimulation.js';
import { withClock } from 'simulations/base/kit/SimClock.js';
import { esc } from 'simulations/base/SimUi.js';
import { SIM_PANEL_CSS, tickHtml } from 'simulations/base/kit/SimPanel.js';
import { SIM_LOOK_DOM_CSS, burst } from 'simulations/base/kit/SimLookDom.js';
import { narrOn } from 'simulations/base/kit/SimNarration.js';

const W = 680;
const H = 420;
const PORTRAIT_W = 340;
const PORTRAIT_H = 345;

const SWEEP_S = 1.6;
const PULSE_S = 0.5;
const SHAKE_S = 0.35;

const BEATS = [
  [{ idx: 0, dwellMs: null }], // Beat 0: 1.6 s sequential sweep of 4 eq letter badges; tasks previewed
  [{ idx: 1, dwellMs: null }], // Beat 1: Tasks 1-2 active (Task 1 selected)
  [{ idx: 2, dwellMs: null }], // Beat 2: Tasks 3-4 active (Task 3 selected, no t / total s pulsed)
];

const EQS = [
  {
    id: 1,
    narr: 'eq-1',
    eqHtml: 'v = u + at',
    lettersHtml: 'u, v, a, t',
    shortLettersHtml: 'u,v,a,t',
    letters: ['u', 'v', 'a', 't'],
    badge: null,
    aria: 'Equation 1: v equals u plus a t, uses u, v, a, t',
  },
  {
    id: 2,
    narr: 'eq-2',
    eqHtml: 's = ut + &frac12;at<sup>2</sup>',
    lettersHtml: 'u, a, t, s',
    shortLettersHtml: 'u,a,t,s',
    letters: ['u', 'a', 't', 's'],
    badge: 'total s',
    badgeTone: 'accent',
    aria: 'Equation 2: s equals u t plus half a t squared, uses u, a, t, s, total s',
  },
  {
    id: 3,
    narr: 'eq-3-not',
    eqHtml: 'v<sup>2</sup> = u<sup>2</sup> + 2as',
    lettersHtml: 'u, v, a, s',
    shortLettersHtml: 'u,v,a,s',
    letters: ['u', 'v', 'a', 's'],
    badge: 'no t',
    badgeTone: 'warn',
    aria: 'Equation 3: v squared equals u squared plus 2 a s, uses u, v, a, s, no t',
  },
  {
    id: 4,
    narr: 'eq-4',
    eqHtml: 's<sub>n</sub> = u + (a/2)(2n &minus; 1)',
    lettersHtml: 'u, a, n, s<sub>n</sub>',
    shortLettersHtml: 'u,a,n,s<sub>n</sub>',
    letters: ['u', 'a', 'n', 'sn'],
    badge: '1-s gap',
    badgeTone: 'good',
    aria: 'Equation 4: s sub n equals u plus a over 2 times 2 n minus 1, uses u, a, n, s sub n, 1-second gap',
  },
];

// D18 exact 1-to-1 tasks: 1->Eq4, 2->Eq1, 3->Eq3, 4->Eq2.
const TASKS = [
  {
    id: 1,
    title: 'Distance in the 6th second',
    shortTitle: '6th-s gap',
    specHtml: 'u, a, n &rarr; s<sub>n</sub>',
    shortSpecHtml: 'u,a,n &rarr; s<sub>n</sub>',
    letters: ['u', 'a', 'n', 'sn'],
    targetEq: 4,
  },
  {
    id: 2,
    title: 'Speed after 5 s',
    shortTitle: 'Speed 5 s',
    specHtml: 'u, a, t &rarr; v',
    shortSpecHtml: 'u,a,t &rarr; v',
    letters: ['u', 'a', 't', 'v'],
    targetEq: 1,
  },
  {
    id: 3,
    title: 'Stopping distance (no time)',
    shortTitle: 'Stop dist.',
    specHtml: 'u, v = 0, a &rarr; s',
    shortSpecHtml: 'u,v=0,a &rarr; s',
    letters: ['u', 'v', 'a', 's'],
    targetEq: 3,
  },
  {
    id: 4,
    title: 'Total distance in 5 s',
    shortTitle: 'Total 5 s',
    specHtml: 'u, a, t &rarr; s',
    shortSpecHtml: 'u,a,t &rarr; s',
    letters: ['u', 'a', 't', 's'],
    targetEq: 2,
  },
];

const REFUSAL_MAP = {
  '1-1': 'gives v, not 1-s gap',
  '1-2': 'gives total s, not 1-s gap',
  '1-3': 'needs v, gives total s',
  '2-2': 'gives total s, not v',
  '2-3': 'needs s, not t',
  '2-4': 'gives 1-s gap, not v',
  '3-1': 'gives t, not total s',
  '3-2': 'needs t \u2014 none given',
  '3-4': 'gives 1-s gap, not total s',
  '4-1': 'gives v, not total s',
  '4-3': 'needs v \u2014 none given',
  '4-4': 'gives 1-s gap, not total s',
};

const CSS = SIM_PANEL_CSS + SIM_LOOK_DOM_CSS + `
.ep-wrap {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 6px;
  background: var(--sim-bg-surface);
  border-radius: var(--sim-radius-md);
}
.ep-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.04fr) minmax(0, 0.96fr);
  gap: 8px;
  align-items: stretch;
}
.ep-col {
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding: 6px 8px;
  min-width: 0;
}
.ep-head {
  margin: 0;
  font-family: var(--sim-font-display, var(--sim-font));
  font-size: var(--sim-text-md);
  font-weight: 800;
  color: var(--sim-label);
  line-height: 1.18;
}
.ep-card {
  width: 100%;
  min-height: 48px;
  padding: 5px 9px;
  text-align: left;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 2px;
  align-items: flex-start;
  cursor: pointer;
  transition: border-color 180ms ease, background 180ms ease, opacity 200ms ease, box-shadow 180ms ease;
}
.ep-card::before {
  display: none !important;
  content: none !important;
}
.ep-eq-line {
  font-family: var(--sim-font-display, var(--sim-font));
  font-size: 17px;
  font-weight: 800;
  color: var(--sim-label);
  line-height: 1.18;
  white-space: nowrap;
}
.ep-eq-line sup,
.ep-eq-line sub,
.ep-meta sup,
.ep-meta sub {
  font-size: 14px;
  line-height: 0;
  vertical-align: baseline;
  position: relative;
}
.ep-eq-line sup,
.ep-meta sup { top: -0.28em; }
.ep-eq-line sub,
.ep-meta sub { bottom: -0.2em; }
.ep-meta {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 5px;
  font-size: var(--sim-text-sm);
  font-weight: 700;
  color: var(--sim-label-muted);
  line-height: 1.18;
}
.ep-pills {
  display: inline-block;
  padding: 1px 6px;
  border-radius: var(--sim-radius-pill);
  background: var(--sim-bg-cell);
  border: 1.5px solid var(--sim-stroke);
  color: var(--sim-label);
  font-size: var(--sim-text-sm);
  font-weight: 700;
  transition: background 180ms ease, border-color 180ms ease;
}
.ep-card.is-sweep {
  border-color: var(--sim-accent);
  box-shadow: 0 0 0 2px color-mix(in oklab, var(--sim-accent) 45%, transparent);
}
.ep-card.is-sweep .ep-pills {
  border-color: var(--sim-accent);
  background: color-mix(in oklab, var(--sim-accent) 18%, var(--sim-bg-surface));
}
.ep-badge {
  display: inline-block;
  padding: 1px 6px;
  border-radius: var(--sim-radius-pill);
  font-size: var(--sim-text-sm);
  font-weight: 800;
  line-height: 1.2;
  border: 1.5px solid var(--sim-accent);
  background: color-mix(in oklab, var(--sim-accent) 16%, var(--sim-bg-surface));
  color: var(--sim-label);
  transition: box-shadow 180ms ease, background 180ms ease;
}
.ep-badge--warn {
  border-color: var(--sim-warning);
  background: color-mix(in oklab, var(--sim-warning) 22%, var(--sim-bg-surface));
}
.ep-badge--good {
  border-color: var(--sim-good);
  background: color-mix(in oklab, var(--sim-good) 18%, var(--sim-bg-surface));
}
.ep-badge.is-lit {
  box-shadow: 0 0 0 2px var(--sim-accent);
  background: color-mix(in oklab, var(--sim-accent) 28%, var(--sim-bg-surface));
}
.ep-task-row {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 4px;
}
.ep-task-t {
  font-size: var(--sim-text-sm);
  font-weight: 800;
  color: var(--sim-label);
  line-height: 1.18;
}
.ep-task-short { display: none; }
.ep-card.is-preview {
  opacity: 0.72;
}
.ep-card.is-muted {
  opacity: 0.62;
}
.ep-card.is-done {
  opacity: 1;
  border-color: var(--sim-good);
  background: color-mix(in oklab, var(--sim-good) 14%, var(--sim-bg-surface));
}
.ep-card.is-wrong {
  border-color: var(--sim-error);
  background: color-mix(in oklab, var(--sim-error) 14%, var(--sim-bg-surface));
}
.ep-pair-tag {
  font-size: var(--sim-text-sm);
  font-weight: 800;
  color: var(--sim-good);
  white-space: nowrap;
}
.ep-status {
  margin: 0;
  padding: 4px 10px;
  min-height: 28px;
  border-radius: var(--sim-radius-sm);
  background: var(--sim-bg-cell);
  border: 1.5px solid var(--sim-stroke);
  font-size: var(--sim-text-sm);
  font-weight: 700;
  color: var(--sim-label);
  line-height: 1.2;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.ep-status--warn {
  border-color: var(--sim-error);
  background: color-mix(in oklab, var(--sim-error) 12%, var(--sim-bg-surface));
}
.ep-status--good {
  border-color: var(--sim-good);
  background: color-mix(in oklab, var(--sim-good) 14%, var(--sim-bg-surface));
}
.ep-count {
  font-weight: 800;
  color: var(--sim-label-muted);
  white-space: nowrap;
}

/* Portrait (340 px wide): compact 2-column board <= 335 px tall, >= 16.5 px text, >= 44 px targets */
.sim-dom-root--portrait .ep-wrap {
  padding: 2px;
  gap: 3px;
}
.sim-dom-root--portrait .ep-grid {
  grid-template-columns: minmax(0, 1.12fr) minmax(0, 0.88fr);
  gap: 3px;
}
.sim-dom-root--portrait .ep-col {
  padding: 3px 4px;
  gap: 2px;
}
.sim-dom-root--portrait .ep-head {
  font-size: 17.5px;
  line-height: 1.12;
  white-space: nowrap;
}
.sim-dom-root--portrait .ep-card {
  min-height: 44px;
  padding: 2px 4px;
  gap: 1px;
}
.sim-dom-root--portrait .ep-eq-line {
  font-size: 16.5px;
  white-space: nowrap;
  letter-spacing: -0.04em;
  line-height: 1.12;
}
.sim-dom-root--portrait .ep-eq-line sup,
.sim-dom-root--portrait .ep-eq-line sub,
.sim-dom-root--portrait .ep-meta sup,
.sim-dom-root--portrait .ep-meta sub {
  font-size: 17px;
}
.sim-dom-root--portrait .ep-meta,
.sim-dom-root--portrait .ep-pills,
.sim-dom-root--portrait .ep-badge,
.sim-dom-root--portrait .ep-task-t,
.sim-dom-root--portrait .ep-tick,
.sim-dom-root--portrait .ep-pair-tag,
.sim-dom-root--portrait .ep-status,
.sim-dom-root--portrait .ep-count {
  font-size: 16.5px;
  line-height: 1.14;
}
.sim-dom-root--portrait .ep-meta {
  gap: 2px;
  flex-wrap: nowrap;
}
.sim-dom-root--portrait .ep-task-t {
  white-space: nowrap;
  letter-spacing: -0.035em;
}
.sim-dom-root--portrait .ep-task-full { display: none; }
.sim-dom-root--portrait .ep-task-short { display: inline; }
.sim-dom-root--portrait .ep-pills {
  padding: 0 3px;
  letter-spacing: -0.03em;
  white-space: nowrap;
}
.sim-dom-root--portrait .ep-badge {
  padding: 0 3px;
  letter-spacing: -0.025em;
  white-space: nowrap;
}
.sim-dom-root--portrait .ep-status {
  padding: 2px 6px;
  min-height: 24px;
  gap: 5px;
  letter-spacing: -0.02em;
}
`;

export class EquationPickerScene extends withClock(DomSimulation) {
  static WIDTH = W;
  static HEIGHT = H;
  static PORTRAIT_WIDTH = PORTRAIT_W;
  static PORTRAIT_HEIGHT = PORTRAIT_H;
  static FIT = true;
  static CONTINUOUS = false;
  static SETTING = 'none';
  static BEAT_STEP_MAP = BEATS;
  static BEAT_MAPS = { 3: BEATS };
  static CONTROLS = [];
  static ARIA_LABEL =
    'Four kinematic equations on the left and four word-problem tasks on the right. Tap a task card, then tap the equation whose given and wanted letters match.';

  async setup() {
    await super.setup();
    this._openTask = null;
    this._locked = {};
    this._lastMsg = '';
    this._msgTone = 'neutral';
    this._animKind = null;    // 'sweep' | 'pulse1' | 'pulse2' | 'shake' | null
    this._shakeIdx = -1;
    this._bursted = false;
    this._eqEls = [];
    this._taskEls = [];
    this._badgeEls = {};
    this._statusEl = null;
    this._msgEl = null;
    this._countEl = null;

    this.render({ css: CSS });
    this._build();
    this.root.addEventListener('click', (e) => {
      const btn = e.target?.closest?.('[data-task], [data-eq]');
      if (btn) this._onTap(btn);
    });
    this.onStep(this.stepIndex ?? 0);
  }

  _build() {
    const wrap = document.createElement('div');
    wrap.className = 'ep-wrap';

    const grid = document.createElement('div');
    grid.className = 'ep-grid';
    grid.append(this._buildEqCol(), this._buildTaskCol());

    const status = document.createElement('div');
    status.className = 'ep-status';
    status.setAttribute('role', 'status');
    const msg = document.createElement('span');
    msg.className = 'ep-msg';
    const count = document.createElement('span');
    count.className = 'ep-count';
    count.innerHTML = '<span class="ep-task-full">0 / 4 matched</span><span class="ep-task-short">0/4</span>';
    status.append(msg, count);

    wrap.append(grid, status);
    this.root.appendChild(wrap);
    this._statusEl = status;
    this._msgEl = msg;
    this._countEl = count;
  }

  _buildEqCol() {
    const col = document.createElement('section');
    col.className = 'sim-card ep-col';
    col.setAttribute('data-narr', 'eq-board');

    const h = document.createElement('h2');
    h.className = 'ep-head';
    h.textContent = 'The 4 Equations';
    col.appendChild(h);

    for (const q of EQS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ep-card spn-act';
      btn.setAttribute('data-eq', String(q.id));
      btn.setAttribute('data-narr', q.narr);
      btn.setAttribute('aria-label', q.aria);

      const eqLine = document.createElement('span');
      eqLine.className = 'ep-eq-line';
      eqLine.innerHTML = q.eqHtml;

      const meta = document.createElement('span');
      meta.className = 'ep-meta';

      const pills = document.createElement('span');
      pills.className = 'ep-pills';
      pills.innerHTML =
        `<span class="ep-task-full">${q.lettersHtml}</span>` +
        `<span class="ep-task-short">${q.shortLettersHtml}</span>`;
      meta.appendChild(pills);

      if (q.badge) {
        const badge = document.createElement('span');
        badge.className = 'ep-badge' + (q.badgeTone ? ` ep-badge--${q.badgeTone}` : '');
        badge.textContent = q.badge;
        meta.appendChild(badge);
        this._badgeEls[q.id] = badge;
      }

      btn.append(eqLine, meta);
      col.appendChild(btn);
      this._eqEls.push(btn);
    }
    return col;
  }

  _buildTaskCol() {
    const col = document.createElement('section');
    col.className = 'sim-card ep-col';
    col.setAttribute('data-narr', 'task-board');

    const h = document.createElement('h2');
    h.className = 'ep-head';
    h.innerHTML = '<span class="ep-task-full">4 Word-Problem Tasks</span><span class="ep-task-short">4 Tasks</span>';
    col.appendChild(h);

    for (const t of TASKS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ep-card spn-act';
      btn.setAttribute('data-task', String(t.id));
      btn.setAttribute('aria-pressed', 'false');

      const topRow = document.createElement('span');
      topRow.className = 'ep-task-row';

      const title = document.createElement('span');
      title.className = 'ep-task-t';
      title.innerHTML =
        `<span class="ep-task-full">${t.id}. ${esc(t.title)}</span>` +
        `<span class="ep-task-short">${t.id}. ${esc(t.shortTitle)}</span>`;

      const tick = document.createElement('span');
      tick.className = 'ep-tick';
      tick.innerHTML = tickHtml(null);

      topRow.append(title, tick);

      const meta = document.createElement('span');
      meta.className = 'ep-meta';
      const spec = document.createElement('span');
      spec.className = 'ep-pills';
      spec.innerHTML =
        `<span class="ep-task-full">${t.specHtml}</span>` +
        `<span class="ep-task-short">${t.shortSpecHtml}</span>`;
      const pairTag = document.createElement('span');
      pairTag.className = 'ep-pair-tag';
      pairTag.hidden = true;
      meta.append(spec, pairTag);

      btn.append(topRow, meta);
      col.appendChild(btn);
      this._taskEls.push(btn);
    }
    return col;
  }

  narrationFocus(f) {
    narrOn(this, f);
  }

  onStep(stepIdx) {
    this._clearAnim();
    const s = Math.max(0, Math.min(2, Number.isFinite(stepIdx) ? stepIdx : 0));

    if (s === 0) {
      // Beat 0: sequential sweep of the 4 equation letter badges; tasks previewed, none selected
      this._setOpen(null);
      this._applyTaskVisibility('preview');
      this._setBadgesLit(false);
      this._setStatus('Match letters to one equation', 'neutral');
      this._animKind = 'sweep';
      this.play(SWEEP_S);
    } else if (s === 1) {
      // Beat 1: Tasks 1-2 active, Task 1 selected (or first unlocked of 1-2)
      this._applyTaskVisibility('first');
      this._setBadgesLit(false);
      const pick = [1, 2].find((id) => !this._locked[id]) ?? null;
      this._setOpen(pick);
      this._setStatus(
        pick ? `Task ${pick} selected \u2014 tap its matching equation` : 'Tasks 1 and 2 matched',
        pick ? 'neutral' : 'good',
      );
      this._animKind = 'pulse1';
      this.play(PULSE_S);
    } else {
      // Beat 2: Tasks 3-4 active (all 4 unlocked/bright), Task 3 selected, no t & total s badges lit
      this._applyTaskVisibility('all');
      this._setBadgesLit(true);
      const pick = [3, 4].find((id) => !this._locked[id]) ?? [1, 2].find((id) => !this._locked[id]) ?? null;
      this._setOpen(pick);
      this._setStatus(
        pick ? `Task ${pick}: check no t & total s` : 'All 4 equations matched',
        pick ? 'neutral' : 'good',
      );
      this._animKind = 'pulse2';
      this.play(PULSE_S);
    }
    this.refit();
  }

  _applyTaskVisibility(mode) {
    for (let i = 0; i < this._taskEls.length; i++) {
      const el = this._taskEls[i];
      const id = i + 1;
      const done = Boolean(this._locked[id]);
      el.classList.toggle('is-preview', !done && mode === 'preview');
      el.classList.toggle('is-muted', !done && mode === 'first' && id > 2);
    }
  }

  _setBadgesLit(lit) {
    this._badgeEls[2]?.classList.toggle('is-lit', lit);
    this._badgeEls[3]?.classList.toggle('is-lit', lit);
  }

  _setOpen(taskId) {
    this._openTask = taskId;
    for (let i = 0; i < this._taskEls.length; i++) {
      const el = this._taskEls[i];
      const id = i + 1;
      el.setAttribute('aria-pressed', id === taskId ? 'true' : 'false');
    }
  }

  _onTap(btn) {
    const tAttr = btn.getAttribute('data-task');
    const eAttr = btn.getAttribute('data-eq');

    if (tAttr) {
      const id = Number(tAttr);
      if (this._locked[id]) return;
      this._clearAnim();
      btn.classList.remove('is-preview', 'is-muted');
      this._setOpen(id);
      this._setStatus(`Task ${id} selected \u2014 tap its matching equation`, 'neutral');
      this.refit();
      return;
    }

    if (!eAttr) return;
    const eqId = Number(eAttr);
    if (this._openTask == null || this._locked[this._openTask]) {
      this._setStatus('Tap a task card on the right first', 'neutral');
      return;
    }

    const task = TASKS[this._openTask - 1];
    if (task.targetEq === eqId) {
      this._lockPair(task.id, eqId);
    } else {
      const reason = REFUSAL_MAP[`${task.id}-${eqId}`] ?? 'letters do not match';
      this._clearAnim();
      this._shakeIdx = eqId - 1;
      this._eqEls[this._shakeIdx]?.classList.add('is-wrong');
      this._setStatus(reason, 'warn');
      this._animKind = 'shake';
      this.play(SHAKE_S);
    }
    this.refit();
  }

  _lockPair(taskId, eqId) {
    this._clearAnim();
    this._locked[taskId] = eqId;
    const el = this._taskEls[taskId - 1];
    if (el) {
      el.classList.remove('is-preview', 'is-muted');
      el.classList.add('is-done');
      el.setAttribute('aria-pressed', 'false');
      const tick = el.querySelector('.ep-tick');
      if (tick) tick.innerHTML = tickHtml(true);
      const tag = el.querySelector('.ep-pair-tag');
      if (tag) {
        tag.textContent = `Eq ${eqId}`;
        tag.hidden = false;
      }
    }

    const eqEl = this._eqEls[eqId - 1];
    if (eqEl) eqEl.classList.add('is-done');

    const total = Object.keys(this._locked).length;
    if (this._countEl) {
      this._countEl.innerHTML =
        `<span class="ep-task-full">${total} / 4 matched</span>` +
        `<span class="ep-task-short">${total}/4</span>`;
    }

    if (total === 4) {
      this._setOpen(null);
      this._setStatus('All 4 tasks matched by their letters', 'good');
      if (!this._bursted) {
        this._bursted = true;
        burst(this.root);
      }
      return;
    }

    const pref = this.stepIndex === 1 ? [1, 2, 3, 4] : this.stepIndex === 2 ? [3, 4, 1, 2] : [1, 2, 3, 4];
    const next = pref.find((id) => !this._locked[id]) ?? null;
    this._setOpen(next);
    this._setStatus(`Matched Task ${taskId} with Eq ${eqId}`, 'good');
  }

  animate(_st, t) {
    if (!this._animKind) return;

    if (this._animKind === 'sweep') {
      const u = Math.min(1, Math.max(0, t / SWEEP_S));
      const activeIdx = u >= 1 ? -1 : Math.min(3, Math.floor(u * 4));
      for (let i = 0; i < this._eqEls.length; i++) {
        const el = this._eqEls[i];
        const on = i === activeIdx;
        el.classList.toggle('is-sweep', on);
        el.style.translate = on ? '3px 0' : '';
      }
      if (u >= 1) this._animKind = null;
      return;
    }

    if (this._animKind === 'pulse1' || this._animKind === 'pulse2') {
      const u = Math.min(1, Math.max(0, t / PULSE_S));
      const bump = Math.sin(u * Math.PI) * 3;
      const targets = this._animKind === 'pulse1' ? [0, 1] : [2, 3];
      for (const idx of targets) {
        const el = this._taskEls[idx];
        if (el) el.style.translate = u < 1 ? `${bump.toFixed(2)}px 0` : '';
      }
      if (this._animKind === 'pulse2') {
        const bScale = u < 1 ? 1 + 0.08 * Math.sin(u * Math.PI) : 1;
        for (const id of [2, 3]) {
          const b = this._badgeEls[id];
          if (b) b.style.scale = u < 1 ? bScale.toFixed(3) : '';
        }
      }
      if (u >= 1) this._animKind = null;
      return;
    }

    if (this._animKind === 'shake') {
      const u = Math.min(1, Math.max(0, t / SHAKE_S));
      const el = this._eqEls[this._shakeIdx];
      if (el) {
        const dx = u < 1 ? Math.sin(u * Math.PI * 4) * 5 * (1 - u) : 0;
        el.style.translate = u < 1 ? `${dx.toFixed(2)}px 0` : '';
        if (u >= 1) el.classList.remove('is-wrong');
      }
      if (u >= 1) {
        this._animKind = null;
        this._shakeIdx = -1;
      }
    }
  }

  _clearAnim() {
    if (this._animKind) {
      this.skip();
      this._animKind = null;
    }
    for (const el of this._eqEls) {
      el.classList.remove('is-sweep', 'is-wrong');
      el.style.translate = '';
    }
    for (const el of this._taskEls) {
      el.style.translate = '';
    }
    for (const id of [2, 3]) {
      const b = this._badgeEls[id];
      if (b) b.style.scale = '';
    }
    this._shakeIdx = -1;
  }

  _setStatus(text, tone = 'neutral') {
    this._lastMsg = text;
    this._msgTone = tone;
    if (this._msgEl) this._msgEl.textContent = text;
    if (this._statusEl) {
      this._statusEl.classList.toggle('ep-status--warn', tone === 'warn');
      this._statusEl.classList.toggle('ep-status--good', tone === 'good');
    }
  }

  testState() {
    return {
      stepIndex: this.stepIndex ?? 0,
      open: this._openTask,
      locked: { ...this._locked },
      lockedCount: Object.keys(this._locked).length,
      lastTag: this._lastMsg,
    };
  }

  destroy() {
    this._clearAnim();
    this._eqEls = [];
    this._taskEls = [];
    this._badgeEls = {};
    this._statusEl = null;
    this._msgEl = null;
    this._countEl = null;
    super.destroy();
  }
}
