/**
 * ElectronBudgetChallengeScene - L02 mini-game (blk-l02-s06), hosted by mini-game@1.
 *
 * Tie level L2 (embodiment): build BF3 (24), SF6 (48), and NO (11) from each molecule's
 * own valence-electron budget by choosing bonding pairs, lone pairs, and (for NO) an
 * unpaired dot. Every action flies real electron beads out of the live pool onto the
 * molecule while counters tick up, ending cleanly at rest. Wrong placements (a center
 * lone pair on B/S, a 4th bond on B, a triple bond on NO, or leftover pool) give
 * concrete chemistry feedback with free Undo / Reset. All three molecules verified -> win.
 */
import { GameBoard, mountGame, finishGame, onTap } from 'simulations/base/kit/GameFrame.js';
import { SIM_FIND_CSS, burst } from 'simulations/base/kit/SimFind.js';
import { fill, stroke } from 'simulations/base/kit/SimSvg.js';
import { esc } from 'simulations/base/SimUi.js';
import {
  BOND_CSS,
  depthFieldSvg,
  atomDiscSvg,
  bondingPairSvg,
  lonePairSvg,
  unpairedDotSvg,
  electronDotSvg,
  countBadgeSvg,
} from '../shared/BondingAtoms.js';
import { BUDGET_CSS, budgetCounterHtml, budgetDrainValue } from '../shared/BudgetCounter.js';
import { QUILL_HOST_CSS, narrAttr } from '../shared/QuillHost.js';

const SVG_W = 380;
const SVG_H = 236;
const DOCK_PT = Object.freeze({ x: 190, y: 10 });
const FLY_MS = 420;
const UNDO_FLY_MS = 260;

const ROUNDS = Object.freeze([
  Object.freeze({
    id: 'bf3',
    formula: 'BF3',
    name: 'Boron trifluoride',
    breakdown: 'B (3) + 3 F (21) = 24 e',
    total: 24,
    kind: 'radial',
    center: 'B',
    outer: 'F',
    nOuter: 3,
    targetBonds: 3,
    targetOuterLones: 3,
    targetCenterLones: 0,
    centerPos: { x: 190, y: 114 },
    outerPos: [
      { x: 96, y: 82 },
      { x: 284, y: 82 },
      { x: 190, y: 186 },
    ],
    centerR: 22,
    outerR: 19,
    loneDist: 30,
    loneDotR: 4.8,
    bondDotR: 5.4,
  }),
  Object.freeze({
    id: 'sf6',
    formula: 'SF6',
    name: 'Sulfur hexafluoride',
    breakdown: 'S (6) + 6 F (42) = 48 e',
    total: 48,
    kind: 'radial',
    center: 'S',
    outer: 'F',
    nOuter: 6,
    targetBonds: 6,
    targetOuterLones: 3,
    targetCenterLones: 0,
    centerPos: { x: 190, y: 120 },
    outerPos: [-120, -60, 0, 60, 120, 180].map((deg) => {
      const rad = (deg * Math.PI) / 180;
      return { x: 190 + 104 * Math.cos(rad), y: 120 + 76 * Math.sin(rad) };
    }),
    centerR: 21,
    outerR: 16.5,
    loneDist: 25,
    loneDotR: 4.1,
    bondDotR: 4.7,
  }),
  Object.freeze({
    id: 'no',
    formula: 'NO',
    name: 'Nitric oxide',
    breakdown: 'N (5) + O (6) = 11 e',
    total: 11,
    kind: 'diatomic',
    nPos: { x: 126, y: 132 },
    oPos: { x: 254, y: 132 },
    atomR: 25,
    loneDist: 40,
    loneDotR: 5.6,
    bondDotR: 5.8,
  }),
]);

const f1 = (v) => Number(v).toFixed(1);
const easeOutCubic = (p) => 1 - (1 - p) ** 3;
const reducedMotion = () => !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

function freshRoundState() {
  return {
    bonds: 0,
    outerLones: 0,
    centerLones: 0,
    oLones: 0,
    nLones: 0,
    nSingle: 0,
    history: [],
    passed: false,
    msg: '',
    tone: 'neutral',
  };
}

function spentElectrons(round, st) {
  if (round.kind === 'radial') {
    return st.bonds * 2 + st.outerLones * round.nOuter * 2 + st.centerLones * 2;
  }
  return st.bonds * 2 + st.oLones * 2 + st.nLones * 2 + st.nSingle;
}

function radialCounts(round, st) {
  const center = st.bonds * 2 + st.centerLones * 2;
  const outers = [];
  for (let i = 0; i < round.nOuter; i++) {
    outers.push((i < st.bonds ? 2 : 0) + st.outerLones * 2);
  }
  return { center, outers };
}

function noCounts(st) {
  return {
    n: st.bonds * 2 + st.nLones * 2 + st.nSingle,
    o: st.bonds * 2 + st.oLones * 2,
  };
}

function outerLoneAngles(round, idx) {
  const pt = round.outerPos[idx];
  const outAng = Math.atan2(pt.y - round.centerPos.y, pt.x - round.centerPos.x);
  const fan = round.nOuter === 6 ? 1.0 : 1.04;
  return [outAng, outAng - fan, outAng + fan];
}

function pairDotsAt(cx, cy, ang, dist, spread) {
  const bx = cx + Math.cos(ang) * dist;
  const by = cy + Math.sin(ang) * dist;
  const tx = -Math.sin(ang) * (spread / 2);
  const ty = Math.cos(ang) * (spread / 2);
  return [
    { x: bx - tx, y: by - ty },
    { x: bx + tx, y: by + ty },
  ];
}

function bondDotsBetween(p0, p1, spread = 12) {
  const mx = (p0.x + p1.x) / 2;
  const my = (p0.y + p1.y) / 2;
  const dx = p1.x - p0.x;
  const dy = p1.y - p0.y;
  const len = Math.max(1, Math.hypot(dx, dy));
  const px = -dy / len;
  const py = dx / len;
  return [
    { x: mx + px * (spread / 2), y: my + py * (spread / 2) },
    { x: mx - px * (spread / 2), y: my - py * (spread / 2) },
  ];
}

function noBondTargets(round, bondIndex, totalBonds) {
  const mx = (round.nPos.x + round.oPos.x) / 2;
  const my = round.nPos.y;
  const yOffs = totalBonds === 1 ? [0] : totalBonds === 2 ? [-13, 13] : [-20, 0, 20];
  const y = my + (yOffs[Math.min(bondIndex, yOffs.length - 1)] ?? 0);
  return [
    { x: mx - 7, y },
    { x: mx + 7, y },
  ];
}

