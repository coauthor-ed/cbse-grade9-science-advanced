// SplitThePairChallengeScene - mini-game@1, sciadv-microscopy L01 (blk-l01-s05).
// GameBoard challenge: pair all six specimens with the least lens power that splits
// two dots at each card's viewing distance (25 cm -> 100 µm limit; 50 cm -> 200 µm limit).
// Neutral pick state before Check (zero brute-force leak), animated two-dot eye view
// (0.4 s fuse/split transition), compact 770x330 desktop + 2x3 portrait grid.
// Tokens only: zero hardcoded colour literals.

import { GameBoard, mountGame, finishGame } from 'simulations/base/kit/GameFrame.js';
import { SIM_FIND_CSS, burst } from 'simulations/base/kit/SimFind.js';
import { esc } from 'simulations/base/SimUi.js';
import { corkHoneycombSvg } from '../shared/SpecimenKit.js';

let INST = 0;

// Verified round keys (limitUm = 100 * distCm / 25; neededM = limitUm / sizeUm):
// 50 µm @ 25 cm -> 2×; 25 µm @ 25 cm -> 4×; 10 µm @ 25 cm -> 10×;
// 2 µm @ 25 cm -> 50×; 25 µm @ 50 cm -> 8×; 1 µm @ 50 cm -> 200×.
const ROUNDS = [
  { key: 'fleck-25', name: 'Pond fleck', sizeUm: 50, distCm: 25, chips: [1, 20, 2, 200], correct: 2, kind: 'debris' },
  { key: 'cork-25', name: 'Cork cell', sizeUm: 25, distCm: 25, chips: [2, 4, 40, 400], correct: 4, kind: 'cork' },
  { key: 'blood-25', name: 'Blood cell', sizeUm: 10, distCm: 25, chips: [10, 2, 100, 1000], correct: 10, kind: 'blood' },
  { key: 'bact-25', name: 'Bacterium', sizeUm: 2, distCm: 25, chips: [5, 500, 50, 5000], correct: 50, kind: 'rod' },
  { key: 'cork-50', name: 'Cork cell', sizeUm: 25, distCm: 50, chips: [8, 4, 80, 800], correct: 8, kind: 'cork' },
  { key: 'bact-50', name: 'Bacterium', sizeUm: 1, distCm: 50, chips: [50, 100, 400, 200], correct: 200, kind: 'rod' },
];

const HINT_WRONG = "Check the flagged cards: pick the least power that lifts each feature to the eye's limit at that card's distance.";

const limitUm = (distCm) => 100 * (distCm / 25);
const reducedMotion = () => !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const easeOutCubic = (u) => 1 - (1 - u) ** 3;

// Every card draws its specimen inside the exact same 34 x 28 box so apparent size never decides.
function specimenGlyph(kind, uid) {
  const ink = 'var(--sim-label-muted)';
  const s6 = 'var(--sim-series-6)';
  const s3 = 'var(--sim-series-3)';
  const s2 = 'var(--sim-series-2)';
  if (kind === 'cork') {
    return corkHoneycombSvg({ size: 30 }).replace(/ck-c/g, `stp-ck-${uid}`);
  }
  if (kind === 'blood') {
    return `<svg viewBox="0 0 36 30" width="34" height="28" aria-hidden="true">
      <circle cx="18" cy="15" r="11" fill="${s6}" fill-opacity="0.72" stroke="var(--sim-label)" stroke-width="1.8"/>
      <circle cx="18" cy="15" r="4.5" fill="var(--sim-bg-surface)" opacity="0.65"/>
    </svg>`;
  }
  if (kind === 'rod') {
    return `<svg viewBox="0 0 36 30" width="34" height="28" aria-hidden="true">
      <rect x="4" y="6" width="22" height="9" rx="4.5" fill="${s3}" fill-opacity="0.72" stroke="var(--sim-label)" stroke-width="1.6"/>
      <rect x="14" y="17" width="17" height="7" rx="3.5" fill="${s3}" fill-opacity="0.52" stroke="var(--sim-label)" stroke-width="1.5"/>
    </svg>`;
  }
  return `<svg viewBox="0 0 36 30" width="34" height="28" aria-hidden="true">
    <circle cx="10" cy="12" r="5" fill="${s2}" fill-opacity="0.75" stroke="${ink}" stroke-width="1.5"/>
    <circle cx="22" cy="19" r="6" fill="${s2}" fill-opacity="0.6" stroke="${ink}" stroke-width="1.5"/>
    <circle cx="28" cy="9" r="3.5" fill="${ink}" opacity="0.65"/>
  </svg>`;
}

