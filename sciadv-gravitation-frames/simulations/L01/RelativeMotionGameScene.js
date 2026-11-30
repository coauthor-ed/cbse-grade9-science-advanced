// RelativeMotionGameScene.js - Frame Detective (blk-l01-s07, mini-game@1).
// Compact DOM scene-kit challenge board with an animated Quill bus/walker/ball canvas
// strip (pure rAF timestamp clock, zero performance.now()), explicit toward front/back
// directions, 3 verified unique rounds (R1 Bus 3 m/s, R2 Ball 3 m/s, R3 Road 0 m/s),
// near-miss computed feedback, and compact desktop (HEIGHT <= 450) + phone (<= 575) fit.
import { DomSimulation } from 'simulations/base/DomSimulation.js';
import { withChallenge } from 'simulations/base/ChallengeMode.js';
import { SIM_LOOK_DOM_CSS, applyToneInks, burst } from 'simulations/base/kit/SimLookDom.js';
import { loadColors, alpha, mix, lighten, luma, rr, clamp01 } from 'simulations/base/kit/SimLook.js';
import { drawBall } from 'simulations/base/kit/SimApparatus.js';
import { drawCityBus } from '../shared/FramesVehicles.js';
import { drawAnu, walkerStep } from '../shared/FramesActors.js';
import { drawArrow } from '../shared/FramesArrows.js';

const ANIM_S = 2.4;
const STRIP_W = 540;
const STRIP_H = 162;
const ROAD_Y = 140;
const BUS_LEN = 248;
const BUS_X = 270;

const ROUNDS = [
  {
    id: 'r1',
    tab: 'Round 1',
    bus: 3,
    obj: 'walker',
    objName: 'Walker',
    objRoad: 4,
    aisleV: 1,
    given: "Meena past road: 4 m/s front | Walks 1 m/s front in aisle",
    reports: [
      { obj: 'walker', claim: 1, label: 'Walker: 1 m/s toward front' },
      { obj: 'road', claim: -3, label: 'Road: 3 m/s toward back' },
    ],
    watchers: [
      { id: 'road', label: 'Road', speed: 0 },
      { id: 'bus', label: 'Bus', speed: 3 },
      { id: 'walker', label: 'Walker', speed: 4 },
    ],
    startWatcher: 'road',
    startDial: 0,
    keyWatcher: 'bus',
    keySpeed: 3,
  },
  {
    id: 'r2',
    tab: 'Round 2',
    bus: 4,
    obj: 'ball',
    objName: 'Ball',
    objRoad: 3,
    aisleV: -1,
    given: 'Bus past road: 4 m/s front | Ball rolls 1 m/s back in aisle',
    reports: [
      { obj: 'bus', claim: 1, label: 'Bus: 1 m/s toward front' },
      { obj: 'road', claim: -3, label: 'Road: 3 m/s toward back' },
    ],
    watchers: [
      { id: 'road', label: 'Road', speed: 0 },
      { id: 'bus', label: 'Bus', speed: 4 },
      { id: 'ball', label: 'Ball', speed: 3 },
    ],
    startWatcher: 'road',
    startDial: 0,
    keyWatcher: 'ball',
    keySpeed: 3,
  },
  {
    id: 'r3',
    tab: 'Round 3',
    bus: 5,
    obj: 'walker',
    objName: 'Walker',
    objRoad: 4,
    aisleV: -1,
    given: "Meena past road: 4 m/s front | Walks 1 m/s back in aisle",
    reports: [
      { obj: 'walker', claim: 4, label: 'Walker: 4 m/s toward front' },
      { obj: 'bus', claim: 5, label: 'Bus: 5 m/s toward front' },
    ],
    watchers: [
      { id: 'road', label: 'Road', speed: 0 },
      { id: 'bus', label: 'Bus', speed: 5 },
      { id: 'walker', label: 'Walker', speed: 4 },
    ],
    startWatcher: 'bus',
    startDial: 2,
    keyWatcher: 'road',
    keySpeed: 0,
  },
];

const OBJ_NAME = { road: 'Road', bus: 'Bus', walker: 'Walker', ball: 'Ball' };

function roadSpeedOf(r, obj) {
  if (obj === 'road') return 0;
  if (obj === 'bus') return r.bus;
  return r.objRoad;
}

