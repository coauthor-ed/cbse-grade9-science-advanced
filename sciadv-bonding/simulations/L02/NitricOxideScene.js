/**
 * NitricOxideScene - Clean 11-electron budget build of nitric oxide (NO)
 * (sciadv-bonding L02, blk-l02-s04, 3 beats; SEEKABLE companion on q-l02-seq01).
 *
 * Beat 0: N (empty, 0) and O (empty, 0) above the 11-electron budget tray (5 N + 6 O = 11).
 *         Animates 5 dots from N side + 6 dots from O side gathering smoothly into the tray.
 * Beat 1: Animates 4 dots flying from the pool into the N=O double bond (2 cyan shared pairs);
 *         pool drains 11 -> 7, badges tick N: 0 -> 4 and O: 0 -> 4.
 * Beat 2: Animates 4 gold dots to O (2 lone pairs, pool 7 -> 3, O: 4 -> 8), then 2 gold dots
 *         to N (1 lone pair, pool 3 -> 1, N: 4 -> 6), then 1 pulsing rose dot to N's unpaired
 *         slot (pool 1 -> 0, N: 6 -> 7).
 *
 * SEEKABLE contract: static SEEKABLE = true; narrationSeek(beat) and onBeatChange(beat) NEVER
 * clamp hostRole === 'setup' to beat 0 so q-l02-seq01 cardBeat 0, 1, 2 seek cleanly.
 */
import { SvgScene, stroke } from 'simulations/base/kit/SimSvg.js';
import { reducedMotion } from 'simulations/base/kit/SimAnim.js';
import { na } from 'simulations/base/kit/SimNarration.js';
import {
  BOND_CSS,
  depthFieldSvg,
  atomDiscSvg,
  bondingPairSvg,
  lonePairSvg,
  unpairedDotSvg,
  emptySeatSvg,
  countBadgeSvg,
  liveElectron,
} from '../shared/BondingAtoms.js';
import { budgetCounterSvg, budgetDrainValue } from '../shared/BudgetCounter.js';
import { wireNarrationFocus } from '../shared/QuillHost.js';

const MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
];

const DUR = [1.25, 1.25, 2.25];
const f1 = (v) => Number(v).toFixed(1);
const clamp01 = (v) => (v <= 0 ? 0 : v >= 1 ? 1 : v);
const easeOut = (u) => 1 - (1 - clamp01(u)) ** 3;

function lerpPt(a, b, u, arc = 0) {
  const e = easeOut(u);
  const lift = arc * 4 * e * (1 - e);
  return { x: a.x + (b.x - a.x) * e, y: a.y + (b.y - a.y) * e - lift };
}

export class NitricOxideScene extends SvgScene {
  static CONTINUOUS = false;
  static SEEKABLE = true;
  static BEAT_STEP_MAP = MAP;
  static CONTROLS = [];
  static WIDTH = 660;
  static HEIGHT = 444;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 510;
  static ARIA_LABEL = 'Lewis dot build of nitric oxide (NO): nitrogen brings 5 outer electrons and oxygen brings 6 into an 11-electron budget; 4 form a double bond, 4 form two lone pairs on oxygen, 2 form a lone pair on nitrogen, and 1 stays unpaired on nitrogen (N counts 7, O counts 8).';

  _stage = 0;
  _animating = false;
  _animDur = 1.25;
  _focusCss = '';
  _btnStep = null;
  _btnReplay = null;

  stageHeight(st) {
    return st.portrait ? 402 : 354;
  }

  async setup() {
    this._focusCss = wireNarrationFocus(
      this,
      ['n-atom', 'o-atom', 'no-pool', 'no-bond', 'odd-dot'],
      '[data-narr]',
    );
    await super.setup();
    const bar = document.createElement('div');
    bar.className = 'no-bar';
    bar.innerHTML = ''
      + '<button type="button" class="no-btn no-btn--primary" data-act="step">Next step</button>'
      + '<button type="button" class="no-btn" data-act="replay">Replay</button>';
    this.root.appendChild(bar);
    this._btnStep = bar.querySelector('[data-act="step"]');
    this._btnReplay = bar.querySelector('[data-act="replay"]');
    bar.addEventListener('click', (e) => {
      const btn = e.target?.closest?.('[data-act]');
      if (!btn) return;
      if (btn.dataset.act === 'step') this._advanceStage();
      else if (btn.dataset.act === 'replay') this._replayStage();
    });
    this._syncButtons();
  }

