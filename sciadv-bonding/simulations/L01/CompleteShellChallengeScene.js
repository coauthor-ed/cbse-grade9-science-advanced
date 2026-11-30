/**
 * CompleteShellChallengeScene - L01 mini-game (blk-l01-s07), hosted by mini-game@1.
 *
 * Tie level L2 (embodiment): build H2, HF, and F2 from clearly separated unshared outer
 * dots on each atom by choosing Share pair (bonding pair in cyan gap; over-sharing past
 * target 2 or 8 bounces back with a guard note) and Pair lone dots (organizes remaining
 * outer F dots into crisp gold lone pairs; warns on H2). Animated dot flight (~400ms) +
 * ticking count badges; checkObjective() + finishGame() + single burst() on all 3 wins.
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
  electronDotSvg,
  countBadgeSvg,
} from '../shared/BondingAtoms.js';
import { QUILL_HOST_CSS, narrAttr } from '../shared/QuillHost.js';

const SVG_W = 360;
const SVG_H = 206;
const FLY_MS = 400;
const BOUNCE_MS = 340;

const ROUNDS = Object.freeze([
  Object.freeze({
    id: 'h2',
    formula: 'H\u2082',
    name: 'Hydrogen',
    left: 'H',
    right: 'H',
    leftStart: 1,
    rightStart: 1,
    leftTarget: 2,
    rightTarget: 2,
    leftMaxLone: 0,
    rightMaxLone: 0,
    summary: 'H (1) + H (1) \u2192 targets 2, 2',
  }),
  Object.freeze({
    id: 'hf',
    formula: 'HF',
    name: 'Hydrogen fluoride',
    left: 'H',
    right: 'F',
    leftStart: 1,
    rightStart: 7,
    leftTarget: 2,
    rightTarget: 8,
    leftMaxLone: 0,
    rightMaxLone: 3,
    summary: 'H (1) + F (7) \u2192 targets 2, 8',
  }),
  Object.freeze({
    id: 'f2',
    formula: 'F\u2082',
    name: 'Fluorine',
    left: 'F',
    right: 'F',
    leftStart: 7,
    rightStart: 7,
    leftTarget: 8,
    rightTarget: 8,
    leftMaxLone: 3,
    rightMaxLone: 3,
    summary: 'F (7) + F (7) \u2192 targets 8, 8',
  }),
]);

const LX = 104;
const RX = 256;
const CY = 120;
const ATOM_R = 24;
const LONE_DIST = 41;
const DOT_R = 5.5;
const SPREAD = 13;

// Lone pair angles for left F (left, top, bottom) and right F (right, top, bottom)
const LEFT_LONE_ANGS = [Math.PI, -Math.PI / 2, Math.PI / 2];
const RIGHT_LONE_ANGS = [0, -Math.PI / 2, Math.PI / 2];

// Unpaired scattered outer angles for F's 6 non-bonding outer dots before pairing
const LEFT_SCATTER_ANGS = [Math.PI - 0.34, Math.PI + 0.34, -Math.PI / 2 - 0.28, -Math.PI / 2 + 0.28, Math.PI / 2 - 0.28, Math.PI / 2 + 0.28];
const RIGHT_SCATTER_ANGS = [-0.34, 0.34, -Math.PI / 2 - 0.28, -Math.PI / 2 + 0.28, Math.PI / 2 - 0.28, Math.PI / 2 + 0.28];

const f1 = (v) => Number(v).toFixed(1);
const easeOutCubic = (p) => 1 - (1 - p) ** 3;
const reducedMotion = () => !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

function freshRoundState() {
  return {
    bonds: 0,
    loneSteps: 0, // 0..3: each step groups 1 lone pair on every F atom present
    history: [],
    passed: false,
    msg: '',
    tone: 'neutral',
  };
}

function countsFor(round, st) {
  return {
    left: round.leftStart + st.bonds,
    right: round.rightStart + st.bonds,
  };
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

function scatterDotAt(cx, cy, ang) {
  const r = LONE_DIST + 6;
  return { x: cx + Math.cos(ang) * r, y: cy + Math.sin(ang) * r };
}

const CSS = `
.cs { gap: 5px; padding: 6px 10px; background: var(--sim-bg-deep); border-radius: var(--sim-radius-lg, 16px); }
.cs .gm-head { max-width: 480px; min-height: 0; display: flex; flex-direction: column; justify-content: center; }
.cs .gm-head h2 { font-size: 18px; line-height: 1.15; }
.cs .gm-head .sub { font-size: 14px; line-height: 1.2; }
.cs .cs-board {
  flex: 1 1 auto;
  min-height: 0;
  display: grid;
  grid-template-columns: 334px minmax(0, 1fr);
  gap: 8px;
  align-items: stretch;
}
.cs .cs-left {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
  justify-content: center;
}
.cs .cs-svg {
  width: 100%;
  height: auto;
  max-height: 206px;
  display: block;
  overflow: visible;
}
.cs .cs-legend {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 14px;
  font-size: 14px;
  font-weight: 700;
  color: var(--sim-label-muted);
  line-height: 1.15;
}
.cs .cs-key {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}
.cs .cs-swatch {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  display: inline-block;
  border: 1.6px solid var(--sim-stroke);
}
.cs .cs-swatch--bond { background: var(--sim-electron); }
.cs .cs-swatch--lone { background: var(--sim-gold); }

.cs .cs-right {
  display: flex;
  flex-direction: column;
  gap: 5px;
  min-width: 0;
}
.cs .cs-rounds {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 5px;
}
.cs .cs-round-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  min-height: 44px;
  padding: 4px 6px;
  font-size: 14px;
  font-weight: 800;
}
.cs .cs-round-btn[aria-pressed="true"] {
  border-color: var(--sim-accent);
  outline: 3px solid var(--sim-accent);
  outline-offset: 1px;
  background: color-mix(in oklab, var(--sim-accent) 16%, var(--sim-bg-surface));
}
.cs .cs-round-btn[data-passed="1"] {
  border-color: var(--sim-good);
  background: color-mix(in oklab, var(--sim-good) 16%, var(--sim-bg-surface));
}
.cs .cs-round-mark {
  color: var(--sim-good);
  font-weight: 900;
}
.cs .cs-mol-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  padding: 4px 10px;
  border-radius: var(--sim-radius-sm, 10px);
  background: var(--sim-bg-surface);
  border: 1.5px solid var(--sim-stroke);
  font-size: 14px;
  font-weight: 700;
  color: var(--sim-label);
}
.cs .cs-mol-sub {
  color: var(--sim-label-muted);
  font-variant-numeric: tabular-nums;
}
.cs .cs-actions {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 6px;
}
.cs .cs-act {
  min-height: 44px;
  padding: 5px 8px;
  font-size: 15px;
  font-weight: 800;
  line-height: 1.15;
  text-align: center;
  display: flex;
  align-items: center;
  justify-content: center;
}
.cs .cs-act:disabled,
.cs .cs-foot-btn:disabled {
  opacity: 0.48;
  cursor: default;
  box-shadow: none;
}
.cs .cs-feedback {
  min-height: 36px;
  padding: 4px 10px;
  border-radius: var(--sim-radius-sm, 10px);
  border: 1.5px solid var(--sim-stroke);
  background: var(--sim-bg-surface);
  font-size: 14px;
  font-weight: 700;
  line-height: 1.22;
  color: var(--sim-label-muted);
  display: flex;
  align-items: center;
}
.cs .cs-feedback[data-tone="bad"] {
  border-color: var(--sim-bad);
  background: color-mix(in oklab, var(--sim-bad) 12%, var(--sim-bg-surface));
  color: var(--sim-label);
}
.cs .cs-feedback[data-tone="good"] {
  border-color: var(--sim-good);
  background: color-mix(in oklab, var(--sim-good) 14%, var(--sim-bg-surface));
  color: var(--sim-label);
}
.cs .cs-footer {
  margin-top: auto;
  display: flex;
  gap: 5px;
  align-items: stretch;
}
.cs .cs-foot-btn {
  min-height: 44px;
  padding: 4px 10px;
  font-size: 14px;
  font-weight: 800;
}
.cs .cs-check {
  flex: 1 1 auto;
  background: var(--sim-accent);
  color: var(--sim-ink-on-accent, var(--sim-bg-deep));
  border-color: color-mix(in oklab, var(--sim-accent) 65%, var(--sim-label));
}
.cs .cs-check[data-done="1"] {
  background: var(--sim-good);
  color: var(--sim-bg-surface);
  border-color: color-mix(in oklab, var(--sim-good) 65%, var(--sim-label));
}
.cs .cs-shake {
  animation: cs-shake 0.3s ease;
}
@keyframes cs-shake {
  0%, 100% { transform: none; }
  25% { transform: translateX(-4px); }
  75% { transform: translateX(4px); }
}
@media (prefers-reduced-motion: reduce) {
  .cs .cs-shake { animation: none; }
}

.sim-dom-root--portrait .cs { padding: 4px 5px 5px; gap: 4px; }
.sim-dom-root--portrait .cs .gm-head { max-width: none; min-height: 0; padding-right: 48px; }
.sim-dom-root--portrait .cs .gm-head h2 { font-size: 16px; line-height: 1.15; }
.sim-dom-root--portrait .cs .gm-head .sub { display: none; }
.sim-dom-root--portrait .cs .cs-board {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.sim-dom-root--portrait .cs .cs-left,
.sim-dom-root--portrait .cs .cs-right {
  display: contents;
}
.sim-dom-root--portrait .cs .cs-rounds { order: 1; gap: 4px; }
.sim-dom-root--portrait .cs .cs-round-btn { min-height: 44px; font-size: 14px; padding: 3px 4px; }
.sim-dom-root--portrait .cs .cs-svg { order: 2; max-height: 162px; width: auto; max-width: 100%; margin: 0 auto; }
.sim-dom-root--portrait .cs .cs-legend { order: 3; font-size: 14px; gap: 10px; }
.sim-dom-root--portrait .cs .cs-mol-meta { display: none; }
.sim-dom-root--portrait .cs .cs-actions { order: 4; gap: 5px; }
.sim-dom-root--portrait .cs .cs-act { min-height: 44px; font-size: 14px; padding: 4px 6px; }
.sim-dom-root--portrait .cs .cs-feedback { order: 5; min-height: 38px; font-size: 14px; padding: 4px 8px; }
.sim-dom-root--portrait .cs .cs-footer { order: 6; gap: 4px; }
.sim-dom-root--portrait .cs .cs-foot-btn { min-height: 44px; font-size: 14px; padding: 3px 8px; }
`;

export class CompleteShellChallengeScene extends GameBoard {
  static simId = 'complete-shell-challenge';
  static label = { en: 'Complete the Shell' };
  static category = 'science.chemistry';
  static WIDTH = 720;
  static HEIGHT = 336;
  static PORTRAIT_WIDTH = 320;
  static PORTRAIT_HEIGHT = 480;
  static CONTINUOUS = false;
  static ARIA_LABEL = 'Three molecule building rounds: H2, HF, and F2. Start from separated atoms with unshared outer dots, share one bonding pair in the gap without over-sharing, pair any remaining fluorine outer dots into gold lone pairs, and check each molecule.';
  static OBJECTIVE = {
    prompt: {
      en: 'Build H\u2082, HF, and F\u2082 so every hydrogen counts 2 and every fluorine counts 8.',
    },
  };

  constructor(container, config) {
    super(container, config);
    this._roundIdx = 0;
    this._rounds = ROUNDS.map(() => freshRoundState());
    this._moved = false;
    this._celebrated = false;
    this._flight = null;
    this._animFrame = 0;
    this._hideLatest = null;
    this._liveCounts = null;
  }

  async setup() {
    await super.setup();
    mountGame(this, {
      check: false,
      css: SIM_FIND_CSS + BOND_CSS + QUILL_HOST_CSS + CSS,
      html: `
        <div class="gm cs"${narrAttr('shell-challenge-board')}>
          <div class="gm-head">
            <h2>Build <b>H\u2082, HF, and F\u2082</b></h2>
            <p class="sub">Share one pair in the gap and group outer F dots into lone pairs.</p>
          </div>
          <div class="cs-board">
            <div class="cs-left">
              <svg class="cs-svg" id="cs-svg" viewBox="0 0 ${SVG_W} ${SVG_H}" role="img" aria-label="Active molecule builder"></svg>
              <div class="cs-legend" aria-hidden="true">
                <span class="cs-key"><span class="cs-swatch cs-swatch--bond"></span>Bonding pair</span>
                <span class="cs-key"><span class="cs-swatch cs-swatch--lone"></span>Lone pair</span>
              </div>
            </div>
            <div class="cs-right">
              <div class="cs-rounds" id="cs-rounds" role="tablist" aria-label="Molecules">
                ${ROUNDS.map((r, i) => `
                  <button type="button" class="tap btn cs-round-btn" data-round="${i}" data-testid="round-${r.id}" aria-pressed="${i === 0 ? 'true' : 'false'}">
                    <span>${i + 1}/3 ${r.formula}</span><span class="cs-round-mark" aria-hidden="true"></span>
                  </button>`).join('')}
              </div>
              <div class="cs-mol-meta" id="cs-meta"></div>
              <div class="cs-actions" id="cs-actions">
                <button type="button" class="tap btn cs-act" id="cs-share" data-testid="share-pair">Share pair</button>
                <button type="button" class="tap btn cs-act" id="cs-lone" data-testid="pair-lone">Pair lone dots</button>
              </div>
              <div class="cs-feedback" id="cs-feedback" aria-live="polite"></div>
              <div class="cs-footer">
                <button type="button" class="tap btn cs-foot-btn" id="cs-undo" data-testid="undo">Undo</button>
                <button type="button" class="tap btn cs-foot-btn" id="cs-reset" data-testid="reset">Reset</button>
                <button type="button" class="tap btn cs-foot-btn cs-check" id="cs-check" data-testid="check-molecule">Check molecule</button>
              </div>
            </div>
          </div>
        </div>`,
    });

    this._elSvg = this.root?.querySelector?.('#cs-svg') ?? null;
    this._elRounds = this.root?.querySelector?.('#cs-rounds') ?? null;
    this._elMeta = this.root?.querySelector?.('#cs-meta') ?? null;
    this._elShare = this.root?.querySelector?.('#cs-share') ?? null;
    this._elLone = this.root?.querySelector?.('#cs-lone') ?? null;
    this._elFeedback = this.root?.querySelector?.('#cs-feedback') ?? null;
    this._elUndo = this.root?.querySelector?.('#cs-undo') ?? null;
    this._elReset = this.root?.querySelector?.('#cs-reset') ?? null;
    this._elCheck = this.root?.querySelector?.('#cs-check') ?? null;

    this._elRounds?.querySelectorAll?.('.cs-round-btn')?.forEach((btn) => {
      onTap(btn, () => this._selectRound(Number(btn.dataset.round)));
    });
    if (this._elShare) onTap(this._elShare, () => this._onSharePair());
    if (this._elLone) onTap(this._elLone, () => this._onPairLone());
    if (this._elUndo) onTap(this._elUndo, () => this._onUndo());
    if (this._elReset) onTap(this._elReset, () => this._onReset());
    if (this._elCheck) onTap(this._elCheck, () => this._onCheck());

    this._renderAll();
  }

  _curRound() { return ROUNDS[this._roundIdx]; }
  _curState() { return this._rounds[this._roundIdx]; }

  _setMsg(msg, tone = 'neutral') {
    const st = this._curState();
    st.msg = msg;
    st.tone = tone;
  }

  _shake(el) {
    if (!el) return;
    el.classList.remove('cs-shake');
    void el.offsetWidth;
    el.classList.add('cs-shake');
  }

  _selectRound(idx) {
    if (idx < 0 || idx >= ROUNDS.length) return;
    this._cancelFlight();
    this._roundIdx = idx;
    this._renderAll();
  }

  _onSharePair() {
    const round = this._curRound();
    const st = this._curState();
    if (st.passed) return;
    this._moved = true;

    // Guard against over-sharing past target (2 for H, 8 for F)
    if (st.bonds >= 1) {
      const msg = round.id === 'h2'
        ? 'Past target 2 for H \u2014 each hydrogen already counts 2 from one shared pair.'
        : round.id === 'hf'
          ? 'Past target 2 for H and 8 for F \u2014 one shared pair already completes both shells.'
          : 'Past target 8 for F \u2014 each fluorine already counts 8 from one shared pair.';
      this._setMsg(msg, 'bad');
      this._shake(this._elShare);
      // Brief bounce-back flight in gap
      this._launchFlight({
        kind: 'bond',
        bounce: true,
        duration: BOUNCE_MS,
        items: [
          { src: { x: LX + LONE_DIST - 6, y: CY - 16 }, dst: { x: (LX + RX) / 2 - 4, y: CY - 16 } },
          { src: { x: RX - LONE_DIST + 6, y: CY + 16 }, dst: { x: (LX + RX) / 2 + 4, y: CY + 16 } },
        ],
      });
      return;
    }

    const prevCounts = countsFor(round, st);
    st.bonds = 1;
    st.history.push('share');
    const nextCounts = countsFor(round, st);
    this._setMsg(
      round.id === 'h2'
        ? 'One shared pair formed: both H atoms count 2. Press Check molecule.'
        : `One shared pair formed: ${round.left} = ${nextCounts.left}, ${round.right} = ${nextCounts.right}. Now pair outer F dots.`,
      'neutral'
    );
    const mx = (LX + RX) / 2;
    this._launchFlight({
      kind: 'bond',
      duration: FLY_MS,
      hide: { type: 'bond' },
      fromCounts: prevCounts,
      toCounts: nextCounts,
      items: [
        { src: { x: LX + LONE_DIST, y: CY }, dst: { x: mx, y: CY - SPREAD / 2 } },
        { src: { x: RX - LONE_DIST, y: CY }, dst: { x: mx, y: CY + SPREAD / 2 } },
      ],
    });
  }

  _onPairLone() {
    const round = this._curRound();
    const st = this._curState();
    if (st.passed) return;
    this._moved = true;

    const maxSteps = Math.max(round.leftMaxLone, round.rightMaxLone);
    if (maxSteps === 0) {
      this._setMsg('Hydrogen has no non-bonding outer dots to pair into lone pairs.', 'bad');
      this._shake(this._elLone);
      this._renderAll();
      return;
    }
    if (st.loneSteps >= maxSteps) {
      this._setMsg('All non-bonding outer dots on fluorine are already grouped into gold lone pairs.', 'bad');
      this._shake(this._elLone);
      this._renderAll();
      return;
    }

    const stepIdx = st.loneSteps;
    st.loneSteps += 1;
    st.history.push('lone');
    const items = [];
    if (round.leftMaxLone > stepIdx) {
      const dsts = pairDotsAt(LX, CY, LEFT_LONE_ANGS[stepIdx], LONE_DIST, SPREAD);
      items.push({ src: scatterDotAt(LX, CY, LEFT_SCATTER_ANGS[stepIdx * 2]), dst: dsts[0] });
      items.push({ src: scatterDotAt(LX, CY, LEFT_SCATTER_ANGS[stepIdx * 2 + 1]), dst: dsts[1] });
    }
    if (round.rightMaxLone > stepIdx) {
      const dsts = pairDotsAt(RX, CY, RIGHT_LONE_ANGS[stepIdx], LONE_DIST, SPREAD);
      items.push({ src: scatterDotAt(RX, CY, RIGHT_SCATTER_ANGS[stepIdx * 2]), dst: dsts[0] });
      items.push({ src: scatterDotAt(RX, CY, RIGHT_SCATTER_ANGS[stepIdx * 2 + 1]), dst: dsts[1] });
    }

    const remPairs = maxSteps - st.loneSteps;
    this._setMsg(
      remPairs > 0
        ? `Grouped lone pair ${st.loneSteps} of ${maxSteps}. ${remPairs} more to group.`
        : (st.bonds === 1
          ? 'All fluorine lone pairs grouped! Press Check molecule.'
          : 'All fluorine lone pairs grouped! Now press Share pair.'),
      'neutral'
    );

    this._launchFlight({
      kind: 'lone',
      duration: FLY_MS,
      hide: { type: 'lone', stepIdx },
      items,
    });
  }

  _onUndo() {
    const st = this._curState();
    if (st.passed || st.history.length === 0) return;
    this._cancelFlight();
    const last = st.history.pop();
    if (last === 'share') st.bonds = Math.max(0, st.bonds - 1);
    else if (last === 'lone') st.loneSteps = Math.max(0, st.loneSteps - 1);
    this._setMsg('Undid last move.', 'neutral');
    this._renderAll();
  }

  _onReset() {
    const st = this._curState();
    if (st.passed || st.history.length === 0) return;
    this._cancelFlight();
    st.bonds = 0;
    st.loneSteps = 0;
    st.history = [];
    this._setMsg('Reset round to separated atoms.', 'neutral');
    this._renderAll();
  }

  _onCheck() {
    const round = this._curRound();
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
    this._cancelFlight();
    const maxLone = Math.max(round.leftMaxLone, round.rightMaxLone);
    if (st.bonds < 1) {
      this._setMsg(`Share one pair in the gap so ${round.left} reaches ${round.leftTarget} and ${round.right} reaches ${round.rightTarget}.`, 'bad');
      this._shake(this._elCheck);
      this._renderAll();
      return;
    }
    if (st.loneSteps < maxLone) {
      this._setMsg(`Press Pair lone dots (${maxLone - st.loneSteps} left) to group fluorine's outer non-bonding dots into gold lone pairs.`, 'bad');
      this._shake(this._elCheck);
      this._renderAll();
      return;
    }

    st.passed = true;
    this._setMsg(`${round.formula} complete: ${round.left} = ${round.leftTarget}, ${round.right} = ${round.rightTarget}!`, 'good');
    const nowAll = this._rounds.every((r) => r.passed);
    this._renderAll();

    if (nowAll) {
      if (!this._celebrated) {
        this._celebrated = true;
        if (this.root && this._elSvg) burst(this.root, 12, { el: this._elSvg });
      }
      finishGame(this);
    }
  }

  _cancelFlight() {
    if (this._animFrame) {
      cancelAnimationFrame(this._animFrame);
      this._animFrame = 0;
    }
    this._flight = null;
    this._hideLatest = null;
    this._liveCounts = null;
  }

  _launchFlight({ kind, duration = FLY_MS, bounce = false, hide = null, fromCounts = null, toCounts = null, items = [] }) {
    this._cancelFlight();
    if (reducedMotion() || !items.length || typeof requestAnimationFrame !== 'function') {
      this._renderAll();
      return;
    }
    const flightItems = items.map((it, i) => ({
      src: it.src,
      dst: it.dst,
      ctrl: {
        x: (it.src.x + it.dst.x) / 2,
        y: Math.min(it.src.y, it.dst.y) + (i % 2 === 0 ? -16 : 16),
      },
    }));
    this._hideLatest = hide;
    this._liveCounts = fromCounts ? { ...fromCounts } : null;
    this._flight = { t0: null, duration, bounce, kind, fromCounts, toCounts, items: flightItems };
    this._renderAll();

    const tick = (ts) => {
      if (!this.root || !this._flight) {
        this._animFrame = 0;
        return;
      }
      const fl = this._flight;
      if (fl.t0 === null) fl.t0 = ts;
      const raw = Math.min(1, (ts - fl.t0) / Math.max(1, fl.duration));
      const u = fl.bounce ? Math.sin(raw * Math.PI) * 0.72 : easeOutCubic(raw);
      const inv = 1 - u;

      if (fl.fromCounts && fl.toCounts && raw >= 0.72 && this._liveCounts?.left !== fl.toCounts.left) {
        this._liveCounts = { ...fl.toCounts };
        this._renderSvg();
      }

      const layer = this._elSvg?.querySelector?.('#cs-fly-layer');
      if (layer) {
        let html = '';
        for (const it of fl.items) {
          const x = inv * inv * it.src.x + 2 * inv * u * it.ctrl.x + u * u * it.dst.x;
          const y = inv * inv * it.src.y + 2 * inv * u * it.ctrl.y + u * u * it.dst.y;
          html += electronDotSvg(x, y, { kind: fl.kind, r: DOT_R + 0.3, halo: true });
        }
        layer.innerHTML = html;
      }

      if (raw < 1) {
        this._animFrame = requestAnimationFrame(tick);
      } else {
        this._animFrame = 0;
        this._flight = null;
        this._hideLatest = null;
        this._liveCounts = null;
        this._renderAll();
      }
    };
    this._animFrame = requestAnimationFrame(tick);
  }

  _renderSvg() {
    if (!this._elSvg) return;
    const round = this._curRound();
    const st = this._curState();
    const hide = this._hideLatest;
    const cnt = this._liveCounts || countsFor(round, st);
    const parts = [];

    parts.push(depthFieldSvg(SVG_W, SVG_H, { pad: 4, rx: 14 }));

    // Open dashed gap or cyan shared bonding pair
    const bondedVisible = st.bonds >= 1 && hide?.type !== 'bond';
    if (bondedVisible) {
      parts.push(bondingPairSvg(LX, CY, RX, CY, {
        order: 1,
        mode: 'dots',
        dotR: DOT_R + 0.4,
        spread: SPREAD + 1,
        highlight: st.passed,
      }));
    } else {
      const mx = (LX + RX) / 2;
      parts.push(
        `<rect x="${f1(mx - 14)}" y="${f1(CY - 22)}" width="28" height="44" rx="14" `
        + `${fill('color-mix(in oklab, var(--sim-electron) 14%, transparent)', 'stroke:var(--sim-electron);stroke-width:2;stroke-dasharray:4 4')}/>`
      );
    }

    // Unshared facing outer dot on each atom when not yet bonded (NEVER pre-paired in gap!)
    if (st.bonds === 0 && hide?.type !== 'bond') {
      parts.push(electronDotSvg(LX + LONE_DIST, CY, { kind: 'lone', r: DOT_R }));
      parts.push(electronDotSvg(RX - LONE_DIST, CY, { kind: 'lone', r: DOT_R }));
    }

    // Left F outer dots (scattered if ungrouped, crisp gold lone pairs if grouped)
    if (round.leftMaxLone > 0) {
      for (let i = 0; i < round.leftMaxLone; i++) {
        if (i < st.loneSteps) {
          if (hide?.type === 'lone' && hide.stepIdx === i) continue;
          parts.push(lonePairSvg(LX, CY, LEFT_LONE_ANGS[i], LONE_DIST, { r: DOT_R * 0.94, spread: SPREAD }));
        } else {
          const p0 = scatterDotAt(LX, CY, LEFT_SCATTER_ANGS[i * 2]);
          const p1 = scatterDotAt(LX, CY, LEFT_SCATTER_ANGS[i * 2 + 1]);
          parts.push(electronDotSvg(p0.x, p0.y, { kind: 'lone', r: DOT_R * 0.94 }));
          parts.push(electronDotSvg(p1.x, p1.y, { kind: 'lone', r: DOT_R * 0.94 }));
        }
      }
    }

    // Right F outer dots
    if (round.rightMaxLone > 0) {
      for (let i = 0; i < round.rightMaxLone; i++) {
        if (i < st.loneSteps) {
          if (hide?.type === 'lone' && hide.stepIdx === i) continue;
          parts.push(lonePairSvg(RX, CY, RIGHT_LONE_ANGS[i], LONE_DIST, { r: DOT_R * 0.94, spread: SPREAD }));
        } else {
          const p0 = scatterDotAt(RX, CY, RIGHT_SCATTER_ANGS[i * 2]);
          const p1 = scatterDotAt(RX, CY, RIGHT_SCATTER_ANGS[i * 2 + 1]);
          parts.push(electronDotSvg(p0.x, p0.y, { kind: 'lone', r: DOT_R * 0.94 }));
          parts.push(electronDotSvg(p1.x, p1.y, { kind: 'lone', r: DOT_R * 0.94 }));
        }
      }
    }

    // Atom discs
    parts.push(atomDiscSvg(LX, CY, round.left, {
      r: ATOM_R,
      fontSize: 22,
      glow: cnt.left === round.leftTarget ? 'var(--sim-good)' : false,
    }));
    parts.push(atomDiscSvg(RX, CY, round.right, {
      r: ATOM_R,
      fontSize: 22,
      glow: cnt.right === round.rightTarget ? 'var(--sim-good)' : false,
    }));

    // Live count badges (>=18px design font-size!)
    parts.push(countBadgeSvg(LX, 30, `${cnt.left} / ${round.leftTarget}`, {
      prefix: `${round.left}: `,
      status: cnt.left === round.leftTarget ? 'ok' : 'neutral',
      fontSize: 19,
      height: 30,
    }));
    parts.push(countBadgeSvg(RX, 30, `${cnt.right} / ${round.rightTarget}`, {
      prefix: `${round.right}: `,
      status: cnt.right === round.rightTarget ? 'ok' : 'neutral',
      fontSize: 19,
      height: 30,
    }));

    if (st.passed) {
      parts.push(`<rect x="5" y="5" width="${SVG_W - 10}" height="${SVG_H - 10}" rx="13" ${stroke('var(--sim-good)', 3.5)}/>`);
    }

    parts.push('<g id="cs-fly-layer"></g>');
    this._elSvg.innerHTML = parts.join('');
    this._elSvg.setAttribute?.('aria-label', `${round.name}: ${round.left} count ${cnt.left} of ${round.leftTarget}, ${round.right} count ${cnt.right} of ${round.rightTarget}`);
  }

  _renderUi() {
    const round = this._curRound();
    const st = this._curState();
    const allDone = this._rounds.every((r) => r.passed);

    this._elRounds?.querySelectorAll?.('.cs-round-btn')?.forEach((btn) => {
      const idx = Number(btn.dataset.round);
      const passed = this._rounds[idx].passed;
      btn.setAttribute('aria-pressed', idx === this._roundIdx ? 'true' : 'false');
      btn.dataset.passed = passed ? '1' : '0';
      const mark = btn.querySelector('.cs-round-mark');
      if (mark) mark.textContent = passed ? '\u2713' : '';
    });

    if (this._elMeta) {
      this._elMeta.innerHTML = `<span>${esc(round.name)} (${esc(round.formula)})</span><span class="cs-mol-sub">${esc(round.summary)}</span>`;
    }

    if (this._elShare) this._elShare.disabled = st.passed;
    if (this._elLone) this._elLone.disabled = st.passed;
    if (this._elUndo) this._elUndo.disabled = st.passed || st.history.length === 0;
    if (this._elReset) this._elReset.disabled = st.passed || st.history.length === 0;

    if (this._elFeedback) {
      const def = round.id === 'h2'
        ? 'Start from separated H atoms: share one pair so both reach 2.'
        : `Share one pair in the gap and group fluorine's outer dots into gold lone pairs.`;
      this._elFeedback.textContent = st.msg || def;
      this._elFeedback.dataset.tone = st.msg ? st.tone : 'neutral';
    }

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
    this._renderSvg();
    this._renderUi();
  }

  checkObjective() {
    if (!this._moved) return null;
    if (this._rounds.every((r) => r.passed)) return { ok: true };
    const left = ROUNDS.filter((r, i) => !this._rounds[i].passed).map((r) => r.formula).join(', ');
    return { ok: false, hint: `Still to finish: ${left}.` };
  }

  testState() {
    return {
      roundIdx: this._roundIdx,
      roundId: ROUNDS[this._roundIdx].id,
      bonds: this._rounds.map((r) => r.bonds),
      loneSteps: this._rounds.map((r) => r.loneSteps),
      passed: this._rounds.map((r) => r.passed),
      solved: this._rounds.every((r) => r.passed),
      flying: !!this._flight,
    };
  }

  destroy() {
    this._cancelFlight();
    super.destroy();
  }
}