const NO_O_ANGLES = [0, -Math.PI / 2, Math.PI / 2];
const NO_N_ANGLES = [Math.PI, Math.PI / 2, -Math.PI / 2];

function tripleBondSvg(p0, p1, dotR) {
  const mx = (p0.x + p1.x) / 2;
  const my = p0.y;
  const capW = 34;
  const capH = 56;
  const capFill = 'color-mix(in oklab, var(--sim-electron) 20%, transparent)';
  const capRim = 'color-mix(in oklab, var(--sim-electron) 72%, var(--sim-stroke))';
  const parts = [
    `<rect x="${f1(mx - capW / 2)}" y="${f1(my - capH / 2)}" width="${f1(capW)}" height="${f1(capH)}" rx="14" ${fill(capFill, `stroke:${capRim};stroke-width:1.8`)}/>`,
  ];
  for (const dy of [-20, 0, 20]) {
    parts.push(electronDotSvg(mx - 7, my + dy, { kind: 'bond', r: dotR }));
    parts.push(electronDotSvg(mx + 7, my + dy, { kind: 'bond', r: dotR }));
  }
  return `<g>${parts.join('')}</g>`;
}

const CSS = `
.mb { gap: 6px; padding: 8px 12px; background: var(--sim-bg-deep); border-radius: var(--sim-radius-lg, 16px); }
.mb .gm-head { max-width: 440px; min-height: 48px; display: flex; flex-direction: column; justify-content: center; }
.mb .gm-head h2 { font-size: 19px; line-height: 1.15; }
.mb .gm-head .sub { font-size: 14px; line-height: 1.25; }
.mb .mb-board {
  flex: 1 1 auto;
  min-height: 0;
  display: grid;
  grid-template-columns: 332px minmax(0, 1fr);
  gap: 10px;
  align-items: stretch;
}
.mb .mb-left {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}
.mb .bc-card {
  padding: 5px 10px;
  gap: 4px;
}
.mb .bc-card__num { font-size: 20px; }
.mb .bc-pips { gap: 3.5px; }
.mb .bc-pip { width: 9px; height: 9px; }
.mb .mb-stage-box {
  position: relative;
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.mb .mb-svg {
  width: 100%;
  height: auto;
  max-height: 226px;
  display: block;
  overflow: visible;
}
.mb .mb-legend {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  font-size: 14px;
  font-weight: 700;
  color: var(--sim-label-muted);
  line-height: 1.15;
}
.mb .mb-key {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}
.mb .mb-swatch {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  display: inline-block;
  border: 1.6px solid var(--sim-stroke);
}
.mb .mb-swatch--bond { background: var(--sim-electron); }
.mb .mb-swatch--lone { background: var(--sim-gold); }
.mb .mb-swatch--odd  { background: var(--sim-annot); }

.mb .mb-right {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}
.mb .mb-rounds {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 6px;
}
.mb .mb-round-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  min-height: 44px;
  padding: 5px 6px;
  font-size: 14px;
  font-weight: 800;
}
.mb .mb-round-btn[aria-pressed="true"] {
  border-color: var(--sim-accent);
  outline: 3px solid var(--sim-accent);
  outline-offset: 1px;
  background: color-mix(in oklab, var(--sim-accent) 16%, var(--sim-bg-surface));
}
.mb .mb-round-btn[data-passed="1"] {
  border-color: var(--sim-good);
  background: color-mix(in oklab, var(--sim-good) 16%, var(--sim-bg-surface));
}
.mb .mb-round-mark {
  color: var(--sim-good);
  font-weight: 900;
}
.mb .mb-mol-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  padding: 5px 9px;
  border-radius: var(--sim-radius-sm, 10px);
  background: var(--sim-bg-surface);
  border: 1.5px solid var(--sim-stroke);
  font-size: 14px;
  font-weight: 700;
  color: var(--sim-label);
}
.mb .mb-mol-sub {
  color: var(--sim-label-muted);
  font-variant-numeric: tabular-nums;
}
.mb .mb-actions {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 6px;
}
.mb .mb-act {
  min-height: 46px;
  padding: 5px 8px;
  font-size: 14px;
  font-weight: 800;
  line-height: 1.18;
  text-align: center;
  display: flex;
  align-items: center;
  justify-content: center;
}
.mb .mb-act--span2 {
  grid-column: 1 / -1;
}
.mb .mb-act:disabled,
.mb .mb-foot-btn:disabled {
  opacity: 0.48;
  cursor: default;
  box-shadow: none;
}
.mb .mb-feedback {
  min-height: 38px;
  padding: 5px 9px;
  border-radius: var(--sim-radius-sm, 10px);
  border: 1.5px solid var(--sim-stroke);
  background: var(--sim-bg-surface);
  font-size: 14px;
  font-weight: 700;
  line-height: 1.25;
  color: var(--sim-label-muted);
  display: flex;
  align-items: center;
}
.mb .mb-feedback[data-tone="bad"] {
  border-color: var(--sim-bad);
  background: color-mix(in oklab, var(--sim-bad) 12%, var(--sim-bg-surface));
  color: var(--sim-label);
}
.mb .mb-feedback[data-tone="good"] {
  border-color: var(--sim-good);
  background: color-mix(in oklab, var(--sim-good) 14%, var(--sim-bg-surface));
  color: var(--sim-label);
}
.mb .mb-footer {
  margin-top: auto;
  display: flex;
  gap: 6px;
  align-items: stretch;
}
.mb .mb-foot-btn {
  min-height: 46px;
  padding: 5px 10px;
  font-size: 14px;
  font-weight: 800;
}
.mb .mb-check {
  flex: 1 1 auto;
  background: var(--sim-accent);
  color: var(--sim-ink-on-accent, var(--sim-bg-deep));
  border-color: color-mix(in oklab, var(--sim-accent) 65%, var(--sim-label));
}
.mb .mb-check[data-done="1"] {
  background: var(--sim-good);
  color: var(--sim-bg-surface);
  border-color: color-mix(in oklab, var(--sim-good) 65%, var(--sim-label));
}
.mb .mb-shake {
  animation: mb-shake 0.3s ease;
}
@keyframes mb-shake {
  0%, 100% { transform: none; }
  25% { transform: translateX(-4px); }
  75% { transform: translateX(4px); }
}
@media (prefers-reduced-motion: reduce) {
  .mb .mb-shake { animation: none; }
}

.sim-dom-root--portrait .mb { padding: 4px 4px 6px; gap: 4px; }
.sim-dom-root--portrait .mb .gm-head { max-width: none; min-height: 0; padding-right: 52px; }
.sim-dom-root--portrait .mb .gm-head h2 { font-size: 17px; line-height: 1.15; }
.sim-dom-root--portrait .mb .gm-head .sub { display: none; }
.sim-dom-root--portrait .mb .mb-board {
  display: flex;
  flex-direction: column;
  gap: 5px;
}
.sim-dom-root--portrait .mb .mb-left,
.sim-dom-root--portrait .mb .mb-right {
  display: contents;
}
.sim-dom-root--portrait .mb .mb-rounds { order: 1; gap: 5px; }
.sim-dom-root--portrait .mb .mb-round-btn { font-size: 14px; padding: 4px 4px; min-height: 44px; }
.sim-dom-root--portrait .mb .mb-budget-slot { order: 2; }
.sim-dom-root--portrait .mb .bc-card { padding: 4px 8px; gap: 3px; }
.sim-dom-root--portrait .mb .bc-card__num { font-size: 19px; }
.sim-dom-root--portrait .mb .bc-pips { gap: 3px; }
.sim-dom-root--portrait .mb .bc-pip { width: 8px; height: 8px; }
.sim-dom-root--portrait .mb .mb-stage-box { order: 3; gap: 2px; }
.sim-dom-root--portrait .mb .mb-svg { max-height: 168px; width: auto; max-width: 100%; margin: 0 auto; }
.sim-dom-root--portrait .mb .mb-legend { gap: 8px; font-size: 14px; }
.sim-dom-root--portrait .mb .mb-mol-meta { display: none; }
.sim-dom-root--portrait .mb .mb-actions { order: 4; gap: 5px; }
.sim-dom-root--portrait .mb .mb-act { min-height: 44px; font-size: 14px; padding: 4px 6px; }
.sim-dom-root--portrait .mb .mb-feedback { order: 5; min-height: 34px; font-size: 14px; padding: 4px 8px; line-height: 1.2; }
.sim-dom-root--portrait .mb .mb-footer { order: 6; gap: 5px; }
.sim-dom-root--portrait .mb .mb-foot-btn { min-height: 44px; font-size: 14px; padding: 4px 8px; }
`;