// Target geometry for the two dots in the eye-view SVG (center at x=100, y=38).
// Under-powered -> fused into one merged blob (small halfSep + bridge halo);
// At or above needed power -> cleanly split into two distinct dots (same "split" verdict so least power isn't spoiled!).
function eyePoseFor(round, power) {
  if (power == null) {
    return { halfSep: 5.5, rad: 9.5, bridge: 0.55, split: null, blurAlpha: 0.25 };
  }
  const ratio = (round.sizeUm * power) / limitUm(round.distCm);
  if (ratio < 1) {
    // Under-powered: two overlapping dots fused into one soft double-lobe blob.
    const frac = Math.max(0.1, Math.min(0.95, ratio));
    return { halfSep: 3.5 + frac * 4.5, rad: 12.5, bridge: 0.78, split: false, blurAlpha: 0.42 };
  }
  // At or above limit: cleanly split pair! Over-powered separates slightly wider,
  // still reported neutrally as split so learner applies the least-power rule.
  const extra = Math.min(18, Math.log2(ratio) * 6.5);
  return { halfSep: 21 + extra, rad: 10.5, bridge: 0, split: true, blurAlpha: 0 };
}

const CSS = `
.gm.stp {
  background: var(--sim-bg-deep);
  color: var(--sim-label);
  padding: 5px 10px;
  gap: 4px;
  border-radius: var(--sim-radius-lg);
}
.stp-grid {
  flex: 1 1 auto;
  min-height: 0;
  display: grid;
  grid-template-columns: minmax(0, 1.42fr) minmax(0, 1fr);
  gap: 8px;
  align-items: start;
}
.stp-left, .stp-right {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}
.stp-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}
.stp-heading {
  margin: 0;
  font-size: 16px;
  font-weight: 800;
  line-height: 1.2;
  color: var(--sim-label);
}
.stp-count {
  padding: 2px 9px;
  border-radius: var(--sim-radius-pill);
  border: 1.5px solid var(--sim-stroke);
  background: var(--sim-bg-surface);
  font-size: 14px;
  font-weight: 800;
  color: var(--sim-label);
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}
.stp-cards {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 5px;
}
.gm.stp .stp-card {
  min-height: 82px;
  padding: 4px 8px;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: space-between;
  gap: 2px;
  text-align: left;
  font-size: 14px;
  line-height: 1.15;
}
.gm.stp .stp-card[aria-pressed="true"] {
  border-color: var(--sim-accent);
  background: color-mix(in oklab, var(--sim-accent) 18%, var(--sim-bg-surface));
  box-shadow: inset 0 0 0 1px var(--sim-accent);
}
.gm.stp .stp-card--ok {
  border-color: var(--sim-good);
  background: color-mix(in oklab, var(--sim-good) 14%, var(--sim-bg-surface));
}
.gm.stp .stp-card--wrong {
  border-color: var(--sim-error);
  background: color-mix(in oklab, var(--sim-error) 14%, var(--sim-bg-surface));
}
.stp-card-top {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 4px;
}
.stp-glyph {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 28px;
  flex: 0 0 auto;
}
.stp-glyph svg {
  display: block;
  width: 30px;
  height: 28px;
}
.stp-pick {
  padding: 2px 6px;
  border-radius: var(--sim-radius-pill);
  border: 1.5px solid var(--sim-stroke);
  background: var(--sim-bg-cell);
  color: var(--sim-label-muted);
  font-size: 14px;
  font-weight: 800;
  line-height: 1.1;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}
.stp-pick--set {
  border-color: var(--sim-accent);
  color: var(--sim-label);
}
.stp-pick--ok {
  border-color: var(--sim-good);
  background: color-mix(in oklab, var(--sim-good) 20%, var(--sim-bg-surface));
  color: var(--sim-label);
}
.stp-pick--wrong {
  border-color: var(--sim-error);
  background: color-mix(in oklab, var(--sim-error) 18%, var(--sim-bg-surface));
  color: var(--sim-label);
}
.stp-name {
  font-size: 14px;
  font-weight: 800;
  color: var(--sim-label);
}
.stp-spec {
  font-size: 14px;
  font-weight: 600;
  color: var(--sim-label-muted);
  font-variant-numeric: tabular-nums;
}
.stp-note {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
  color: var(--sim-label-muted);
  line-height: 1.2;
}

.stp-panel {
  background: var(--sim-bg-surface);
  border: var(--sim-border);
  border-radius: var(--sim-radius-md);
  padding: 4px 8px;
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.stp-panel-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}
.stp-panel-title {
  margin: 0;
  font-size: 14px;
  font-weight: 800;
  color: var(--sim-label);
}
.stp-dist {
  padding: 1px 8px;
  border-radius: var(--sim-radius-pill);
  background: var(--sim-bg-cell);
  border: 1.5px solid var(--sim-stroke);
  font-size: 14px;
  font-weight: 800;
  color: var(--sim-label);
  white-space: nowrap;
}
.stp-eye-svg {
  display: block;
  width: 100%;
  height: 54px;
}
.stp-eye-cap {
  margin: 0;
  text-align: center;
  font-size: 14px;
  font-weight: 700;
  color: var(--sim-label);
  line-height: 1.2;
}
.stp-chips {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 5px;
}
.gm.stp .stp-chip {
  min-height: 44px;
  padding: 4px 4px;
  font-size: 14px;
  font-weight: 800;
  text-align: center;
  font-variant-numeric: tabular-nums;
}
.gm.stp .stp-chip[aria-pressed="true"] {
  border-color: var(--sim-accent);
  background: color-mix(in oklab, var(--sim-accent) 22%, var(--sim-bg-surface));
  color: var(--sim-label);
  box-shadow: inset 0 0 0 1px var(--sim-accent);
}
.stp-actions {
  display: flex;
  align-items: center;
  gap: 6px;
}
.stp-fb {
  flex: 1 1 0;
  min-height: 44px;
  margin: 0;
  padding: 5px 8px;
  border-radius: var(--sim-radius-sm);
  border: 1.5px solid var(--sim-stroke);
  background: var(--sim-bg-surface);
  font-size: 14px;
  font-weight: 700;
  line-height: 1.18;
  color: var(--sim-label-muted);
  display: flex;
  align-items: center;
}
.stp-fb--ok {
  border-color: var(--sim-good);
  background: color-mix(in oklab, var(--sim-good) 14%, var(--sim-bg-surface));
  color: var(--sim-label);
}
.stp-fb--bad {
  border-color: var(--sim-error);
  background: color-mix(in oklab, var(--sim-error) 12%, var(--sim-bg-surface));
  color: var(--sim-label);
}
.gm.stp .stp-check {
  flex: 0 0 auto;
  min-height: 44px;
  min-width: 84px;
  padding: 4px 14px;
  background: var(--sim-accent);
  color: var(--sim-ink-on-accent, var(--sim-bg-deep));
  border-color: var(--sim-accent);
  font-size: 15px;
  font-weight: 800;
}

.sim-dom-root--portrait .gm.stp {
  padding: 4px;
  gap: 4px;
}
.sim-dom-root--portrait .stp-grid {
  grid-template-columns: minmax(0, 1fr);
  gap: 4px;
}
.sim-dom-root--portrait .stp-left,
.sim-dom-root--portrait .stp-right {
  gap: 4px;
}
.sim-dom-root--portrait .stp-cards {
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 4px;
}
.sim-dom-root--portrait .gm.stp .stp-card {
  min-height: 58px;
  padding: 3px 6px;
  gap: 1px;
}
.sim-dom-root--portrait .stp-glyph,
.sim-dom-root--portrait .stp-glyph svg {
  width: 22px;
  height: 20px;
}
.sim-dom-root--portrait .stp-panel {
  padding: 4px 6px;
  gap: 2px;
}
.sim-dom-root--portrait .stp-eye-svg {
  height: 46px;
}
.sim-dom-root--portrait .stp-fb {
  min-height: 49px;
  padding: 3px 6px;
}
.sim-dom-root--portrait .gm.stp .stp-chip,
.sim-dom-root--portrait .gm.stp .stp-check {
  min-height: 49px;
}
`;