  onBeatChange(beat, count) {
    // Map setup cold-start sentinel MAX_SAFE_INTEGER to beat 0; NEVER clamp hostRole === 'setup' beats 0..2.
    const safeBeat = (Number.isFinite(beat) && beat >= 0 && beat < 1000) ? Math.trunc(beat) : 0;
    const clamped = Math.max(0, Math.min(2, safeBeat));
    super.onBeatChange(clamped, count ?? 3);
  }

  narrationSeek(beat) {
    const num = Number(beat);
    const b = Math.max(0, Math.min(2, Number.isFinite(num) ? Math.trunc(num) : 0));
    this.onBeatChange(b, 3);
  }

  seek(beat, _ms) {
    this.narrationSeek(beat);
  }

  enter(stepIdx) {
    const s = Math.max(0, Math.min(2, stepIdx | 0));
    this._stage = s;
    this._startMotion(s);
    this._syncButtons();
  }

  _startMotion(stageIdx) {
    this._animDur = DUR[stageIdx] ?? 1.25;
    if (reducedMotion()) {
      this._animating = false;
      return;
    }
    this._animating = true;
    this.clockReset();
    this.play(this._animDur + 0.08);
  }

  _advanceStage() {
    this._stage = (this._stage + 1) % 3;
    this._startMotion(this._stage);
    this._syncButtons();
    this.repaint();
    if (this._animating) this.play(this._animDur + 0.08);
  }

  _replayStage() {
    this._startMotion(this._stage);
    this._syncButtons();
    this.repaint();
    if (this._animating) this.play(this._animDur + 0.08);
  }

  _syncButtons() {
    if (!this._btnStep) return;
    const labels = ['Place double bond', 'Place lone pairs & odd dot', 'Start over (11 budget)'];
    this._btnStep.textContent = labels[this._stage] ?? 'Next step';
  }

  geo(st) {
    const P = st.portrait;
    const W = st.W;
    const H = st.H;
    const cy = P ? 128 : 116;
    const nx = P ? Math.round(W * 0.30) : Math.round(W * 0.31);
    const ox = P ? Math.round(W * 0.70) : Math.round(W * 0.69);
    const R = P ? 26 : 31;
    const loneDist = R + (P ? 18 : 20);
    const dotR = P ? 5.6 : 6.4;
    const spread = P ? 13.5 : 15;
    const pairGap = P ? 18 : 23;
    const midX = (nx + ox) / 2;

    const badgeY = cy + R + (P ? 28 : 30);
    const poolW = P ? Math.min(W - 36, 304) : 332;
    const poolX = (W - poolW) / 2;
    const poolY = P ? 266 : 226;

    // Exact bond-slot coordinates (matching bondingPairSvg order=2)
    const bondPts = [
      { x: midX - pairGap / 2, y: cy - spread / 2 },
      { x: midX - pairGap / 2, y: cy + spread / 2 },
      { x: midX + pairGap / 2, y: cy - spread / 2 },
      { x: midX + pairGap / 2, y: cy + spread / 2 },
    ];
    // O lone pairs: top and right
    const oTop = { x: ox, y: cy - loneDist };
    const oRight = { x: ox + loneDist, y: cy };
    const oLonePts = [
      { x: oTop.x - spread / 2, y: oTop.y },
      { x: oTop.x + spread / 2, y: oTop.y },
      { x: oRight.x, y: oRight.y - spread / 2 },
      { x: oRight.x, y: oRight.y + spread / 2 },
    ];
    // N lone pair: top; N odd dot: left
    const nTop = { x: nx, y: cy - loneDist };
    const nLonePts = [
      { x: nTop.x - spread / 2, y: nTop.y },
      { x: nTop.x + spread / 2, y: nTop.y },
    ];
    const oddPt = { x: nx - loneDist, y: cy };

    // Starting supply positions for beat 0 gather animation (5 around N, 6 around O)
    const nGather = [];
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI * 0.85 + (i / 4) * Math.PI * 1.1;
      nGather.push({ x: nx + Math.cos(a) * (R + 18), y: cy + Math.sin(a) * (R + 18) });
    }
    const oGather = [];
    for (let i = 0; i < 6; i++) {
      const a = -Math.PI * 0.7 + (i / 5) * Math.PI * 1.3;
      oGather.push({ x: ox + Math.cos(a) * (R + 18), y: cy + Math.sin(a) * (R + 18) });
    }