export class ElectronBudgetChallengeScene extends GameBoard {
  static simId = 'electron-budget-challenge';
  static label = { en: 'Electron Budget Challenge' };
  static category = 'science.chemistry';
  static WIDTH = 720;
  static HEIGHT = 380;
  static PORTRAIT_WIDTH = 320;
  static PORTRAIT_HEIGHT = 592;
  static CONTINUOUS = false;
  static ARIA_LABEL =
    'Three molecule building rounds: BF3 with 24 outer electrons, SF6 with 48 outer electrons, and NO with 11 outer electrons. Place bonding pairs, lone pairs, and an unpaired dot from each molecule pool until every atom count matches and the pool reaches zero.';
  static OBJECTIVE = {
    prompt: {
      en: 'Build BF3 (24), SF6 (48), and NO (11) from each molecule\u2019s live electron budget by placing bonding pairs, lone pairs, and an unpaired dot until every atom count matches and each budget reads 0.',
    },
  };

  constructor(container, config) {
    super(container, config);
    this._roundIdx = 0;
    this._rounds = ROUNDS.map(() => freshRoundState());
    this._moved = false;
    this._celebrated = false;
    this._flights = [];
    this._animFrame = 0;
    this._budgetDisplay = null;
    this._hideLatest = null;
  }

  async setup() {
    await super.setup();
    mountGame(this, {
      check: false,
      css: SIM_FIND_CSS + BOND_CSS + BUDGET_CSS + QUILL_HOST_CSS + CSS,
      html: `
        <div class="gm mb"${narrAttr('budget-board')}>
          <div class="gm-head">
            <h2>Build each molecule from its <b>electron budget</b></h2>
            <p class="sub">Place bonds, lone pairs, or an unpaired dot until the pool hits 0.</p>
          </div>
          <div class="mb-board">
            <div class="mb-left">
              <div class="mb-budget-slot" id="mb-budget"></div>
              <div class="mb-stage-box">
                <svg class="mb-svg" id="mb-svg" viewBox="0 0 ${SVG_W} ${SVG_H}" role="img" aria-label="Active molecule dot structure"></svg>
                <div class="mb-legend" aria-hidden="true">
                  <span class="mb-key"><span class="mb-swatch mb-swatch--bond"></span>Shared pair</span>
                  <span class="mb-key"><span class="mb-swatch mb-swatch--lone"></span>Lone pair</span>
                  <span class="mb-key"><span class="mb-swatch mb-swatch--odd"></span>Unpaired dot</span>
                </div>
              </div>
            </div>
            <div class="mb-right">
              <div class="mb-rounds" id="mb-rounds" role="tablist" aria-label="Molecules">
                ${ROUNDS.map((r, i) => `
                  <button type="button" class="tap btn mb-round-btn" data-round="${i}" data-testid="round-${r.id}" aria-pressed="${i === 0 ? 'true' : 'false'}">
                    <span>${i + 1}/3 ${r.formula}</span><span class="mb-round-mark" aria-hidden="true"></span>
                  </button>`).join('')}
              </div>
              <div class="mb-mol-meta" id="mb-meta"></div>
              <div class="mb-actions" id="mb-actions"></div>
              <div class="mb-feedback" id="mb-feedback" aria-live="polite"></div>
              <div class="mb-footer">
                <button type="button" class="tap btn mb-foot-btn" id="mb-undo" data-testid="undo">Undo</button>
                <button type="button" class="tap btn mb-foot-btn" id="mb-reset" data-testid="reset">Reset</button>
                <button type="button" class="tap btn mb-foot-btn mb-check" id="mb-check" data-testid="check-molecule">Check molecule</button>
              </div>
            </div>
          </div>
        </div>`,
    });

    this._elBudget = this.root?.querySelector?.('#mb-budget') ?? null;
    this._elSvg = this.root?.querySelector?.('#mb-svg') ?? null;
    this._elRounds = this.root?.querySelector?.('#mb-rounds') ?? null;
    this._elMeta = this.root?.querySelector?.('#mb-meta') ?? null;
    this._elActions = this.root?.querySelector?.('#mb-actions') ?? null;
    this._elFeedback = this.root?.querySelector?.('#mb-feedback') ?? null;
    this._elUndo = this.root?.querySelector?.('#mb-undo') ?? null;
    this._elReset = this.root?.querySelector?.('#mb-reset') ?? null;
    this._elCheck = this.root?.querySelector?.('#mb-check') ?? null;

    this._elRounds?.querySelectorAll?.('.mb-round-btn')?.forEach((btn) => {
      onTap(btn, () => this._selectRound(Number(btn.dataset.round)));
    });
    this._elActions?.addEventListener?.('click', (e) => {
      const btn = e.target?.closest?.('button[data-action]');
      if (!btn || btn.disabled) return;
      this._doAction(btn.dataset.action, btn);
    });
    if (this._elUndo) onTap(this._elUndo, () => this._undo());
    if (this._elReset) onTap(this._elReset, () => this._resetRound());
    if (this._elCheck) onTap(this._elCheck, () => this._onCheckClick());

    this._renderAll();
    this.quill?.speak('Pick a move to build BF3!', 4500);
  }

