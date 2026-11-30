/**
 * ElectronSeaScene - Quill-look SVG scene for L03 blk-l03-s03 (3 beats) and q-l03-w01 (role: "setup").
 *
 * Worlds (static WORLDS, rendered by host Switch the world — NO duplicate inline toggle!):
 *  - 'free-sea': delocalised = true (4x6 = 24 '+' cations + 24 drifting blue sea electrons)
 *  - 'trapped-on-atom': delocalised = false (24 neutral atoms with 1 electron pulled back onto each atom)
 *
 * Beats (blk-l03-s03):
 *  - b0: verdict on pair model — hammer strikes 4x4 fixed-pair lattice -> top layer shifts ->
 *        vertical shear pairs snap -> jagged crack-verdict splits slab, ending at rest.
 *  - b1: 4x6 = 24 cations ('+', 1 valence e/atom model) release 24 blue electrons into drifting
 *        electron-sea (updateLiveSea). Inline 'Nudge an ion' shifts one ion while sea flows around it.
 *  - b2: compact 4x6 sea lattice on top + bondContrastSvg below (contrast-covalent, contrast-ionic,
 *        contrast-metallic highlighted). Host world switch toggles free-sea vs trapped-on-atom.
 *
 * Setup mode (hostRole === 'setup' on q-l03-w01): neutral 4x6 lattice showing free-sea vs
 * trapped-on-atom with ZERO rule/answer spoiler text and ZERO action buttons.
 *
 * Exact data-narr IDs: crack-verdict, cations, electron-sea, contrast-covalent, contrast-ionic, contrast-metallic.
 * Theme tokens only (zero hex, zero rgb/rgba). Portrait SVG text >= 18px design font-size.
 */
import { SvgScene, fill, shade } from 'simulations/base/kit/SimSvg.js';
import { clamp01, lerp } from 'simulations/base/kit/SimLook.js';
import { reducedMotion } from 'simulations/base/kit/SimAnim.js';
import { na } from 'simulations/base/kit/SimNarration.js';
import { BOND_CSS, depthFieldSvg } from '../shared/BondingAtoms.js';
import {
  METAL_CSS,
  latticeLayout,
  seaElectrons,
  metalLatticeSvg,
  updateLiveSea,
  hammerSvg,
  bondContrastSvg,
} from '../shared/MetalLattice.js';
import { wireNarrationFocus } from '../shared/QuillHost.js';

const MAP3 = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
];
const MAP0 = [[{ idx: 3, dwellMs: null }]];

// Interior ions nudged in reading order when learner presses 'Nudge an ion'
const NUDGE_ORDER = [8, 9, 14, 15, 7, 13];

const f1 = (v) => (Number.isFinite(v) ? v : 0).toFixed(1);
const easeOut = (t) => 1 - Math.pow(1 - clamp01(t), 3);

function topPillSvg(cx, y, text, tone, portrait, maxW) {
  const fs = portrait ? 18 : 15;
  const h = portrait ? 34 : 28;
  const cap = Number.isFinite(maxW) ? maxW : (portrait ? 312 : 536);
  const w = Math.min(cap, Math.max(portrait ? 188 : 210, text.length * (portrait ? 9.6 : 8.6) + 28));
  const x = cx - w / 2;
  const rim = tone || 'var(--sim-stroke)';
  return `<g>`
    + `<rect x="${f1(x)}" y="${f1(y + 3)}" width="${f1(w)}" height="${f1(h)}" rx="999" ${fill(shade(rim, 56), 'opacity:0.45')}/>`
    + `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" rx="999" ${fill('var(--sim-bg-surface)', `stroke:${rim};stroke-width:2.2`)}/>`
    + `<text x="${f1(cx)}" y="${f1(y + h / 2 + 0.5)}" text-anchor="middle" dominant-baseline="central" `
    + `style="font-family:var(--sim-font-display,var(--sim-font));font-weight:800;font-size:${fs}px;fill:var(--sim-label)">${text}</text>`
    + `</g>`;
}