    // Budget tray pip targets (11 individual pips)
    const pipGap = Math.min(14, (poolW - 28) / 11);
    const pipStartX = poolX + 14 + 5.4;
    const pipY = poolY + 56;
    const poolPips = [];
    for (let i = 0; i < 11; i++) {
      poolPips.push({ x: pipStartX + i * pipGap, y: pipY });
    }

    return {
      P, W, H, cy, nx, ox, R, loneDist, dotR, spread, pairGap, midX,
      badgeY, poolW, poolX, poolY,
      bondPts, oLonePts, nLonePts, oddPt, nGather, oGather, poolPips,
    };
  }

  _buildStageSvg(g, state) {
    const parts = [];
    parts.push(depthFieldSvg(g.W, g.H, { pad: 6, rx: 18 }));

    // Top-of-stage compact stage tag (short label, never repeating slide prose)
    const stageTags = [
      'Step 1 of 3: pool 11 outer electrons',
      'Step 2 of 3: double bond takes 4',
      'Step 3 of 3: lone pairs & 1 unpaired dot',
    ];
    parts.push(
      `<text x="${f1(g.W / 2)}" y="${f1(g.P ? 30 : 28)}" text-anchor="middle" `
      + `style="font-family:var(--sim-font);font-weight:800;font-size:${g.P ? 15 : 16}px;fill:var(--sim-label-muted)">`
      + `${stageTags[this._stage]}</text>`
    );

    // Between-atom bond zone (data-narr="no-bond")
    const bondInner = [];
    if (state.bondPlaced) {
      bondInner.push(bondingPairSvg(g.nx, g.cy, g.ox, g.cy, {
        order: 2,
        mode: 'dots',
        dotR: g.dotR,
        spread: g.spread,
        pairGap: g.pairGap,
        progress: 1,
        highlight: this._stage === 1,
      }));
    } else {
      // Dashed double-bond seat outline
      const bw = g.pairGap + g.dotR * 3.4;
      const bh = g.spread + g.dotR * 3.2;
      bondInner.push(
        `<rect x="${f1(g.midX - bw / 2)}" y="${f1(g.cy - bh / 2)}" width="${f1(bw)}" height="${f1(bh)}" rx="${f1(bh / 2)}" `
        + `${stroke('var(--sim-stroke)', 2, 'stroke-dasharray:5 4;opacity:0.65')}/>`
      );
      for (const pt of g.bondPts) {
        bondInner.push(emptySeatSvg(pt.x, pt.y, { count: 1, r: g.dotR * 0.88, color: 'var(--sim-stroke)' }));
      }
    }
    parts.push(`<g${na('no-bond')}>${bondInner.join('')}</g>`);

    // Odd-dot group (data-narr="odd-dot") — visible rose pulsing dot once placed, subtle dashed seat before
    const oddInner = [];
    if (state.oddPlaced) {
      oddInner.push(unpairedDotSvg(g.nx, g.cy, 'left', g.loneDist, { r: g.dotR + 0.5, pulse: true }));
    } else {
      oddInner.push(emptySeatSvg(g.oddPt.x, g.oddPt.y, {
        count: 1,
        r: g.dotR * 0.9,
        color: this._stage === 2 ? 'var(--sim-annot)' : 'var(--sim-stroke)',
      }));
    }
    parts.push(`<g${na('odd-dot')}>${oddInner.join('')}</g>`);

    // Nitrogen group (data-narr="n-atom")
    const nStatus = state.nCount === 7 ? 'odd' : 'neutral';
    const nInner = [];
    if (state.nLonePlaced) {
      nInner.push(lonePairSvg(g.nx, g.cy, 'top', g.loneDist, { spread: g.spread, r: g.dotR - 0.3 }));
    }
    nInner.push(atomDiscSvg(g.nx, g.cy, 'N', { r: g.R, fontSize: g.P ? 28 : 34 }));
    nInner.push(countBadgeSvg(g.nx, g.badgeY, state.nCount, {
      prefix: 'N: ',
      status: nStatus,
      fontSize: g.P ? 16 : 18,
      width: g.P ? 76 : 86,
      height: 34,
    }));
    parts.push(`<g${na('n-atom')}>${nInner.join('')}</g>`);

    // Oxygen group (data-narr="o-atom")
    const oStatus = state.oCount === 8 ? 'ok' : 'neutral';
    const oInner = [];
    if (state.oLonePlaced) {
      oInner.push(lonePairSvg(g.ox, g.cy, 'top', g.loneDist, { spread: g.spread, r: g.dotR - 0.3 }));
      oInner.push(lonePairSvg(g.ox, g.cy, 'right', g.loneDist, { spread: g.spread, r: g.dotR - 0.3 }));
    }
    oInner.push(atomDiscSvg(g.ox, g.cy, 'O', { r: g.R, fontSize: g.P ? 28 : 34 }));
    oInner.push(countBadgeSvg(g.ox, g.badgeY, state.oCount, {
      prefix: 'O: ',
      status: oStatus,
      fontSize: g.P ? 16 : 18,
      width: g.P ? 76 : 86,
      height: 34,
    }));
    parts.push(`<g${na('o-atom')}>${oInner.join('')}</g>`);

    // Budget pool (data-narr="no-pool")
    const pool = budgetCounterSvg(g.poolX, g.poolY, {
      total: 11,
      remaining: state.poolRemaining,
      width: g.poolW,
      title: 'Electron budget',
      formula: '5 N + 6 O = 11',
      accent: this._stage === 0,
      narr: 'no-pool',
    });
    parts.push(pool.svg);

    return parts.join('');
  }

  _settledState(stageIdx) {
    if (stageIdx === 0) {
      return { bondPlaced: false, oLonePlaced: false, nLonePlaced: false, oddPlaced: false, poolRemaining: 11, nCount: 0, oCount: 0 };
    }
    if (stageIdx === 1) {
      return { bondPlaced: true, oLonePlaced: false, nLonePlaced: false, oddPlaced: false, poolRemaining: 7, nCount: 4, oCount: 4 };
    }
    return { bondPlaced: true, oLonePlaced: true, nLonePlaced: true, oddPlaced: true, poolRemaining: 0, nCount: 7, oCount: 8 };
  }

  _startState(stageIdx) {
    if (stageIdx === 0) {
      return { bondPlaced: false, oLonePlaced: false, nLonePlaced: false, oddPlaced: false, poolRemaining: 0, nCount: 0, oCount: 0 };
    }
    if (stageIdx === 1) {
      return { bondPlaced: false, oLonePlaced: false, nLonePlaced: false, oddPlaced: false, poolRemaining: 11, nCount: 0, oCount: 0 };
    }
    return { bondPlaced: true, oLonePlaced: false, nLonePlaced: false, oddPlaced: false, poolRemaining: 7, nCount: 4, oCount: 4 };
  }

  paint(st) {
    const g = this.geo(st);
    const state = this._animating ? this._startState(this._stage) : this._settledState(this._stage);
    const svg = this._buildStageSvg(g, state);
    return { svg };
  }

  animate(st, t) {
    if (!this._animating) return;
    const live = this.live;
    if (live.skipping || t >= this._animDur) {
      this._animating = false;
      live.reset();
      this.repaint();
      return;
    }

    const g = this.geo(st);
    const stage = this._stage;

    if (stage === 0) {
      // Beat 0: 5 dots from N side + 6 dots from O side gather smoothly into the 11-dot budget tray
      const allSrc = [...g.nGather, ...g.oGather];
      let arrived = 0;
      for (let i = 0; i < 11; i++) {
        const delay = i * 0.045;
        const u = clamp01((t - delay) / 0.68);
        if (u >= 0.92) arrived++;
        const pos = lerpPt(allSrc[i], g.poolPips[i], u, 28);
        liveElectron(live, `g-${i}`, pos.x, pos.y, {
          kind: i === 10 ? 'unpaired' : 'bond',
          r: g.dotR * 0.88,
          alpha: u >= 0.99 ? 0 : 1,
        });
      }
      const ov = live.shape('ov-pool', 'g');
      ov.innerHTML = budgetCounterSvg(g.poolX, g.poolY, {
        total: 11,
        remaining: arrived,
        width: g.poolW,
        title: 'Electron budget',
        formula: '5 N + 6 O = 11',
        accent: true,
        narr: '',
      }).svg;
      live.more();
      return;
    }

    if (stage === 1) {
      // Beat 1: 4 cyan dots fly from pool (indices 10..7) into the double bond
      const uAll = clamp01(t / 1.12);
      const poolRem = budgetDrainValue(11, 7, uAll);
      const nVal = budgetDrainValue(0, 4, clamp01((t - 0.18) / 0.85));
      const oVal = budgetDrainValue(0, 4, clamp01((t - 0.18) / 0.85));
      let landed = 0;
      for (let i = 0; i < 4; i++) {
        const delay = i * 0.10;
        const u = clamp01((t - delay) / 0.72);
        if (u >= 0.98) landed++;
        const src = g.poolPips[10 - i];
        const dst = g.bondPts[i];
        const pos = lerpPt(src, dst, u, 34);
        liveElectron(live, `b-${i}`, pos.x, pos.y, { kind: 'bond', r: g.dotR });
      }
      const ov = live.shape('ov-b1', 'g');
      ov.innerHTML = ''
        + (landed === 4 ? bondingPairSvg(g.nx, g.cy, g.ox, g.cy, { order: 2, mode: 'dots', dotR: g.dotR, spread: g.spread, pairGap: g.pairGap, highlight: true }) : '')
        + countBadgeSvg(g.nx, g.badgeY, nVal, { prefix: 'N: ', status: 'neutral', fontSize: g.P ? 16 : 18, width: g.P ? 76 : 86, height: 34 })
        + countBadgeSvg(g.ox, g.badgeY, oVal, { prefix: 'O: ', status: 'neutral', fontSize: g.P ? 16 : 18, width: g.P ? 76 : 86, height: 34 })
        + budgetCounterSvg(g.poolX, g.poolY, { total: 11, remaining: poolRem, width: g.poolW, title: 'Electron budget', formula: '5 N + 6 O = 11', narr: '' }).svg;
      live.more();
      return;
    }

    // Beat 2: Phase A (0..0.78s) 4 gold dots -> O; Phase B (0.78..1.48s) 2 gold dots -> N; Phase C (1.48..2.18s) 1 rose dot -> odd-dot
    const uA = clamp01(t / 0.76);
    const uB = clamp01((t - 0.78) / 0.68);
    const uC = clamp01((t - 1.48) / 0.68);

    const oDone = t >= 0.76;
    const nLoneDone = t >= 1.46;
    const oddDone = t >= 2.16;

    let poolRem = 7;
    if (t < 0.78) poolRem = budgetDrainValue(7, 3, uA);
    else if (t < 1.48) poolRem = budgetDrainValue(3, 1, uB);
    else poolRem = budgetDrainValue(1, 0, uC);

    const oVal = budgetDrainValue(4, 8, uA);
    const nVal = t < 1.48 ? budgetDrainValue(4, 6, uB) : budgetDrainValue(6, 7, uC);

    // Phase A flights (4 gold dots to O)
    if (!oDone) {
      for (let i = 0; i < 4; i++) {
        const u = clamp01((t - i * 0.06) / 0.56);
        const pos = lerpPt(g.poolPips[6 - i], g.oLonePts[i], u, 30);
        liveElectron(live, `ol-${i}`, pos.x, pos.y, { kind: 'lone', r: g.dotR - 0.3 });
      }
    }
    // Phase B flights (2 gold dots to N)
    if (t >= 0.76 && !nLoneDone) {
      for (let i = 0; i < 2; i++) {
        const u = clamp01((t - 0.78 - i * 0.07) / 0.56);
        const pos = lerpPt(g.poolPips[2 - i], g.nLonePts[i], u, 32);
        liveElectron(live, `nl-${i}`, pos.x, pos.y, { kind: 'lone', r: g.dotR - 0.3 });
      }
    }
    // Phase C flight (1 rose unpaired dot to N left)
    if (t >= 1.46 && !oddDone) {
      const u = clamp01((t - 1.48) / 0.62);
      const pos = lerpPt(g.poolPips[0], g.oddPt, u, 36);
      liveElectron(live, 'odd-fly', pos.x, pos.y, { kind: 'unpaired', r: g.dotR + 0.5 });
    }

    const ov = live.shape('ov-b2', 'g');
    ov.innerHTML = ''
      + (oDone ? lonePairSvg(g.ox, g.cy, 'top', g.loneDist, { spread: g.spread, r: g.dotR - 0.3 }) + lonePairSvg(g.ox, g.cy, 'right', g.loneDist, { spread: g.spread, r: g.dotR - 0.3 }) : '')
      + (nLoneDone ? lonePairSvg(g.nx, g.cy, 'top', g.loneDist, { spread: g.spread, r: g.dotR - 0.3 }) : '')
      + (oddDone ? unpairedDotSvg(g.nx, g.cy, 'left', g.loneDist, { r: g.dotR + 0.5, pulse: true }) : '')
      + countBadgeSvg(g.nx, g.badgeY, nVal, { prefix: 'N: ', status: nVal === 7 ? 'odd' : 'neutral', fontSize: g.P ? 16 : 18, width: g.P ? 76 : 86, height: 34 })
      + countBadgeSvg(g.ox, g.badgeY, oVal, { prefix: 'O: ', status: oVal === 8 ? 'ok' : 'neutral', fontSize: g.P ? 16 : 18, width: g.P ? 76 : 86, height: 34 })
      + budgetCounterSvg(g.poolX, g.poolY, { total: 11, remaining: poolRem, width: g.poolW, title: 'Electron budget', formula: '5 N + 6 O = 11', narr: '' }).svg;
    live.more();
  }

  testState() {
    const s = this._settledState(this._stage);
    return {
      stage: this._stage,
      stepIndex: this.stepIndex,
      pool: s.poolRemaining,
      n: s.nCount,
      o: s.oCount,
      bondPlaced: s.bondPlaced,
      oLonePlaced: s.oLonePlaced,
      nLonePlaced: s.nLonePlaced,
      oddPlaced: s.oddPlaced,
      animating: this._animating,
    };
  }

  css() {
    return BOND_CSS + this._focusCss + `
      .no-bar {
        display: flex;
        flex-wrap: wrap;
        justify-content: center;
        align-items: center;
        gap: var(--sim-space-2);
        margin-top: var(--sim-space-2);
      }
      .no-btn {
        min-height: 44px;
        padding: 10px 18px;
        border-radius: var(--sim-radius-pill, 999px);
        border: 2px solid var(--sim-stroke);
        background: var(--sim-bg-surface);
        color: var(--sim-label);
        font-family: var(--sim-font);
        font-size: 15px;
        font-weight: 800;
        line-height: 1.1;
        cursor: pointer;
        box-shadow: 0 3px 0 var(--sim-stroke);
      }
      .no-btn--primary {
        border-color: var(--sim-accent);
        background: var(--sim-accent);
        color: var(--sim-bg-surface);
        box-shadow: 0 3px 0 color-mix(in oklab, var(--sim-accent) 55%, black);
      }
      .no-btn:focus-visible {
        outline: 3px solid var(--sim-accent);
        outline-offset: 2px;
      }
    `;
  }
}