export class SplitThePairChallengeScene extends GameBoard {
  static WIDTH = 1020;
  static HEIGHT = 262;
  static PORTRAIT_WIDTH = 340;
  static PORTRAIT_HEIGHT = 492;
  static CONTINUOUS = false;
  static ARIA_LABEL = 'Split the pair challenge: pair all six specimens with the least lens power that splits the pair of dots at each viewing distance (25 cm or 50 cm), then press Check.';
  static OBJECTIVE = {
    prompt: {
      en: "Pair all six specimens with the least lens power that splits each pair of dots at the card's viewing distance (25 cm or 50 cm).",
    },
  };

  async setup() {
    this._uid = ++INST;
    this._animFrame = 0;
    this._resetState();
    await super.setup();

    mountGame(this, {
      check: false,
      mascot: false,
      css: SIM_FIND_CSS + CSS,
      html: '<div class="gm stp"><div class="stp-grid" data-stp="grid"></div></div>',
    });

    this.root.addEventListener('click', (ev) => {
      const btn = ev.target?.closest?.('[data-act]');
      if (!btn || btn.disabled) return;
      this._onAction(btn.dataset.act, btn.dataset.val);
    });

    this._paint();
  }

  _resetState() {
    this._pairs = ROUNDS.map(() => null);
    this._checked = ROUNDS.map(() => null); // null | true | false (populated ONLY after pressing Check!)
    this._sel = 0; // opens ready on card 1 (no empty board)
    this._fb = { ok: null, text: 'Pick the least power for all 6 cards, then press Check.' };
    this._celebrated = false;
    this._eyePose = eyePoseFor(ROUNDS[0], null);
  }