export class ElectronSeaScene extends SvgScene {
  static CONTINUOUS = true; // endless delocalised electron sea drift on b1/b2 and free-sea world
  static WORLDS = {
    'free-sea': { label: { en: 'Free electron sea' }, params: { delocalised: true } },
    'trapped-on-atom': { label: { en: 'Trapped on own atom' }, params: { delocalised: false } },
  };
  static BEAT_STEP_MAP = MAP3;
  static BEAT_MAPS = { 3: MAP3, 0: MAP0 };
  static CONTROLS = [];
  static WIDTH = 590;
  static HEIGHT = 348;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 486;
  static ARIA_LABEL = 'Metallic bonding model: fixed pairs crack when hammered, whereas 24 positive metal cations in a 4 by 6 lattice share 24 delocalised drifting electrons, contrasted with covalent and ionic bonding.';

  _isSetupConfig() {
    const cfg = this.config || {};
    return cfg.hostRole === 'setup' || cfg.role === 'setup';
  }

  async setup() {
    this._worldId = this.config?.world === 'trapped-on-atom' ? 'trapped-on-atom' : 'free-sea';
    this._delocalised = this._worldId !== 'trapped-on-atom';
    this._stage = this._isSetupConfig() ? 3 : 0;
    this._nudged = [];       // [{ idx, frac }]
    this._nudgeAnim = null;  // { idx, dur, startClock }
    this._trans = null;      // { kind: 'crack'|'release'|'cards'|'world', dur, startClock, toDeloc? }
    this._narrCss = wireNarrationFocus(this, [
      'crack-verdict', 'cations', 'electron-sea',
      'contrast-covalent', 'contrast-ionic', 'contrast-metallic',
    ]);
    await super.setup();

    const bar = document.createElement('div');
    bar.className = 'es-bar';
    this.root.appendChild(bar);
    this._bar = bar;
    this._onClick = (e) => {
      const btn = e.target instanceof Element ? e.target.closest('[data-act]') : null;
      if (!btn || btn.disabled) return;
      const act = btn.dataset.act;
      if (act === 'replay-crack') this._startCrack();
      else if (act === 'nudge') this._nudgeNext();
      else if (act === 'reset-nudge') this._resetNudges();
    };
    bar.addEventListener('click', this._onClick);

    if (this._isSetupConfig()) {
      this.stepIndex = 3;
      this._stage = 3;
      this._trans = null;
      this._startLoop();
    } else {
      this._startCrack();
    }
    this._syncBar();
    this.repaint();
  }

  destroy() {
    this._bar?.removeEventListener('click', this._onClick);
    super.destroy();
  }

  onBeatChange(beat, count) {
    if (this._isSetupConfig() || beat === Number.MAX_SAFE_INTEGER || count === 0) {
      this.stepIndex = 3;
      this._stage = 3;
      if (this.root) this.root.dataset.step = '3';
      this._trans = null;
      this._nudgeAnim = null;
      this._startLoop();
      this._syncBar();
      this.repaint();
      this.requestUiUpdate?.();
      return;
    }
    super.onBeatChange(beat, count);
  }

  enter(idx) {
    this._stage = Math.max(0, Math.min(3, idx | 0));
    this._nudged = [];
    this._nudgeAnim = null;
    if (this._stage === 0) {
      this._startCrack();
    } else if (this._stage === 1) {
      this._trans = reducedMotion() ? null : { kind: 'release', dur: 1.0, startClock: 0 };
      this._startLoop();
    } else if (this._stage === 2) {
      this._trans = reducedMotion() ? null : { kind: 'cards', dur: 0.78, startClock: 0 };
      this._startLoop();
    } else {
      this._trans = null;
      this._startLoop();
    }
    this._syncBar();
  }