  _selectRound(idx) {
    if (idx < 0 || idx >= ROUNDS.length || idx === this._roundIdx) return;
    this._cancelFlights();
    this._roundIdx = idx;
    this._renderAll();
  }

  _curRound() { return ROUNDS[this._roundIdx]; }
  _curState() { return this._rounds[this._roundIdx]; }
  _remaining(idx = this._roundIdx) {
    return ROUNDS[idx].total - spentElectrons(ROUNDS[idx], this._rounds[idx]);
  }

  _shakeBtn(el) {
    if (!el) return;
    el.classList.remove('mb-shake');
    void el.offsetWidth;
    el.classList.add('mb-shake');
  }

  _setFeedback(msg, tone = 'neutral') {
    const st = this._curState();
    st.msg = msg;
    st.tone = tone;
  }

  _doAction(action, btnEl) {
    const round = this._curRound();
    const st = this._curState();
    if (st.passed) return;
    this._moved = true;
    const prevRem = this._remaining();

    if (round.kind === 'radial') {
      if (action === 'add-bond') {
        if (st.bonds >= round.nOuter) {
          const reason = round.id === 'bf3'
            ? 'Boron only brought 3 outer electrons \u2014 no 4th bond!'
            : 'All 6 S\u2013F bonds are already placed around sulfur.';
          this._setFeedback(reason, 'bad');
          this.quill?.setExpression('surprised');
          this._shakeBtn(btnEl);
          this._renderFeedbackAndButtons();
          return;
        }
        if (prevRem < 2) {
          this._setFeedback('Pool is empty \u2014 press Undo to free electrons first.', 'bad');
          this._shakeBtn(btnEl);
          this._renderFeedbackAndButtons();
          return;
        }
        const bIdx = st.bonds;
        st.bonds += 1;
        st.history.push({ action, index: bIdx });
        this._setFeedback('', 'neutral');
        const targets = bondDotsBetween(round.centerPos, round.outerPos[bIdx], 11);
        this._launchFlight({
          prevRem,
          nextRem: this._remaining(),
          kind: 'bond',
          dotR: round.bondDotR,
          targets,
          hide: { type: 'bond', index: bIdx },
        });
        return;
      }

      if (action === 'add-f-lone') {
        const cost = round.nOuter * 2;
        if (st.outerLones >= 3) {
          this._setFeedback('Every fluorine already has 3 lone pairs (6 lone dots each).', 'bad');
          this._shakeBtn(btnEl);
          this._renderFeedbackAndButtons();
          return;
        }
        if (prevRem < cost) {
          const hint = st.centerLones > 0
            ? `Only ${prevRem} left \u2014 the lone pair on ${round.center} took electrons that F needs. Press Undo.`
            : `Only ${prevRem} left in the pool, not enough for all ${round.nOuter} fluorines.`;
          this._setFeedback(hint, 'bad');
          this.quill?.setExpression('surprised');
          this._shakeBtn(btnEl);
          this._renderFeedbackAndButtons();
          return;
        }
        const ringIdx = st.outerLones;
        st.outerLones += 1;
        st.history.push({ action, ringIdx });
        this._setFeedback('', 'neutral');
        const targets = [];
        for (let fi = 0; fi < round.nOuter; fi++) {
          const ang = outerLoneAngles(round, fi)[ringIdx];
          const pts = pairDotsAt(round.outerPos[fi].x, round.outerPos[fi].y, ang, round.loneDist, 9.5);
          targets.push(...pts);
        }
        this._launchFlight({
          prevRem,
          nextRem: this._remaining(),
          kind: 'lone',
          dotR: round.loneDotR,
          targets,
          hide: { type: 'f-lone', ringIdx },
        });
        return;
      }

      if (action === 'add-center-lone') {
        if (st.centerLones >= 1) {
          this._setFeedback(`Already placed a lone pair on ${round.center} \u2014 check or press Undo.`, 'bad');
          this._shakeBtn(btnEl);
          this._renderFeedbackAndButtons();
          return;
        }
        if (prevRem < 2) {
          this._setFeedback('Pool is empty \u2014 no electrons left for another lone pair.', 'bad');
          this._shakeBtn(btnEl);
          this._renderFeedbackAndButtons();
          return;
        }
        st.centerLones += 1;
        st.history.push({ action });
        this._setFeedback(`Placed a lone pair on ${round.center} \u2014 watch what happens to the pool for F.`, 'neutral');
        const pts = pairDotsAt(round.centerPos.x, round.centerPos.y, -Math.PI / 2, round.centerR + 12, 10);
        this._launchFlight({
          prevRem,
          nextRem: this._remaining(),
          kind: 'lone',
          dotR: round.loneDotR,
          targets: pts,
          hide: { type: 'center-lone' },
        });
        return;
      }
    }

    // Diatomic round: NO (11)
    if (action === 'add-bond') {
      if (st.bonds >= 3) {
        this._setFeedback('At most 3 shared pairs fit between N and O.', 'bad');
        this._shakeBtn(btnEl);
        this._renderFeedbackAndButtons();
        return;
      }
      if (prevRem < 2) {
        this._setFeedback('Not enough electrons left in the pool for a shared pair.', 'bad');
        this._shakeBtn(btnEl);
        this._renderFeedbackAndButtons();
        return;
      }
      st.bonds += 1;
      st.history.push({ action });
      this._setFeedback(
        st.bonds === 3 ? 'Triple bond placed \u2014 check if N and O can still finish cleanly.' : '',
        'neutral'
      );
      const targets = noBondTargets(round, st.bonds - 1, st.bonds);
      this._launchFlight({
        prevRem,
        nextRem: this._remaining(),
        kind: 'bond',
        dotR: round.bondDotR,
        targets,
        hide: { type: 'no-bond', index: st.bonds - 1 },
      });
      return;
    }

    if (action === 'add-o-lone') {
      if (st.oLones >= 3) {
        this._setFeedback('Oxygen already has 3 lone pairs placed.', 'bad');
        this._shakeBtn(btnEl);
        this._renderFeedbackAndButtons();
        return;
      }
      if (prevRem < 2) {
        this._setFeedback('Not enough electrons left in the pool for a lone pair.', 'bad');
        this._shakeBtn(btnEl);
        this._renderFeedbackAndButtons();
        return;
      }
      const idx = st.oLones;
      st.oLones += 1;
      st.history.push({ action, idx });
      this._setFeedback('', 'neutral');
      const pts = pairDotsAt(round.oPos.x, round.oPos.y, NO_O_ANGLES[idx], round.loneDist, 12);
      this._launchFlight({
        prevRem,
        nextRem: this._remaining(),
        kind: 'lone',
        dotR: round.loneDotR,
        targets: pts,
        hide: { type: 'o-lone', idx },
      });
      return;
    }

    if (action === 'add-n-lone') {
      if (st.nLones >= 3) {
        this._setFeedback('Nitrogen already has 3 lone pairs placed.', 'bad');
        this._shakeBtn(btnEl);
        this._renderFeedbackAndButtons();
        return;
      }
      if (prevRem < 2) {
        const msg = prevRem === 0
          ? 'Pool is empty \u2014 no electrons left to place.'
          : 'Only 1 electron left in the pool \u2014 not enough for a pair!';
        this._setFeedback(msg, 'bad');
        this._shakeBtn(btnEl);
        this._renderFeedbackAndButtons();
        return;
      }
      const idx = st.nLones;
      st.nLones += 1;
      st.history.push({ action, idx });
      this._setFeedback('', 'neutral');
      const pts = pairDotsAt(round.nPos.x, round.nPos.y, NO_N_ANGLES[idx], round.loneDist, 12);
      this._launchFlight({
        prevRem,
        nextRem: this._remaining(),
        kind: 'lone',
        dotR: round.loneDotR,
        targets: pts,
        hide: { type: 'n-lone', idx },
      });
      return;
    }

    if (action === 'add-n-dot') {
      if (st.nSingle >= 1) {
        this._setFeedback('Nitrogen already has an unpaired dot placed.', 'bad');
        this._shakeBtn(btnEl);
        this._renderFeedbackAndButtons();
        return;
      }
      if (prevRem < 1) {
        this._setFeedback('Pool is empty \u2014 press Undo to free an electron first.', 'bad');
        this._shakeBtn(btnEl);
        this._renderFeedbackAndButtons();
        return;
      }
      st.nSingle = 1;
      st.history.push({ action });
      this._setFeedback('', 'neutral');
      const ang = st.nLones >= 3 ? (-3 * Math.PI) / 4 : -Math.PI / 2;
      const target = {
        x: round.nPos.x + Math.cos(ang) * round.loneDist,
        y: round.nPos.y + Math.sin(ang) * round.loneDist,
      };
      this._launchFlight({
        prevRem,
        nextRem: this._remaining(),
        kind: 'unpaired',
        dotR: round.loneDotR + 0.6,
        targets: [target],
        hide: { type: 'n-dot' },
      });
    }
  }