  checkObjective() {
    if (this._pairs.some((p) => p === null)) return null;
    const allRight = ROUNDS.every((r, i) => this._pairs[i] === r.correct);
    if (allRight) return { ok: true };
    return { ok: false, hint: HINT_WRONG };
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
      paired: this._pairs.filter((p) => p !== null).length,
      picks: this._pairs.slice(),
      checked: this._checked.slice(),
      ok: this.checkObjective()?.ok ?? null,
      solved: this.solved,
    };
  }

  _onAction(act, val) {
    if (act === 'card') {
      const idx = Number(val);
      if (!Number.isInteger(idx) || idx < 0 || idx >= ROUNDS.length) return;
      const prevPose = { ...this._eyePose };
      this._sel = idx;
      const targetPose = eyePoseFor(ROUNDS[idx], this._pairs[idx]);
      this._paint();
      this._animateEye(prevPose, targetPose);
      return;
    }

    if (act === 'power') {
      const p = Number(val);
      if (!Number.isFinite(p)) return;
      const prevPose = { ...this._eyePose };
      this._pairs[this._sel] = p;
      // Neutral selection ONLY before Check — clear any prior Check flag on this card.
      this._checked[this._sel] = null;
      const pickedCount = this._pairs.filter((q) => q !== null).length;
      this._fb = pickedCount === ROUNDS.length
        ? { ok: null, text: `Picked ${p}× — all 6 paired. Press Check.` }
        : { ok: null, text: `Picked ${p}× for ${ROUNDS[this._sel].name}. (${pickedCount} of 6 paired)` };
      const targetPose = eyePoseFor(ROUNDS[this._sel], p);
      this._paint();
      this._animateEye(prevPose, targetPose);
      return;
    }

    if (act === 'check') {
      this._doCheck();
    }
  }

  _doCheck() {
    const pickedCount = this._pairs.filter((p) => p !== null).length;
    if (pickedCount < ROUNDS.length) {
      const firstEmpty = this._pairs.findIndex((p) => p === null);
      if (firstEmpty >= 0) {
        const prevPose = { ...this._eyePose };
        this._sel = firstEmpty;
        this._eyePose = eyePoseFor(ROUNDS[firstEmpty], null);
        this._fb = { ok: false, text: `Pair all 6 cards first (${pickedCount} of 6 picked).` };
        this._paint();
        this._animateEye(prevPose, this._eyePose);
      }
      return;
    }

    let wrongCount = 0;
    let firstWrong = -1;
    for (let i = 0; i < ROUNDS.length; i++) {
      const isRight = this._pairs[i] === ROUNDS[i].correct;
      this._checked[i] = isRight;
      if (!isRight) {
        wrongCount++;
        if (firstWrong < 0) firstWrong = i;
      }
    }

    if (wrongCount === 0) {
      this._fb = { ok: true, text: 'All 6 pairs match the least power — solved!' };
      this._paint();
      if (!this._celebrated) {
        this._celebrated = true;
        const anchor = this.root?.querySelector?.('[data-stp="fb"]');
        if (anchor) burst(this.root, 20, anchor);
      }
      finishGame(this);
    } else {
      const prevPose = { ...this._eyePose };
      this._sel = firstWrong;
      const targetPose = eyePoseFor(ROUNDS[firstWrong], this._pairs[firstWrong]);
      this._fb = {
        ok: false,
        text: `${wrongCount === 1 ? '1 card needs' : `${wrongCount} cards need`} retry — use the least power for each distance.`,
      };
      this._paint();
      this._animateEye(prevPose, targetPose);
      this.requestCheck?.();
    }
  }

  _cancelAnim() {
    if (this._animFrame && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(this._animFrame);
      this._animFrame = 0;
    }
  }

  _animateEye(fromPose, toPose) {
    this._cancelAnim();
    if (reducedMotion() || typeof requestAnimationFrame !== 'function') {
      this._eyePose = { ...toPose };
      this._applyEyePose(this._eyePose);
      return;
    }
    const dur = 400;
    let t0 = null;
    const tick = (ts) => {
      if (!this.root) { this._animFrame = 0; return; }
      if (t0 === null) t0 = ts;
      const u = Math.min(1, (ts - t0) / dur);
      const k = easeOutCubic(u);
      const cur = {
        halfSep: fromPose.halfSep + (toPose.halfSep - fromPose.halfSep) * k,
        rad: fromPose.rad + (toPose.rad - fromPose.rad) * k,
        bridge: fromPose.bridge + (toPose.bridge - fromPose.bridge) * k,
        blurAlpha: fromPose.blurAlpha + (toPose.blurAlpha - fromPose.blurAlpha) * k,
        split: toPose.split,
      };
      this._eyePose = cur;
      this._applyEyePose(cur);
      if (u < 1) {
        this._animFrame = requestAnimationFrame(tick);
      } else {
        this._animFrame = 0;
        this._eyePose = { ...toPose };
        this._applyEyePose(this._eyePose);
      }
    };
    this._animFrame = requestAnimationFrame(tick);
  }

  _applyEyePose(pose) {
    const d1 = this.root?.querySelector?.('[data-eye="dot1"]');
    const d2 = this.root?.querySelector?.('[data-eye="dot2"]');
    const halo1 = this.root?.querySelector?.('[data-eye="halo1"]');
    const halo2 = this.root?.querySelector?.('[data-eye="halo2"]');
    const bridge = this.root?.querySelector?.('[data-eye="bridge"]');
    if (!d1 || !d2) return;
    const cx = 100;
    const x1 = (cx - pose.halfSep).toFixed(2);
    const x2 = (cx + pose.halfSep).toFixed(2);
    const r = pose.rad.toFixed(2);
    const hr = (pose.rad + 5).toFixed(2);
    d1.setAttribute('cx', x1);
    d1.setAttribute('r', r);
    d2.setAttribute('cx', x2);
    d2.setAttribute('r', r);
    if (halo1 && halo2) {
      halo1.setAttribute('cx', x1);
      halo1.setAttribute('r', hr);
      halo1.setAttribute('opacity', pose.blurAlpha.toFixed(2));
      halo2.setAttribute('cx', x2);
      halo2.setAttribute('r', hr);
      halo2.setAttribute('opacity', pose.blurAlpha.toFixed(2));
    }
    if (bridge) {
      const bw = Math.max(4, pose.halfSep * 2 + pose.rad * 1.4);
      bridge.setAttribute('x', (cx - bw / 2).toFixed(2));
      bridge.setAttribute('width', bw.toFixed(2));
      bridge.setAttribute('opacity', pose.bridge.toFixed(2));
    }
  }

  _paint() {
    const grid = this.root?.querySelector?.('[data-stp="grid"]');
    if (!grid) return;
    const picked = this._pairs.filter((p) => p !== null).length;
    const curRound = ROUNDS[this._sel];
    const curPick = this._pairs[this._sel];
    const curPose = this._eyePose;

    const cardsHtml = ROUNDS.map((r, i) => {
      const p = this._pairs[i];
      const chk = this._checked[i];
      const stateCls = chk === true ? ' stp-card--ok' : chk === false ? ' stp-card--wrong' : '';
      let badgeCls = 'stp-pick';
      let badgeTxt = '—';
      if (p !== null) {
        if (chk === true) {
          badgeCls = 'stp-pick stp-pick--ok';
          badgeTxt = `✓ ${p}×`;
        } else if (chk === false) {
          badgeCls = 'stp-pick stp-pick--wrong';
          badgeTxt = `Retry`;
        } else {
          badgeCls = 'stp-pick stp-pick--set';
          badgeTxt = `${p}×`;
        }
      }
      return `<button type="button" class="tap btn stp-card${stateCls}" data-act="card" data-val="${i}" data-card="${r.key}" aria-pressed="${this._sel === i ? 'true' : 'false'}">
        <span class="stp-card-top">
          <span class="stp-glyph" aria-hidden="true">${specimenGlyph(r.kind, `${this._uid}-${i}`)}</span>
          <span class="${badgeCls}">${badgeTxt}</span>
        </span>
        <span class="stp-name">${esc(r.name)}</span>
        <span class="stp-spec">${r.sizeUm} µm · ${r.distCm} cm</span>
      </button>`;
    }).join('');

    const chipsHtml = curRound.chips.map((p) => `<button type="button" class="tap btn stp-chip" data-act="power" data-val="${p}" data-power="${p}" aria-pressed="${curPick === p ? 'true' : 'false'}">${p}×</button>`).join('');

    let eyeCap = 'Pick a power chip to test the pair';
    if (curPick !== null) {
      const ratio = (curRound.sizeUm * curPick) / limitUm(curRound.distCm);
      eyeCap = ratio < 1
        ? `Picked ${curPick}× · Merged blob (not split)`
        : `Picked ${curPick}× · Two dots split cleanly`;
    }

    const fbCls = this._fb.ok === true ? ' stp-fb--ok' : this._fb.ok === false ? ' stp-fb--bad' : '';

    grid.innerHTML = `<div class="stp-left">
        <div class="stp-head">
          <h3 class="stp-heading">Split the pair</h3>
          <span class="stp-count">${picked} / ${ROUNDS.length} picked</span>
        </div>
        <div class="stp-cards">${cardsHtml}</div>
        <p class="stp-note">All pictures same size — read µm and cm on each card.</p>
      </div>
      <div class="stp-right">
        <div class="stp-panel">
          <div class="stp-panel-top">
            <h4 class="stp-panel-title">Eye view · ${esc(curRound.name)}</h4>
            <span class="stp-dist">${curRound.sizeUm} µm · ${curRound.distCm} cm</span>
          </div>
          ${this._eyeSvgHtml(curPose)}
          <p class="stp-eye-cap">${esc(eyeCap)}</p>
        </div>
        <div class="stp-panel">
          <p class="stp-panel-title">Least power to split this pair:</p>
          <div class="stp-chips">${chipsHtml}</div>
        </div>
        <div class="stp-actions">
          <p class="stp-fb${fbCls}" data-stp="fb" aria-live="polite">${esc(this._fb.text)}</p>
          <button type="button" class="tap btn stp-check" data-act="check" data-check="1">Check</button>
        </div>
      </div>`;
  }

  _eyeSvgHtml(pose) {
    const cx = 100;
    const cy = 38;
    const x1 = (cx - pose.halfSep).toFixed(2);
    const x2 = (cx + pose.halfSep).toFixed(2);
    const r = pose.rad.toFixed(2);
    const hr = (pose.rad + 5).toFixed(2);
    const bw = Math.max(4, pose.halfSep * 2 + pose.rad * 1.4).toFixed(2);
    const bx = (cx - Number(bw) / 2).toFixed(2);
    return `<svg class="stp-eye-svg" viewBox="0 0 200 76" role="img" aria-label="Eye view showing two dots that merge when under-powered or split when resolved">
      <rect x="6" y="4" width="188" height="68" rx="34" fill="var(--sim-bg-cell)" stroke="var(--sim-stroke)" stroke-width="2.2"/>
      <line x1="22" y1="${cy}" x2="178" y2="${cy}" stroke="var(--sim-stroke)" stroke-width="1.2" stroke-dasharray="4 4" opacity="0.5"/>
      <circle data-eye="halo1" cx="${x1}" cy="${cy}" r="${hr}" fill="var(--sim-accent)" opacity="${pose.blurAlpha.toFixed(2)}"/>
      <circle data-eye="halo2" cx="${x2}" cy="${cy}" r="${hr}" fill="var(--sim-accent)" opacity="${pose.blurAlpha.toFixed(2)}"/>
      <rect data-eye="bridge" x="${bx}" y="${cy - 11}" width="${bw}" height="22" rx="11" fill="var(--sim-accent)" opacity="${pose.bridge.toFixed(2)}"/>
      <circle data-eye="dot1" cx="${x1}" cy="${cy}" r="${r}" fill="var(--sim-accent)" stroke="var(--sim-bg-surface)" stroke-width="2"/>
      <circle data-eye="dot2" cx="${x2}" cy="${cy}" r="${r}" fill="var(--sim-accent)" stroke="var(--sim-bg-surface)" stroke-width="2"/>
    </svg>`;
  }

  destroy() {
    this._cancelAnim();
    super.destroy();
  }
}