  applyWorldParams(rest, worldId) {
    const nextDeloc = !(rest?.delocalised === false || worldId === 'trapped-on-atom');
    const nextId = nextDeloc ? 'free-sea' : 'trapped-on-atom';
    const changed = this._delocalised !== nextDeloc;
    this._worldId = nextId;
    this._delocalised = nextDeloc;
    if (changed && this._stage !== 0) {
      this._trans = reducedMotion()
        ? null
        : { kind: 'world', dur: 0.72, startClock: this.clock || 0, toDeloc: nextDeloc };
      if (!this.isPlaying()) this._startLoop();
    }
    this._syncBar();
    this.repaint();
    this.requestUiUpdate?.();
  }

  worldValues() {
    return {
      ...super.worldValues(),
      delocalised: this._delocalised,
    };
  }

  _startCrack() {
    this._trans = reducedMotion() ? null : { kind: 'crack', dur: 1.15, startClock: 0 };
    this.clockReset();
    if (!reducedMotion()) this.play(1.20);
    this.repaint();
  }

  _startLoop() {
    this.clockReset();
    if (!reducedMotion()) this.play(600);
  }

  _nudgeNext() {
    if (this._stage !== 1 || !this._delocalised) return;
    if (this._nudged.length >= NUDGE_ORDER.length) {
      this._nudged = [];
    }
    const idx = NUDGE_ORDER[this._nudged.length];
    this._nudged.push({ idx, frac: 1 });
    this._nudgeAnim = reducedMotion() ? null : { idx, dur: 0.62, startClock: this.clock || 0 };
    if (!this.isPlaying() && !reducedMotion()) this._startLoop();
    this._syncBar();
    this.repaint();
  }

  _resetNudges() {
    this._nudged = [];
    this._nudgeAnim = null;
    this._syncBar();
    this.repaint();
  }

  _syncBar() {
    if (!this._bar) return;
    const hide = this._isSetupConfig() || this._stage === 3 || this._stage === 2;
    if (hide) {
      this._bar.style.display = 'none';
      this._bar.innerHTML = '';
      return;
    }
    this._bar.style.display = 'flex';
    if (this._stage === 0) {
      this._bar.innerHTML = '<button type="button" class="es-act" data-act="replay-crack">Replay strike</button>';
      return;
    }
    // b1: Nudge an ion (+ Reset when nudged)
    const dis = this._delocalised ? '' : ' disabled';
    const resetHtml = this._nudged.length > 0
      ? '<button type="button" class="es-act es-act--ghost" data-act="reset-nudge">Reset</button>'
      : '';
    this._bar.innerHTML = `<button type="button" class="es-act" data-act="nudge"${dis}>Nudge an ion</button>${resetHtml}`;
  }

  stageHeight(st) {
    if (st.portrait) return this._isSetupConfig() ? 384 : 398;
    return this._isSetupConfig() ? 308 : 260;
  }

  _seaLayout(st, compact, nudgeProg = 1) {
    const P = st.portrait;
    const W = st.W;
    const H = st.H;
    let rect;
    if (compact) {
      rect = P
        ? { x: 14, y: 10, w: W - 28, h: 156, cationR: 10.5 }
        : { x: 52, y: 10, w: W - 104, h: 128, cationR: 9.8 };
    } else {
      const topY = P ? 54 : 44;
      rect = P
        ? { x: 14, y: topY, w: W - 28, h: H - topY - 14, cationR: 13.5 }
        : { x: 44, y: topY, w: W - 88, h: H - topY - 12, cationR: 13.5 };
    }
    const layout = latticeLayout(rect.x, rect.y, rect.w, rect.h, {
      rows: 4,
      cols: 6,
      cationR: rect.cationR,
      padX: P ? 20 : 28,
      padY: compact ? (P ? 15 : 15) : 20,
    });

    // Apply any nudged ion shifts cleanly
    for (const n of this._nudged) {
      const cat = layout.cations[n.idx];
      if (!cat) continue;
      const frac = (this._nudgeAnim && this._nudgeAnim.idx === n.idx) ? nudgeProg : 1;
      cat.x += layout.dx * 0.46 * frac;
    }
    return layout;
  }