  _undo() {
    const round = this._curRound();
    const st = this._curState();
    if (st.passed || st.history.length === 0) return;
    this._cancelFlights();
    const prevRem = this._remaining();
    const last = st.history.pop();
    let fromPts = [];
    let kind = 'bond';
    let dotR = round.bondDotR;

    if (round.kind === 'radial') {
      if (last.action === 'add-bond') {
        st.bonds = Math.max(0, st.bonds - 1);
        fromPts = bondDotsBetween(round.centerPos, round.outerPos[last.index], 11);
        kind = 'bond';
      } else if (last.action === 'add-f-lone') {
        st.outerLones = Math.max(0, st.outerLones - 1);
        for (let fi = 0; fi < round.nOuter; fi++) {
          const ang = outerLoneAngles(round, fi)[last.ringIdx];
          fromPts.push(...pairDotsAt(round.outerPos[fi].x, round.outerPos[fi].y, ang, round.loneDist, 9.5));
        }
        kind = 'lone';
        dotR = round.loneDotR;
      } else if (last.action === 'add-center-lone') {
        st.centerLones = Math.max(0, st.centerLones - 1);
        fromPts = pairDotsAt(round.centerPos.x, round.centerPos.y, -Math.PI / 2, round.centerR + 12, 10);
        kind = 'lone';
        dotR = round.loneDotR;
      }
    } else {
      if (last.action === 'add-bond') {
        fromPts = noBondTargets(round, st.bonds - 1, st.bonds);
        st.bonds = Math.max(0, st.bonds - 1);
        kind = 'bond';
      } else if (last.action === 'add-o-lone') {
        st.oLones = Math.max(0, st.oLones - 1);
        fromPts = pairDotsAt(round.oPos.x, round.oPos.y, NO_O_ANGLES[last.idx], round.loneDist, 12);
        kind = 'lone';
        dotR = round.loneDotR;
      } else if (last.action === 'add-n-lone') {
        st.nLones = Math.max(0, st.nLones - 1);
        fromPts = pairDotsAt(round.nPos.x, round.nPos.y, NO_N_ANGLES[last.idx], round.loneDist, 12);
        kind = 'lone';
        dotR = round.loneDotR;
      } else if (last.action === 'add-n-dot') {
        const ang = st.nLones >= 3 ? (-3 * Math.PI) / 4 : -Math.PI / 2;
        fromPts = [{ x: round.nPos.x + Math.cos(ang) * round.loneDist, y: round.nPos.y + Math.sin(ang) * round.loneDist }];
        st.nSingle = 0;
        kind = 'unpaired';
        dotR = round.loneDotR + 0.6;
      }
    }

    this._setFeedback('', 'neutral');
    this._launchFlight({
      prevRem,
      nextRem: this._remaining(),
      kind,
      dotR,
      targets: fromPts.map(() => DOCK_PT),
      starts: fromPts,
      duration: UNDO_FLY_MS,
      hide: null,
    });
  }

  _resetRound() {
    const st = this._curState();
    if (st.passed) return;
    this._cancelFlights();
    this._rounds[this._roundIdx] = freshRoundState();
    this._renderAll();
  }