function fmtSpeedDir(v) {
  if (v === 0) return '0 m/s';
  const dir = v > 0 ? 'toward front' : 'toward back';
  return `${Math.abs(v)} m/s ${dir}`;
}

function watcherObj(r, id) {
  return r.watchers.find((w) => w.id === id) ?? r.watchers[0];
}

const CSS = SIM_LOOK_DOM_CSS + `
.gm.rf-wrap {
  display: flex;
  flex-direction: column;
  gap: 7px;
  padding: 8px 10px;
  background: var(--sim-bg-surface);
  border-radius: var(--sim-radius-md);
  font-family: var(--sim-font);
  color: var(--sim-label);
  box-sizing: border-box;
}
.gm.rf-wrap * { box-sizing: border-box; }

/* GameFrame button tokens: every button carries BOTH .gm .tap and .gm .btn */
.gm .tap {
  min-height: 44px;
  cursor: pointer;
  user-select: none;
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
  font-family: var(--sim-font);
  color: var(--sim-label);
  box-shadow: 0 var(--sim-lift) 0 color-mix(in oklab, var(--sim-stroke) 72%, var(--sim-bg-deep));
  transition: border-color 140ms ease, background 140ms ease, transform 80ms ease;
}
.gm .tap:active { transform: translateY(calc(1.5px * var(--look-lip, 1))); }
.gm .tap:focus-visible { outline: 3px solid var(--sim-accent); outline-offset: 2px; }
.gm .btn {
  background: var(--sim-surface-raised, var(--sim-bg-surface));
  border: var(--sim-border);
  border-radius: var(--sim-radius-md);
  font-size: var(--sim-text-md);
  font-weight: 800;
  padding: 4px 10px;
}
.gm .tap:disabled {
  opacity: 0.48;
  cursor: default;
  box-shadow: none;
}

.rf-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.24fr) minmax(0, 0.96fr);
  gap: 10px;
  align-items: start;
}
.rf-col {
  display: flex;
  flex-direction: column;
  gap: 7px;
  min-width: 0;
}

.rf-rounds {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 6px;
}
.rf-rtab {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  white-space: nowrap;
  padding: 4px 6px;
  font-size: var(--sim-text-md);
}
.rf-rtab[aria-selected="true"] {
  border-color: var(--sim-accent);
  background: color-mix(in oklab, var(--sim-accent) 22%, var(--sim-bg-surface));
}
.rf-dot {
  width: 8px;
  height: 8px;
  border-radius: var(--sim-radius-pill);
  background: var(--sim-stroke);
  flex: 0 0 auto;
}
.rf-rtab[data-solved="1"] .rf-dot { background: var(--sim-good); }

.rf-given {
  margin: 0;
  padding: 6px 9px;
  border-radius: var(--sim-radius-sm);
  background: var(--sim-bg-cell);
  border: 2px solid color-mix(in oklab, var(--sim-stroke) 65%, var(--sim-bg-surface));
  font-size: var(--sim-text-md);
  font-weight: 700;
  line-height: 1.22;
  color: var(--sim-label);
}

.rf-strip-card {
  padding: 4px 5px;
  border-radius: var(--sim-radius-md);
  background: var(--sim-bg-cell);
  border: 2px solid color-mix(in oklab, var(--sim-stroke) 70%, var(--sim-bg-surface));
  display: flex;
  flex-direction: column;
  gap: 3px;
}
.rf-strip-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  padding: 0 2px;
}
.rf-dir {
  font-size: var(--sim-text-sm);
  font-weight: 800;
  color: var(--sim-label-muted);
  white-space: nowrap;
}
.rf-live-pills {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-width: 0;
}
.rf-lpill {
  padding: 1px 7px;
  border-radius: var(--sim-radius-pill);
  background: var(--sim-surface-raised, var(--sim-bg-surface));
  border: 1.5px solid var(--sim-stroke);
  font-size: var(--sim-text-sm);
  font-weight: 800;
  color: var(--sim-label);
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}
.rf-canvas {
  display: block;
  width: 100%;
  aspect-ratio: 540 / 162;
  height: auto;
  max-height: 118px;
  margin: 0 auto;
  border-radius: var(--sim-radius-sm);
}

.rf-reports {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 7px;
}
.rf-rep {
  padding: 6px 8px;
  display: flex;
  flex-direction: column;
  gap: 3px;
}
.rf-rep[data-mark="ok"] {
  border-color: var(--sim-good);
  background: color-mix(in oklab, var(--sim-good) 12%, var(--sim-bg-surface));
}
.rf-rep[data-mark="miss"] {
  border-color: var(--sim-warning);
  background: color-mix(in oklab, var(--sim-warning) 12%, var(--sim-bg-surface));
}
.rf-rep-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 4px;
}
.rf-rep-k {
  font-size: var(--sim-text-md);
  font-weight: 800;
  color: var(--sim-label-muted);
}
.rf-rep-mark {
  font-size: var(--sim-text-md);
  font-weight: 800;
  white-space: nowrap;
}
.rf-rep[data-mark="ok"] .rf-rep-mark { color: var(--sim-good); }
.rf-rep[data-mark="miss"] .rf-rep-mark { color: var(--sim-warning); }
.rf-rep-txt {
  margin: 0;
  font-size: var(--sim-text-md);
  font-weight: 800;
  line-height: 1.2;
  color: var(--sim-label);
}

.rf-panel {
  padding: 8px 10px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.rf-label {
  margin: 0;
  font-size: var(--sim-text-md);
  font-weight: 800;
  color: var(--sim-label-muted);
}
.rf-watchers {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 6px;
}
.rf-wbtn {
  width: 100%;
  white-space: nowrap;
  padding: 4px 6px;
  font-size: var(--sim-text-md);
}
.rf-wbtn[aria-pressed="true"] {
  border-color: var(--sim-accent);
  background: color-mix(in oklab, var(--sim-accent) 22%, var(--sim-bg-surface));
}

.rf-dial-row {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  gap: 8px;
  align-items: center;
}
.rf-dial-lbl {
  font-size: var(--sim-text-md);
  font-weight: 800;
  color: var(--sim-label-muted);
  white-space: nowrap;
}
.rf-dial-row input[type="range"] {
  width: 100%;
  min-width: 0;
  min-height: 30px;
}
.rf-speed-pill {
  min-width: 66px;
  text-align: center;
  padding: 3px 9px;
  border-radius: var(--sim-radius-pill);
  background: var(--sim-bg-cell);
  border: 2px solid var(--sim-stroke);
  font-family: var(--sim-font-numeral);
  font-size: var(--sim-text-md);
  font-weight: 800;
  color: var(--sim-label);
  font-variant-numeric: tabular-nums;
}

.rf-status {
  min-height: 68px;
  padding: 7px 9px;
  border-radius: var(--sim-radius-sm);
  background: var(--sim-bg-cell);
  border: 2px solid color-mix(in oklab, var(--sim-stroke) 65%, var(--sim-bg-surface));
  font-size: var(--sim-text-md);
  font-weight: 700;
  line-height: 1.24;
  color: var(--sim-label);
}
.rf-status[data-tone="ok"] {
  border-color: var(--sim-good);
  background: color-mix(in oklab, var(--sim-good) 12%, var(--sim-bg-surface));
}
.rf-status[data-tone="miss"] {
  border-color: var(--sim-warning);
  background: color-mix(in oklab, var(--sim-warning) 11%, var(--sim-bg-surface));
}

.rf-actions {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}
.gm .btn.rf-check {
  border-color: var(--sim-accent);
  background: var(--sim-accent);
  color: var(--sim-ink-on-accent, var(--sim-bg-deep));
  box-shadow: 0 var(--sim-lift) 0 color-mix(in oklab, var(--sim-accent) 55%, var(--sim-bg-deep));
}
.gm .btn.rf-next[data-ready="1"] {
  border-color: var(--sim-good);
  background: color-mix(in oklab, var(--sim-good) 22%, var(--sim-bg-surface));
}

/* Phone portrait stack (320 wide = 1:1 scale at 390, <= 456 px tall, all targets >= 44 px, text >= 14 px) */
.sim-dom-root--portrait .gm.rf-wrap {
  padding: 3px 4px;
  gap: 3px;
}
.sim-dom-root--portrait .rf-grid {
  grid-template-columns: minmax(0, 1fr);
  gap: 3px;
}
.sim-dom-root--portrait .rf-col {
  gap: 3px;
}
.sim-dom-root--portrait .rf-rounds {
  gap: 4px;
}
.sim-dom-root--portrait .rf-rtab {
  min-height: 44px;
  padding: 4px 4px;
  gap: 4px;
}
.sim-dom-root--portrait .rf-rtab,
.sim-dom-root--portrait .rf-wbtn,
.sim-dom-root--portrait .rf-given,
.sim-dom-root--portrait .rf-rep-k,
.sim-dom-root--portrait .rf-rep-mark,
.sim-dom-root--portrait .rf-rep-txt,
.sim-dom-root--portrait .rf-label,
.sim-dom-root--portrait .rf-dial-lbl,
.sim-dom-root--portrait .rf-status {
  font-size: var(--sim-text-sm);
}
.sim-dom-root--portrait .rf-live-pills {
  display: none;
}
.sim-dom-root--portrait .rf-strip-card {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: 4px;
  padding: 2px 4px;
}
.sim-dom-root--portrait .rf-strip-head {
  display: contents;
}
.sim-dom-root--portrait .rf-dir--back { order: 1; }
.sim-dom-root--portrait .rf-canvas {
  order: 2;
  width: 184px;
  height: 55px;
  max-height: 55px;
  aspect-ratio: 540 / 162;
}
.sim-dom-root--portrait .rf-dir--front { order: 3; }
.sim-dom-root--portrait .rf-given {
  padding: 2px 5px;
  line-height: 1.14;
}
.sim-dom-root--portrait .rf-reports {
  gap: 4px;
}
.sim-dom-root--portrait .rf-rep {
  padding: 2px 5px;
  gap: 1px;
}
.sim-dom-root--portrait .rf-rep-top {
  line-height: 1.05;
}
.sim-dom-root--portrait .rf-rep-txt {
  line-height: 1.12;
}
.sim-dom-root--portrait .rf-panel {
  padding: 3px 5px;
  gap: 3px;
}
.sim-dom-root--portrait .rf-label {
  display: none;
}
.sim-dom-root--portrait .rf-watchers {
  gap: 4px;
}
.sim-dom-root--portrait .rf-dial-row {
  gap: 5px;
}
.sim-dom-root--portrait .rf-speed-pill {
  min-width: 54px;
  padding: 2px 6px;
  font-size: var(--sim-text-sm);
}
.sim-dom-root--portrait .rf-dial-row input[type="range"] {
  min-height: 44px;
}
.sim-dom-root--portrait .rf-status {
  min-height: 24px;
  padding: 2px 5px;
  line-height: 1.14;
}
`;