  _crackSvg(st, u) {
    const P = st.portrait;
    const W = st.W;
    const H = st.H;
    const cx = W / 2;

    const strikeU = Math.sin(Math.PI * clamp01(u / 0.42));
    const breakU = easeOut(clamp01((u - 0.24) / 0.68));
    const rect = P
      ? { x: 76, y: 72, w: 204, h: 266, cationR: 13 }
      : { x: 146, y: 60, w: 300, h: 164, cationR: 12.5 };

    const layout = latticeLayout(rect.x, rect.y, rect.w, rect.h, {
      rows: 4,
      cols: 4,
      cationR: rect.cationR,
      slideRows: 2,
      slideFrac: 0.48 * breakU,
      crack: breakU,
      padX: P ? 19 : 22,
      padY: P ? 19 : 18,
    });

    const lattice = metalLatticeSvg(layout, {
      neutralAtoms: true,
      showPairs: true,
      showSea: false,
      showPlus: false,
      crack: breakU,
      crackNarr: 'crack-verdict',
    });

    const topRowY = layout.cations[0].y;
    const hx = layout.box.x - (P ? 10 : 16);
    const hy = topRowY + (P ? 10 : 12);
    const hammer = hammerSvg(hx, hy, {
      strike: strikeU,
      angle: -24,
      scale: P ? 0.62 : 0.80,
      narr: '',
    });

    const bannerTxt = breakU > 0.45 ? 'Fixed pairs snap and crack' : 'Hammer strikes pair lattice';
    const bannerTone = breakU > 0.45 ? 'var(--sim-danger)' : 'var(--sim-stroke)';

    return topPillSvg(cx, 8, bannerTxt, bannerTone, P, W - 36)
      + lattice
      + hammer
      + `<g${na('cations')}></g><g${na('electron-sea')}></g>`
      + `<g${na('contrast-covalent')}></g><g${na('contrast-ionic')}></g><g${na('contrast-metallic')}></g>`;
  }

  _seaBaseSvg(st, layout, o = {}) {
    const P = st.portrait;
    const W = st.W;
    const cx = W / 2;
    const isSetup = this._isSetupConfig() || this._stage === 3;
    const deloc = o.delocalised ?? this._delocalised;
    const showPlus = o.showPlus ?? deloc;
    const neutral = !showPlus;
    const parts = [];

    if (!o.compact) {
      let bannerText;
      let bannerTone = 'var(--sim-stroke)';
      if (isSetup) {
        // Neutral setup labels only — ZERO rule/answer spoiler!
        bannerText = deloc
          ? (P ? 'Copper · electron sea' : 'Copper lattice · free electron sea')
          : (P ? 'Copper · trapped atoms' : 'Copper lattice · electrons on atoms');
      } else {
        bannerText = deloc
          ? (P ? '24 + ions · 24 electrons' : '24 cations (+) + 24 sea electrons')
          : (P ? 'Trapped · 1 per atom' : 'Trapped: 1 electron on each atom');
        bannerTone = deloc ? 'var(--sim-electron)' : 'var(--sim-warning)';
      }
      parts.push(topPillSvg(cx, 10, bannerText, bannerTone, P, W - 36));
    }

    parts.push(metalLatticeSvg(layout, {
      showSea: !o.liveSea,
      liveSea: !!o.liveSea,
      seaCount: 24,
      trapped: !deloc,
      showPlus,
      neutralAtoms: neutral,
      cationsNarr: 'cations',
      seaNarr: 'electron-sea',
      dotR: P ? 4.4 : 4.6,
    }));

    if (o.compact) {
      const cy = P ? 178 : 150;
      const ch = P ? 208 : 100;
      const cw = P ? W - 20 : W - 24;
      const cx0 = P ? 10 : 12;
      parts.push(bondContrastSvg(cx0, cy, cw, ch, {
        highlight: 'metallic',
        portrait: P,
        narrPrefix: 'contrast',
      }));
    } else {
      parts.push(`<g${na('contrast-covalent')}></g><g${na('contrast-ionic')}></g><g${na('contrast-metallic')}></g>`);
    }

    parts.push(`<g${na('crack-verdict')}></g>`);
    return parts.join('');
  }