  _validateRound(idx) {
    const round = ROUNDS[idx];
    const st = this._rounds[idx];
    const rem = this._remaining(idx);

    if (round.kind === 'radial') {
      const cnt = radialCounts(round, st);
      if (st.centerLones > 0) {
        return {
          ok: false,
          msg: round.id === 'bf3'
            ? 'Boron keeps 6 electrons with no lone pair \u2014 Undo the lone pair on B so every F reaches 8.'
            : 'Sulfur uses all 6 outer electrons in bonds \u2014 Undo the lone pair on S so every F reaches 8.',
        };
      }
      if (rem > 0) {
        return { ok: false, msg: `${rem} electrons still left in the pool \u2014 place every outer electron before checking.` };
      }
      if (st.bonds !== round.targetBonds) {
        return { ok: false, msg: `Need ${round.targetBonds} ${round.center}\u2013F bonding pairs so every fluorine joins ${round.center}.` };
      }
      if (cnt.outers.some((v) => v !== 8)) {
        return { ok: false, msg: 'Every fluorine must count 8 electrons (1 shared pair + 3 lone pairs).' };
      }
      return {
        ok: true,
        msg: round.id === 'bf3'
          ? 'BF3 complete: B = 6 (incomplete octet), every F = 8, pool = 0!'
          : 'SF6 complete: S = 12 (expanded octet), every F = 8, pool = 0!',
      };
    }

    const cnt = noCounts(st);
    if (rem > 0) {
      return { ok: false, msg: `${rem} electrons still left in the pool \u2014 place all 11 outer electrons.` };
    }
    if (st.bonds === 3) {
      return { ok: false, msg: 'A triple bond leaves N or O past 8 or short \u2014 Undo and use a double bond.' };
    }
    if (cnt.o > 8 || cnt.n > 8) {
      return { ok: false, msg: 'Row-2 atoms (N and O) cannot hold more than 8 electrons \u2014 press Undo.' };
    }
    if (st.bonds < 2) {
      return { ok: false, msg: 'N and O need a double bond (2 shared pairs) so oxygen reaches 8 and nitrogen reaches 7.' };
    }
    if (cnt.o !== 8) {
      return { ok: false, msg: `Oxygen counts ${cnt.o} \u2014 give oxygen 2 lone pairs so it reaches 8.` };
    }
    if (cnt.n !== 7 || st.nSingle !== 1) {
      return { ok: false, msg: `Nitrogen counts ${cnt.n} \u2014 give nitrogen 1 lone pair and 1 unpaired dot to reach 7.` };
    }
    return { ok: true, msg: 'NO complete: N = 7 (1 unpaired dot), O = 8, pool = 0!' };
  }

  _onCheckClick() {
    const st = this._curState();
    const allDone = this._rounds.every((r) => r.passed);
    if (allDone) {
      finishGame(this);
      return;
    }
    if (st.passed) {
      const nextIdx = this._rounds.findIndex((r) => !r.passed);
      if (nextIdx >= 0) this._selectRound(nextIdx);
      return;
    }

    this._moved = true;
    this._cancelFlights();
    const res = this._validateRound(this._roundIdx);
    if (!res.ok) {
      this._setFeedback(res.msg, 'bad');
      this.quill?.setExpression('surprised');
      this.quill?.speak(res.msg, 4200);
      this._shakeBtn(this._elCheck);
      this._renderAll();
      return;
    }

    st.passed = true;
    this._setFeedback(res.msg, 'good');
    const nowAllDone = this._rounds.every((r) => r.passed);
    this._renderAll();

    if (nowAllDone) {
      if (!this._celebrated) {
        this._celebrated = true;
        this.quill?.perform('hop');
        this.quill?.speak('All three molecules built!', 5200);
        if (this.root && this._elSvg) burst(this.root, 12, { el: this._elSvg });
      }
      finishGame(this);
    } else {
      const nextIdx = this._rounds.findIndex((r) => !r.passed);
      this.quill?.setExpression('happy');
      this.quill?.speak(`${ROUNDS[this._roundIdx].formula} done! Next: ${ROUNDS[nextIdx].formula}.`, 4200);
    }
  }

  _cancelFlights() {
    if (this._animFrame) {
      cancelAnimationFrame(this._animFrame);
      this._animFrame = 0;
    }
    this._flights = [];
    this._budgetDisplay = null;
    this._hideLatest = null;
  }

  _launchFlight({ prevRem, nextRem, kind, dotR, targets, starts = null, duration = FLY_MS, hide = null }) {
    this._cancelFlights();
    if (reducedMotion() || !targets.length || typeof requestAnimationFrame !== 'function') {
      this._renderAll();
      return;
    }
    const items = targets.map((dst, i) => {
      const src = starts ? starts[i] : DOCK_PT;
      const midX = (src.x + dst.x) / 2 + (i % 2 === 0 ? -16 : 16);
      const midY = Math.min(src.y, dst.y) - 18;
      return { src, ctrl: { x: midX, y: midY }, dst, delay: Math.min(80, i * 12) };
    });
    this._hideLatest = hide;
    this._budgetDisplay = prevRem;
    this._flights = [{ t0: null, duration, prevRem, nextRem, kind, dotR, items }];
    this._renderAll();

    const stepFrame = (ts) => {
      if (!this.root || !this._flights.length) {
        this._animFrame = 0;
        return;
      }
      const fl = this._flights[0];
      if (fl.t0 === null) fl.t0 = ts;
      const elapsed = ts - fl.t0;
      const maxDelay = fl.items[fl.items.length - 1]?.delay ?? 0;
      const totalDur = fl.duration + maxDelay;
      const overall = Math.min(1, elapsed / totalDur);
      const liveVal = budgetDrainValue(fl.prevRem, fl.nextRem, overall);
      if (liveVal !== this._budgetDisplay) {
        this._budgetDisplay = liveVal;
        this._renderBudget();
      }

      const layer = this._elSvg?.querySelector?.('#mb-fly-layer');
      if (layer) {
        let html = '';
        for (const it of fl.items) {
          const local = Math.max(0, Math.min(1, (elapsed - it.delay) / fl.duration));
          const u = easeOutCubic(local);
          const inv = 1 - u;
          const x = inv * inv * it.src.x + 2 * inv * u * it.ctrl.x + u * u * it.dst.x;
          const y = inv * inv * it.src.y + 2 * inv * u * it.ctrl.y + u * u * it.dst.y;
          html += electronDotSvg(x, y, { kind: fl.kind, r: fl.dotR, pulse: false, halo: true });
        }
        layer.innerHTML = html;
      }

      if (elapsed < totalDur) {
        this._animFrame = requestAnimationFrame(stepFrame);
      } else {
        this._animFrame = 0;
        this._flights = [];
        this._budgetDisplay = null;
        this._hideLatest = null;
        this._renderAll();
      }
    };
    this._animFrame = requestAnimationFrame(stepFrame);
  }