export class RelativeMotionGameScene extends withChallenge(DomSimulation) {
  static WIDTH = 700;
  static HEIGHT = 414;
  static PORTRAIT_WIDTH = 320;
  static PORTRAIT_HEIGHT = 452;
  static SETTING = 'none';
  static SELF_CHECKING = true;
  static CONTROLS = [];
  static ARIA_LABEL =
    'Frame Detective, three rounds. Watch the animated bus with Meena walking or a ball rolling, pick the speaking watcher, set that watcher\'s road speed from 0 to 6 m/s, and press Check so both reports match at once.';
  static OBJECTIVE = {
    prompt: {
      en: 'Choose the speaking watcher and set their road speed so both reports match at once, and clear all three rounds.',
    },
  };
  static SCORING = { mode: 'accuracy' };

  async setup() {
    this._roundIdx = 0;
    this._watcher = 'road';
    this._dial = 0;
    this._marks = ['', ''];
    this._solved = [false, false, false];
    this._won = false;
    this._celebrated = false;
    this._statusMsg = '';
    this._statusTone = '';
    this._animElapsed = ANIM_S;
    this._animStartTs = null;
    this._animHandle = 0;

    await super.setup();
    this.render({
      css: CSS,
      html: `<div class="gm rf-wrap">
        <div class="rf-grid">
          <div class="rf-col rf-left">
            <div class="rf-rounds" role="tablist" aria-label="Choose round">
              ${ROUNDS.map((r, i) =>
                `<button class="tap btn rf-rtab" type="button" role="tab" data-round="${i}" data-solved="0" aria-selected="${i === 0 ? 'true' : 'false'}"><span class="rf-dot" aria-hidden="true"></span><span>${r.tab}</span></button>`
              ).join('')}
            </div>
            <p class="rf-given" data-given></p>
            <div class="rf-strip-card">
              <div class="rf-strip-head">
                <span class="rf-dir rf-dir--back">\u2190 Back</span>
                <span class="rf-live-pills"><span class="rf-lpill" data-lpill="0"></span><span class="rf-lpill" data-lpill="1"></span></span>
                <span class="rf-dir rf-dir--front">Front \u2192</span>
              </div>
              <canvas class="rf-canvas" width="${STRIP_W * 2}" height="${STRIP_H * 2}" aria-hidden="true"></canvas>
            </div>
            <div class="rf-reports">
              <article class="sim-card rf-rep" data-rep="0" data-mark="">
                <div class="rf-rep-top"><span class="rf-rep-k">Report 1</span><span class="rf-rep-mark" data-rmark="0"></span></div>
                <p class="rf-rep-txt" data-rtxt="0"></p>
              </article>
              <article class="sim-card rf-rep" data-rep="1" data-mark="">
                <div class="rf-rep-top"><span class="rf-rep-k">Report 2</span><span class="rf-rep-mark" data-rmark="1"></span></div>
                <p class="rf-rep-txt" data-rtxt="1"></p>
              </article>
            </div>
          </div>
          <div class="rf-col rf-right">
            <section class="sim-card rf-panel">
              <p class="rf-label">1. Who is speaking?</p>
              <div class="rf-watchers" data-watchers></div>
              <div class="rf-dial-row">
                <label class="rf-dial-lbl" for="rf-speed-range">2. Road speed</label>
                <input id="rf-speed-range" type="range" min="0" max="6" step="1" value="0" data-slider aria-label="Watcher speed past the road in metres per second">
                <span class="rf-speed-pill" data-speed>0 m/s</span>
              </div>
              <div class="rf-status" data-status data-tone="" aria-live="polite"></div>
              <div class="rf-actions">
                <button class="tap btn rf-check" type="button" data-check>Check</button>
                <button class="tap btn rf-next" type="button" data-next data-ready="0" disabled>Next round</button>
              </div>
            </section>
          </div>
        </div>
      </div>`,
    });
    applyToneInks(this.root);
    this._pal = loadColors(this.root);

    const q = (s) => this.root?.querySelector(s);
    const qa = (s) => [...(this.root?.querySelectorAll?.(s) ?? [])];
    this._board = q('.rf-wrap');
    this._roundBtns = qa('[data-round]');
    this._givenEl = q('[data-given]');
    this._stripCanvas = q('.rf-canvas');
    this._livePills = [q('[data-lpill="0"]'), q('[data-lpill="1"]')];
    this._repCards = [q('[data-rep="0"]'), q('[data-rep="1"]')];
    this._repMarks = [q('[data-rmark="0"]'), q('[data-rmark="1"]')];
    this._repTxts = [q('[data-rtxt="0"]'), q('[data-rtxt="1"]')];
    this._watcherBox = q('[data-watchers]');
    this._slider = q('[data-slider]');
    this._speedPill = q('[data-speed]');
    this._statusEl = q('[data-status]');
    this._checkBtn = q('[data-check]');
    this._nextBtn = q('[data-next]');

    for (const btn of this._roundBtns) {
      btn.addEventListener('click', () => this._loadRound(Number(btn.dataset.round)));
    }
    this._slider?.addEventListener('input', () => {
      this._dial = Math.max(0, Math.min(6, Math.round(Number(this._slider.value) || 0)));
      this._marks = ['', ''];
      this._statusTone = '';
      this._statusMsg = this._previewLine();
      this._paintUI();
      this._drawStrip();
    });
    this._checkBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      this._grade();
    });
    this._nextBtn?.addEventListener('click', () => {
      if (this._roundIdx < ROUNDS.length - 1) {
        this._loadRound(this._roundIdx + 1);
      } else {
        const nextOpen = this._solved.findIndex((s) => !s);
        if (nextOpen >= 0) this._loadRound(nextOpen);
      }
    });

    this._loadRound(0);
  }

  refreshTheme() {
    super.refreshTheme?.();
    if (!this.root) return;
    applyToneInks(this.root);
    this._pal = loadColors(this.root);
    this._drawStrip();
  }

  _curRound() {
    return ROUNDS[this._roundIdx];
  }

  _previewLine() {
    const r = this._curRound();
    const w = watcherObj(r, this._watcher);
    const r0 = roadSpeedOf(r, r.reports[0].obj) - this._dial;
    const r1 = roadSpeedOf(r, r.reports[1].obj) - this._dial;
    return `${w.label} (${this._dial} m/s): ${OBJ_NAME[r.reports[0].obj]} ${fmtSpeedDir(r0)}; ${OBJ_NAME[r.reports[1].obj]} ${fmtSpeedDir(r1)}.`;
  }

  _loadRound(idx) {
    if (idx < 0 || idx >= ROUNDS.length) return;
    this._roundIdx = idx;
    const r = this._curRound();
    if (this._solved[idx]) {
      this._watcher = r.keyWatcher;
      this._dial = r.keySpeed;
      this._marks = ['ok', 'ok'];
      this._statusTone = 'ok';
      this._statusMsg = `${r.tab} cleared: ${watcherObj(r, r.keyWatcher).label} at ${r.keySpeed} m/s matches both.`;
    } else {
      this._watcher = r.startWatcher;
      this._dial = r.startDial;
      this._marks = ['', ''];
      this._statusTone = '';
      this._statusMsg = this._previewLine();
    }
    this._rebuildWatcherBtns();
    this._paintUI();
    this._startStripAnim();
  }

  _rebuildWatcherBtns() {
    if (!this._watcherBox) return;
    const r = this._curRound();
    this._watcherBox.innerHTML = r.watchers.map((w) =>
      `<button class="tap btn rf-wbtn" type="button" data-watcher="${w.id}" aria-pressed="${this._watcher === w.id ? 'true' : 'false'}">${w.label}</button>`
    ).join('');
    for (const btn of this._watcherBox.querySelectorAll('[data-watcher]')) {
      btn.addEventListener('click', () => {
        this._watcher = btn.dataset.watcher;
        this._marks = ['', ''];
        this._statusTone = '';
        this._statusMsg = this._previewLine();
        this._paintUI();
        this._startStripAnim();
      });
    }
  }

  _paintUI() {
    const r = this._curRound();
    this._roundBtns?.forEach((b, i) => {
      b.setAttribute('aria-selected', String(i === this._roundIdx));
      b.dataset.solved = this._solved[i] ? '1' : '0';
    });
    if (this._givenEl) this._givenEl.textContent = r.given;
    for (let i = 0; i < 2; i++) {
      if (this._livePills?.[i]) {
        const repObj = r.reports[i].obj;
        const v = roadSpeedOf(r, repObj) - this._dial;
        const arrow = v > 0 ? ' \u2192' : v < 0 ? ' \u2190' : '';
        this._livePills[i].textContent = `${OBJ_NAME[repObj]}: ${Math.abs(v)} m/s${arrow}`;
      }
      if (this._repTxts?.[i]) this._repTxts[i].textContent = r.reports[i].label;
      if (this._repCards?.[i]) this._repCards[i].dataset.mark = this._marks[i];
      if (this._repMarks?.[i]) {
        this._repMarks[i].textContent = this._marks[i] === 'ok' ? 'Matches' : this._marks[i] === 'miss' ? 'Miss' : '';
      }
    }
    this._watcherBox?.querySelectorAll('[data-watcher]').forEach((b) => {
      b.setAttribute('aria-pressed', String(b.dataset.watcher === this._watcher));
    });
    if (this._slider) this._slider.value = String(this._dial);
    if (this._speedPill) this._speedPill.textContent = `${this._dial} m/s`;
    if (this._statusEl) {
      this._statusEl.textContent = this._statusMsg;
      this._statusEl.dataset.tone = this._statusTone;
    }
    if (this._nextBtn) {
      const hasNext = this._roundIdx < ROUNDS.length - 1;
      const curSolved = this._solved[this._roundIdx];
      const allSolved = this._solved.every(Boolean);
      this._nextBtn.textContent = allSolved ? 'All 3 cleared' : hasNext ? 'Next round' : 'Open round';
      const canClick = !allSolved && (hasNext ? curSolved : this._solved.some((s) => !s));
      this._nextBtn.disabled = !canClick;
      this._nextBtn.dataset.ready = canClick ? '1' : '0';
    }
  }

  _startStripAnim() {
    const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce || typeof requestAnimationFrame !== 'function') {
      this._stopStripAnim();
      this._animElapsed = ANIM_S;
      this._drawStrip();
      return;
    }
    this._stopStripAnim();
    this._animElapsed = 0;
    this._animStartTs = null;
    const tick = (ts) => {
      this._animHandle = 0;
      if (!this.root) return;
      if (this._animStartTs === null) this._animStartTs = ts;
      this._animElapsed = Math.min(ANIM_S, Math.max(0, (ts - this._animStartTs) / 1000));
      this._drawStrip();
      if (this._animElapsed < ANIM_S) {
        this._animHandle = requestAnimationFrame(tick);
      }
    };
    this._animHandle = requestAnimationFrame(tick);
  }

  _stopStripAnim() {
    if (this._animHandle && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(this._animHandle);
    }
    this._animHandle = 0;
    this._animStartTs = null;
  }

  busy() {
    return this._animHandle !== 0;
  }

  _drawStrip() {
    const cv = this._stripCanvas;
    if (!cv) return;
    const ctx = cv.getContext?.('2d');
    if (!ctx) return;
    const c = this._pal || loadColors(this.root);
    const r = this._curRound();
    const t = this._animElapsed;
    const isDay = luma(c.bgDeep) > 0.5;

    ctx.save();
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    ctx.clearRect(0, 0, STRIP_W, STRIP_H);

    // Subtle sky-tinted strip inside the card
    ctx.fillStyle = mix(c.bgSurface, c.glass, isDay ? 0.14 : 0.1);
    ctx.fillRect(0, 0, STRIP_W, ROAD_Y);

    // Road slab + scrolling dashes
    const roadBase = mix(c.bgDeep, c.label, isDay ? 0.26 : 0.18);
    ctx.fillStyle = roadBase;
    ctx.fillRect(0, ROAD_Y, STRIP_W, STRIP_H - ROAD_Y);
    ctx.fillStyle = alpha(lighten(roadBase, 0.35), 0.7);
    ctx.fillRect(0, ROAD_Y, STRIP_W, 3);

    const dashOffset = ((r.bus * 42 * t) % 52 + 52) % 52;
    ctx.fillStyle = alpha(c.gold, 0.88);
    for (let x = -dashOffset; x < STRIP_W + 52; x += 52) {
      rr(ctx, x, ROAD_Y + 13, 26, 4.5, 2);
      ctx.fill();
    }

    // Subtle roadside distance posts scrolling past
    const postOff = ((r.bus * 42 * t) % 140 + 140) % 140;
    const postCol = mix(c.waste, c.bgSurface, isDay ? 0.35 : 0.2);
    for (let px = STRIP_W - postOff; px > -20; px -= 140) {
      rr(ctx, px - 3, ROAD_Y - 36, 6, 36, 2);
      ctx.fillStyle = alpha(postCol, 0.52);
      ctx.fill();
    }

    // Chunky Quill bus interior cutaway with rolling wheels
    const busRollM = r.bus * t * 0.55;
    const bus = drawCityBus(ctx, c, {
      x: BUS_X,
      y: ROAD_Y,
      length: BUS_LEN,
      inside: true,
      tone: 6,
      seatTone: 1,
      roll: busRollM,
    });

    // Animated SimFigure Meena walking stride or rolling ball in aisle
    const floorY = bus.anchors.floor ?? (ROAD_Y - 34);
    const aisleHalf = BUS_LEN * 0.22;
    const uAisle = clamp01(t / ANIM_S);
    const frac = r.aisleV > 0 ? (-0.75 + 1.5 * uAisle) : (0.75 - 1.5 * uAisle);
    const actorX = BUS_X + frac * aisleHalf;

    if (r.obj === 'walker') {
      const ws = walkerStep(r.aisleV, BUS_X, t, 68, 40);
      drawAnu(ctx, c, {
        x: actorX,
        y: floorY,
        height: 68,
        facing: r.aisleV > 0 ? 1 : -1,
        walking: t < ANIM_S - 0.04,
        phase: ws.phase,
        noShadow: true,
      });
    } else {
      const ballR = 11;
      const rollRad = (r.aisleV * t * 48) / ballR;
      drawBall(ctx, c, { x: actorX, y: floorY - ballR, r: ballR, tone: 2, shadowY: floorY });
      ctx.beginPath();
      ctx.arc(actorX + Math.cos(rollRad) * ballR * 0.42, floorY - ballR + Math.sin(rollRad) * ballR * 0.42, 3, 0, Math.PI * 2);
      ctx.fillStyle = alpha(c.bgSurface, 0.78);
      ctx.fill();
    }

    // Clean unobstructed sky-band velocity arrows above bus roof (zero text on canvas, zero zero-dot!)
    const rep0 = r.reports[0];
    const rep1 = r.reports[1];
    const v0 = roadSpeedOf(r, rep0.obj) - this._dial;
    const v1 = roadSpeedOf(r, rep1.obj) - this._dial;

    this._drawPreviewArrow(ctx, c, 155, 16, v0);
    this._drawPreviewArrow(ctx, c, 385, 16, v1);

    ctx.restore();
  }

  _drawPreviewArrow(ctx, c, cx, y, v) {
    if (v === 0) return;
    const len = Math.min(82, 22 + Math.abs(v) * 12);
    const sign = v > 0 ? 1 : -1;
    drawArrow(ctx, c, {
      x: cx - sign * (len * 0.5),
      y,
      dx: sign * len,
      dy: 0,
      kind: 'velocity',
      width: 9,
      dot: true,
    });
  }

  _grade() {
    const r = this._curRound();
    const w = watcherObj(r, this._watcher);
    const dialMatchesWatcher = this._dial === w.speed;
    const seen = r.reports.map((rep) => roadSpeedOf(r, rep.obj) - this._dial);
    const repOk = r.reports.map((rep, i) => seen[i] === rep.claim);
    const allOk = dialMatchesWatcher && repOk[0] && repOk[1];

    this._marks = [
      dialMatchesWatcher && repOk[0] ? 'ok' : 'miss',
      dialMatchesWatcher && repOk[1] ? 'ok' : 'miss',
    ];

    if (allOk) {
      this._solved[this._roundIdx] = true;
      const cleared = this._solved.filter(Boolean).length;
      this._statusTone = 'ok';
      if (cleared === ROUNDS.length) {
        this._won = true;
        this._statusMsg = 'All 3 rounds cleared! Every watcher matches both reports.';
        this._paintUI();
        this._drawStrip();
        this.celebrate();
        this.requestCheck?.();
      } else {
        this._statusMsg = `${r.tab} cleared! Press Next round (${cleared}/3 done).`;
        this._paintUI();
        this._drawStrip();
      }
      return;
    }

    this._statusTone = 'miss';
    if (!dialMatchesWatcher && repOk[0] && repOk[1]) {
      this._statusMsg = `Reports fit ${this._dial} m/s, but ${w.label} moves at ${w.speed} m/s. Try another watcher.`;
    } else if (!dialMatchesWatcher) {
      this._statusMsg = `${w.label} moves at ${w.speed} m/s past road. At ${this._dial} m/s: ${OBJ_NAME[r.reports[0].obj]} ${fmtSpeedDir(seen[0])}.`;
    } else {
      this._statusMsg = `${w.label} (${this._dial} m/s) sees ${OBJ_NAME[r.reports[0].obj]} ${fmtSpeedDir(seen[0])}, ${OBJ_NAME[r.reports[1].obj]} ${fmtSpeedDir(seen[1])}.`;
    }
    this._paintUI();
    this._drawStrip();
  }

  celebrate() {
    if (this._celebrated || !this._board) return;
    this._celebrated = true;
    burst(this._board, 0, { el: this._statusEl, key: 'solved' });
  }

  checkObjective() {
    if (!this._solved.every(Boolean)) return null;
    return {
      ok: true,
      hint: 'All three rounds solved: every watcher and road speed matches both reports.',
    };
  }

  resetChallenge() {
    super.resetChallenge();
    this._solved = [false, false, false];
    this._won = false;
    this._celebrated = false;
    this._loadRound(0);
  }

  testState() {
    return {
      round: this._roundIdx + 1,
      watcher: this._watcher,
      dial: this._dial,
      marks: this._marks.slice(),
      solved: this._solved.slice(),
      won: this._won,
      celebrated: this._celebrated,
    };
  }

  destroy() {
    this._stopStripAnim();
    this._board = null;
    this._roundBtns = null;
    this._givenEl = null;
    this._stripCanvas = null;
    this._livePills = null;
    this._repCards = null;
    this._repMarks = null;
    this._repTxts = null;
    this._watcherBox = null;
    this._slider = null;
    this._speedPill = null;
    this._statusEl = null;
    this._checkBtn = null;
    this._nextBtn = null;
    super.destroy();
  }
}