  paint(st) {
    const P = st.portrait;
    this.root?.classList.toggle('es-portrait', !!P);
    this._bar?.classList.toggle('es-bar--p', !!P);
    this._syncBar();

    const field = depthFieldSvg(st.W, st.H, { pad: 6, rx: 16 });
    if (this._stage === 0) {
      if (this._trans && this._trans.kind === 'crack') {
        const anchors = `<g${na('crack-verdict')}></g><g${na('cations')}></g><g${na('electron-sea')}></g>`
          + `<g${na('contrast-covalent')}></g><g${na('contrast-ionic')}></g><g${na('contrast-metallic')}></g>`;
        return { svg: field + anchors, over: '', head: '' };
      }
      return { svg: field + this._crackSvg(st, 1), over: '', head: '' };
    }

    const compact = this._stage === 2;
    const layout = this._seaLayout(st, compact, 1);
    const liveSea = !reducedMotion();
    const svg = field
      + this._seaBaseSvg(st, layout, { compact, liveSea })
      + (liveSea ? `<g${na('electron-sea')}></g>` : '');
    return { svg, over: '', head: '' };
  }

  animate(st, t) {
    const live = this.live;

    // Beat 0: finite hammer-strike & crack animation, then holds cleanly at rest
    if (this._stage === 0) {
      if (!this._trans || this._trans.kind !== 'crack') return;
      const u = live.skipping ? 1 : clamp01((t - this._trans.startClock) / this._trans.dur);
      const grp = live.shape('es-crack', 'g');
      grp.innerHTML = this._crackSvg(st, u);
      if (u >= 1 || live.skipping) {
        this._trans = null;
        live.reset();
        this.repaint();
      } else {
        live.more();
      }
      return;
    }

    // Beats 1, 2, and Setup (3): live 4x6 sea electrons + smooth transitions
    const compact = this._stage === 2;
    let nudgeProg = 1;
    let nudging = false;
    if (this._nudgeAnim) {
      const nu = live.skipping ? 1 : clamp01((t - this._nudgeAnim.startClock) / this._nudgeAnim.dur);
      nudgeProg = easeOut(nu);
      if (nu >= 1) this._nudgeAnim = null;
      else nudging = true;
    }

    const layout = this._seaLayout(st, compact, nudgeProg);
    const dotR = st.portrait ? 4.4 : 4.8;

    // If nudging an ion, redraw lattice ions smoothly in live layer during the 0.62s slide
    if (nudging) {
      const ionGrp = live.shape('es-nudge-lat', 'g');
      ionGrp.innerHTML = metalLatticeSvg(layout, {
        showSea: false,
        liveSea: true,
        showPlus: this._delocalised,
        neutralAtoms: !this._delocalised,
        cationsNarr: 'cations',
      });
    }

    // Handle beat-1 release transition or world-switch transition (electrons leaving/returning to atoms)
    const tr = this._trans;
    if (tr && (tr.kind === 'release' || tr.kind === 'world')) {
      const raw = live.skipping ? 1 : clamp01((t - tr.startClock) / tr.dur);
      const u = easeOut(raw);
      const toDeloc = tr.kind === 'release' ? this._delocalised : tr.toDeloc;
      const trappedPts = seaElectrons(layout, { count: 24, phase: t * 0.5, trapped: true, seed: 4207 });
      const freePts = seaElectrons(layout, { count: 24, phase: t, trapped: false, seed: 4207 });
      const grp = live.shape('es-sea', 'g');
      live.attrs(grp, { 'data-narr': 'electron-sea' });
      for (let i = 0; i < 24; i++) {
        const src = toDeloc ? trappedPts[i] : freePts[i];
        const dst = toDeloc ? freePts[i] : trappedPts[i];
        const x = lerp(src.x, dst.x, u);
        const y = lerp(src.y, dst.y, u);
        const dot = live.shape(`es-sea|${i}`, 'circle', { parent: grp });
        live.attrs(dot, { cx: f1(x), cy: f1(y), r: f1(dotR) });
        live.css(dot, {
          fill: 'var(--sim-electron)',
          stroke: shade('var(--sim-electron)', 50),
          'stroke-width': '1.6',
        });
      }
      if (raw >= 1) {
        this._trans = null;
      }
      live.more();
      return;
    }

    // Handle beat-2 contrast cards slide-in while sea keeps drifting
    if (tr && tr.kind === 'cards') {
      const raw = live.skipping ? 1 : clamp01((t - tr.startClock) / tr.dur);
      const u = easeOut(raw);
      const dy = (1 - u) * 18;
      const cy = st.portrait ? 178 : 150;
      const ch = st.portrait ? 208 : 100;
      const cw = st.portrait ? st.W - 20 : st.W - 24;
      const cx0 = st.portrait ? 10 : 12;
      const cardGrp = live.shape('es-cards-in', 'g');
      live.attrs(cardGrp, { transform: `translate(0 ${f1(dy)})`, opacity: u.toFixed(2) });
      cardGrp.innerHTML = bondContrastSvg(cx0, cy, cw, ch, {
        highlight: 'metallic',
        portrait: st.portrait,
        narrPrefix: 'contrast',
      });
      if (raw >= 1) {
        this._trans = null;
        live.reset();
        this.repaint();
      }
    }

    // Continuous 60fps electron sea drift (free-sea) or gentle atom-bound orbit (trapped-on-atom)
    updateLiveSea(live, 'es-sea', layout, {
      count: 24,
      t: this._delocalised ? t : t * 0.45,
      drift: 0,
      trapped: !this._delocalised,
      dotR,
      seed: 4207,
      narr: 'electron-sea',
    });

    if (!live.skipping) live.more();
  }