  _renderBudget() {
    if (!this._elBudget) return;
    const round = this._curRound();
    const rem = this._budgetDisplay !== null ? this._budgetDisplay : this._remaining();
    this._elBudget.innerHTML = budgetCounterHtml({
      total: round.total,
      remaining: rem,
      title: `${round.formula} electron pool`,
      narr: 'budget',
    });
  }

  _renderMoleculeSvg() {
    if (!this._elSvg) return;
    const round = this._curRound();
    const st = this._curState();
    const hide = this._hideLatest;
    const parts = [];

    parts.push(depthFieldSvg(SVG_W, SVG_H, { pad: 4, rx: 14 }));

    const dockCol = this._remaining() === 0 ? 'var(--sim-good)' : 'var(--sim-electron)';
    parts.push(`<rect x="166" y="4" width="48" height="8" rx="4" ${fill(dockCol, 'opacity:0.75')}/>`);

    if (round.kind === 'radial') {
      const cnt = radialCounts(round, st);
      for (let i = 0; i < round.nOuter; i++) {
        const fp = round.outerPos[i];
        const bonded = i < st.bonds && !(hide?.type === 'bond' && hide.index === i);
        if (!bonded) {
          parts.push(
            `<line x1="${f1(round.centerPos.x)}" y1="${f1(round.centerPos.y)}" x2="${f1(fp.x)}" y2="${f1(fp.y)}" `
            + `${stroke('var(--sim-stroke)', 2, 'stroke-dasharray:5 5;opacity:0.55')}/>`
          );
        }
      }

      for (let i = 0; i < st.bonds; i++) {
        if (hide?.type === 'bond' && hide.index === i) continue;
        parts.push(bondingPairSvg(round.centerPos.x, round.centerPos.y, round.outerPos[i].x, round.outerPos[i].y, {
          order: 1,
          dotR: round.bondDotR,
          spread: round.nOuter === 6 ? 10 : 12,
        }));
      }

      for (let fi = 0; fi < round.nOuter; fi++) {
        const fp = round.outerPos[fi];
        const angs = outerLoneAngles(round, fi);
        for (let rIdx = 0; rIdx < st.outerLones; rIdx++) {
          if (hide?.type === 'f-lone' && hide.ringIdx === rIdx) continue;
          parts.push(lonePairSvg(fp.x, fp.y, angs[rIdx], round.loneDist, {
            r: round.loneDotR,
            spread: round.nOuter === 6 ? 8.5 : 10,
          }));
        }
      }

      if (st.centerLones > 0 && hide?.type !== 'center-lone') {
        parts.push(lonePairSvg(round.centerPos.x, round.centerPos.y, -Math.PI / 2, round.centerR + 12, {
          r: round.loneDotR,
          spread: 10,
        }));
      }

      parts.push(atomDiscSvg(round.centerPos.x, round.centerPos.y, round.center, {
        r: round.centerR,
        fontSize: 21,
        glow: st.passed ? 'var(--sim-good)' : false,
      }));
      for (let fi = 0; fi < round.nOuter; fi++) {
        const fp = round.outerPos[fi];
        parts.push(atomDiscSvg(fp.x, fp.y, round.outer, {
          r: round.outerR,
          fontSize: 20,
          glow: cnt.outers[fi] === 8 ? 'var(--sim-good)' : false,
        }));
      }

      const centerStatus = st.centerLones > 0
        ? 'odd'
        : round.id === 'bf3'
          ? (cnt.center === 6 ? 'short' : 'neutral')
          : (cnt.center === 12 ? 'expanded' : 'neutral');

      if (round.id === 'bf3') {
        parts.push(countBadgeSvg(190, 30, cnt.center, { prefix: 'B: ', status: centerStatus, fontSize: 20, height: 32 }));
        const fBadges = [
          { x: 48, y: 28 },
          { x: 332, y: 28 },
          { x: 282, y: 206 },
        ];
        for (let fi = 0; fi < 3; fi++) {
          const val = cnt.outers[fi];
          parts.push(countBadgeSvg(fBadges[fi].x, fBadges[fi].y, val, {
            prefix: 'F: ',
            status: val === 8 ? 'ok' : 'neutral',
            fontSize: 20,
            height: 32,
          }));
        }
      } else {
        parts.push(countBadgeSvg(54, 28, cnt.center, { prefix: 'S: ', status: centerStatus, fontSize: 20, height: 32 }));
        const minF = Math.min(...cnt.outers);
        const maxF = Math.max(...cnt.outers);
        const fVal = minF === maxF ? String(minF) : `${minF}\u2013${maxF}`;
        parts.push(countBadgeSvg(318, 28, fVal, {
          prefix: 'F: ',
          status: minF === 8 && maxF === 8 ? 'ok' : 'neutral',
          fontSize: 20,
          height: 32,
        }));
      }
    } else {
      const cnt = noCounts(st);
      if (st.bonds === 0) {
        parts.push(
          `<line x1="${f1(round.nPos.x)}" y1="${f1(round.nPos.y)}" x2="${f1(round.oPos.x)}" y2="${f1(round.oPos.y)}" `
          + `${stroke('var(--sim-stroke)', 2.4, 'stroke-dasharray:6 5;opacity:0.6')}/>`
        );
      } else {
        const shownBonds = hide?.type === 'no-bond' ? Math.max(0, st.bonds - 1) : st.bonds;
        if (shownBonds === 1 || shownBonds === 2) {
          parts.push(bondingPairSvg(round.nPos.x, round.nPos.y, round.oPos.x, round.oPos.y, {
            order: shownBonds,
            dotR: round.bondDotR,
            spread: 13,
            pairGap: 20,
          }));
        } else if (shownBonds === 3) {
          parts.push(tripleBondSvg(round.nPos, round.oPos, round.bondDotR - 0.5));
        }
      }

      for (let i = 0; i < st.oLones; i++) {
        if (hide?.type === 'o-lone' && hide.idx === i) continue;
        parts.push(lonePairSvg(round.oPos.x, round.oPos.y, NO_O_ANGLES[i], round.loneDist, { r: round.loneDotR, spread: 12 }));
      }
      for (let i = 0; i < st.nLones; i++) {
        if (hide?.type === 'n-lone' && hide.idx === i) continue;
        parts.push(lonePairSvg(round.nPos.x, round.nPos.y, NO_N_ANGLES[i], round.loneDist, { r: round.loneDotR, spread: 12 }));
      }
      if (st.nSingle > 0 && hide?.type !== 'n-dot') {
        const ang = st.nLones >= 3 ? (-3 * Math.PI) / 4 : -Math.PI / 2;
        parts.push(unpairedDotSvg(round.nPos.x, round.nPos.y, ang, round.loneDist, { r: round.loneDotR + 0.6 }));
      }

      parts.push(atomDiscSvg(round.nPos.x, round.nPos.y, 'N', {
        r: round.atomR,
        glow: st.passed ? 'var(--sim-good)' : false,
      }));
      parts.push(atomDiscSvg(round.oPos.x, round.oPos.y, 'O', {
        r: round.atomR,
        glow: cnt.o === 8 ? 'var(--sim-good)' : false,
      }));

      const nStatus = cnt.n > 8 ? 'odd' : (cnt.n === 7 && st.nSingle === 1 ? 'odd' : 'neutral');
      const oStatus = cnt.o > 8 ? 'odd' : (cnt.o === 8 ? 'ok' : 'neutral');
      parts.push(countBadgeSvg(126, 30, cnt.n, { prefix: 'N: ', status: nStatus, fontSize: 20, height: 32 }));
      parts.push(countBadgeSvg(254, 30, cnt.o, { prefix: 'O: ', status: oStatus, fontSize: 20, height: 32 }));
    }

    if (st.passed) {
      parts.push(`<rect x="5" y="5" width="${SVG_W - 10}" height="${SVG_H - 10}" rx="13" ${stroke('var(--sim-good)', 3.5)}/>`);
    }

    parts.push('<g id="mb-fly-layer"></g>');
    this._elSvg.innerHTML = parts.join('');
    this._elSvg.setAttribute?.('aria-label', `${round.name} dot structure, ${this._remaining()} electrons remaining in pool`);
  }

  _renderFeedbackAndButtons() {
    const round = this._curRound();
    const st = this._curState();
    const allDone = this._rounds.every((r) => r.passed);

    this._elRounds?.querySelectorAll?.('.mb-round-btn')?.forEach((btn) => {
      const idx = Number(btn.dataset.round);
      const passed = this._rounds[idx].passed;
      btn.setAttribute('aria-pressed', idx === this._roundIdx ? 'true' : 'false');
      btn.dataset.passed = passed ? '1' : '0';
      const mark = btn.querySelector('.mb-round-mark');
      if (mark) mark.textContent = passed ? '\u2713' : '';
    });

    if (this._elMeta) {
      this._elMeta.innerHTML = `<span>${esc(round.name)} (${esc(round.formula)})</span><span class="mb-mol-sub">${esc(round.breakdown)}</span>`;
    }

    if (this._elActions) {
      const dis = st.passed ? ' disabled' : '';
      if (round.kind === 'radial') {
        const fCost = round.nOuter * 2;
        this._elActions.innerHTML = `
          <button type="button" class="tap btn mb-act" data-action="add-bond" data-testid="add-bond"${dis}>+ Bonding pair (\u22122)</button>
          <button type="button" class="tap btn mb-act" data-action="add-f-lone" data-testid="add-f-lone"${dis}>+ Lone pair on each F (\u2212${fCost})</button>
          <button type="button" class="tap btn mb-act mb-act--span2" data-action="add-center-lone" data-testid="add-center-lone"${dis}>+ Lone pair on ${esc(round.center)} (\u22122)</button>
        `;
      } else {
        this._elActions.innerHTML = `
          <button type="button" class="tap btn mb-act" data-action="add-bond" data-testid="add-bond"${dis}>+ Bond pair (\u22122)</button>
          <button type="button" class="tap btn mb-act" data-action="add-o-lone" data-testid="add-o-lone"${dis}>+ Lone pair on O (\u22122)</button>
          <button type="button" class="tap btn mb-act" data-action="add-n-lone" data-testid="add-n-lone"${dis}>+ Lone pair on N (\u22122)</button>
          <button type="button" class="tap btn mb-act" data-action="add-n-dot" data-testid="add-n-dot"${dis}>+ Single dot on N (\u22121)</button>
        `;
      }
    }

    if (this._elFeedback) {
      const defaultMsg = round.kind === 'radial'
        ? `Choose where ${round.formula}'s ${round.total} outer electrons go, then press Check molecule.`
        : 'Choose bonds, lone pairs, and an unpaired dot for NO (11 e), then press Check molecule.';
      this._elFeedback.textContent = st.msg || defaultMsg;
      this._elFeedback.dataset.tone = st.msg ? st.tone : 'neutral';
    }

    if (this._elUndo) this._elUndo.disabled = st.passed || st.history.length === 0;
    if (this._elReset) this._elReset.disabled = st.passed || st.history.length === 0;
    if (this._elCheck) {
      this._elCheck.dataset.done = allDone ? '1' : '0';
      if (allDone) {
        this._elCheck.textContent = 'All 3 complete \u2713';
      } else if (st.passed) {
        const nextIdx = this._rounds.findIndex((r) => !r.passed);
        this._elCheck.textContent = `Next: ${ROUNDS[nextIdx].formula} \u2192`;
      } else {
        this._elCheck.textContent = 'Check molecule';
      }
    }
  }

  _renderAll() {
    this._renderBudget();
    this._renderMoleculeSvg();
    this._renderFeedbackAndButtons();
  }

  checkObjective() {
    if (!this._moved) return null;
    if (this._rounds.every((r) => r.passed)) {
      return { ok: true };
    }
    const left = ROUNDS.filter((r, i) => !this._rounds[i].passed).map((r) => r.formula).join(', ');
    return { ok: false, hint: `Still to finish: ${left}.` };
  }

  testState() {
    const r0 = radialCounts(ROUNDS[0], this._rounds[0]);
    const r1 = radialCounts(ROUNDS[1], this._rounds[1]);
    const r2 = noCounts(this._rounds[2]);
    return {
      roundIdx: this._roundIdx,
      roundId: ROUNDS[this._roundIdx].id,
      pools: ROUNDS.map((r, i) => this._remaining(i)),
      passed: this._rounds.map((r) => r.passed),
      solved: this._rounds.every((r) => r.passed),
      counts: {
        bf3: { b: r0.center, f: r0.outers },
        sf6: { s: r1.center, f: r1.outers },
        no: r2,
      },
      flying: this._flights.length > 0,
    };
  }

  destroy() {
    this._cancelFlights();
    super.destroy();
  }
}