  testState() {
    const isCrack = this._stage === 0;
    return {
      stage: this._stage,
      stepIndex: this.stepIndex,
      world: this._worldId,
      delocalised: this._delocalised,
      rows: 4,
      cols: isCrack ? 4 : 6,
      ions: isCrack ? 16 : 24,
      electrons: isCrack ? 0 : 24,
      nudged: this._nudged.length,
      cracked: isCrack && !this._trans,
      setupMode: this._isSetupConfig() || this._stage === 3,
    };
  }

  css() {
    return BOND_CSS + METAL_CSS + (this._narrCss || '') + `
.es-portrait svg text {
  font-size: 18px !important;
}
.es-bar {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  align-items: center;
  gap: var(--sim-space-2, 8px);
  padding: 6px 4px 2px;
}
.es-act {
  min-height: 44px;
  min-width: 136px;
  padding: 0 18px;
  border-radius: 999px;
  border: 2.5px solid var(--sim-stroke);
  background: var(--sim-accent);
  color: var(--sim-ink-on-accent, var(--sim-bg-surface));
  font: 800 15px/1 var(--sim-font);
  box-shadow: 0 3px 0 color-mix(in oklab, var(--sim-accent) 55%, black);
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
.es-act--ghost {
  min-width: 92px;
  background: var(--sim-bg-surface);
  color: var(--sim-label);
  box-shadow: 0 3px 0 var(--sim-stroke);
}
.es-act:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}
.es-act:focus-visible {
  outline: 3px solid var(--sim-accent);
  outline-offset: 2px;
}
.es-bar--p .es-act {
  font-size: 18px;
}
`;
  }
}
