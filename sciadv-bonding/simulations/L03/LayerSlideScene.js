/**
 * LayerSlideScene - Quill-look SVG scene for L03 blk-l03-s06 (3 beats, WORLDS + breakIt),
 * blk-l03-d01 (1-beat refutation detour, opens in pair-model), q-l03-g01 (model showdown setup),
 * and q-l03-tq01 (Teach Quill SEEKABLE setup, cardBeat 0..2).
 *
 * Worlds (static WORLDS):
 *  - 'sea-model': Electron sea (pin: false) — non-directional sea flows with sliding/stretched layers.
 *  - 'pair-model': Pinned pairs (pin: true) — directional pairs snap and crack when layers shift.
 *
 * Implements applyWorldParams(rest, worldId) and worldValues() -> { pin, pushed } so breakIt
 * bi-crack-metal (when: { pin: true, pushed: true }) completes when learner switches to pair-model
 * and presses Push layer. Host WORLDS draws Switch the world — NO duplicate inline world toggle!
 *
 * SEEKABLE contract: static SEEKABLE = true; narrationSeek(beat) and onBeatChange(beat) NEVER
 * clamp hostRole === 'setup' to beat 0 so q-l03-tq01 cardBeat 0..2 seek cleanly with neutral labels.
 *
 * Every beat animates on land and STAYS in its deformed/cracked end state at rest.
 * Exact data-narr IDs: hammer, slide-layer, sea-hold, wire-pull, pair-crack.
 */
import { SvgScene, fill, stroke, shade } from 'simulations/base/kit/SimSvg.js';
import { clamp01 } from 'simulations/base/kit/SimLook.js';
import { reducedMotion } from 'simulations/base/kit/SimAnim.js';
import { na } from 'simulations/base/kit/SimNarration.js';
import { BOND_CSS, depthFieldSvg, cushionDiscSvg, electronDotSvg, bondingPairSvg } from '../shared/BondingAtoms.js';
import { METAL_CSS, latticeLayout, seaElectrons, hammerSvg } from '../shared/MetalLattice.js';
import { QUILL_HOST_CSS, focusGroup, wireNarrationFocus } from '../shared/QuillHost.js';

const MAP3 = [
  { idx: 0, dwellMs: null },
  { idx: 1, dwellMs: null },
  { idx: 2, dwellMs: null },
];
const MAP1 = [{ idx: 3, dwellMs: null }]; // blk-l03-d01 (1 beat, opens in pair-model)
const MAP0 = [{ idx: 0, dwellMs: null }];

const f1 = (v) => (Number.isFinite(v) ? v : 0).toFixed(1);
const easeOut = (u) => 1 - Math.pow(1 - clamp01(u), 3);

export class LayerSlideScene extends SvgScene {
  static CONTINUOUS = false;
  static SEEKABLE = true;
  static WORLDS = {
    'sea-model': { label: { en: 'Electron sea' }, params: { pin: false } },
    'pair-model': { label: { en: 'Fixed pairs' }, params: { pin: true } },
  };
  static BEAT_STEP_MAP = MAP3;
  static BEAT_MAPS = { 3: MAP3, 1: MAP1, 0: MAP0 };
  static CONTROLS = [];
  static WIDTH = 590;
  static HEIGHT = 348;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 296;
  static ARIA_LABEL = 'Metal ion layers under a hammer and outward pull: in the electron sea model, layers slide and elongate while the shared sea holds every ion; in the fixed pairs model, fixed neighbour pairs snap and crack the slab.';

  _isSetupConfig() {
    const cfg = this.config || {};
    return cfg.hostRole === 'setup' || cfg.role === 'setup';
  }

  _isSetupMode() {
    return !!this._setupMode || this._isSetupConfig();
  }

  async setup() {
    this._beatCount = 3;
    this._setupMode = this._isSetupConfig();
    this._setupBeat = 0;
    this._worldId = 'sea-model';
    this._pin = false;
    this._pushed = false;
    this._action = 'hammer'; // 'poised' | 'hammer' | 'pull' | 'crack'
    this._anim = null; // { kind, dur }
    this._animGen = 0;
    this._narrCss = wireNarrationFocus(this, [
      'hammer', 'slide-layer', 'sea-hold', 'wire-pull', 'pair-crack',
    ]);

    await super.setup();

    this._bar = document.createElement('div');
    this._bar.className = 'ls-bar';
    this.root.appendChild(this._bar);
    this._onClick = (e) => {
      const btn = e.target instanceof Element ? e.target.closest('[data-act]') : null;
      if (!btn || btn.disabled) return;
      if (btn.dataset.act === 'push') this._triggerAction();
    };
    this.root?.addEventListener('click', this._onClick);

    if (this._isSetupMode()) {
      this._enterSetupBeat(0, false);
    }
    this._syncButton();
    this.repaint();
  }

  destroy() {
    this.root?.removeEventListener('click', this._onClick);
    super.destroy();
  }

  stageHeight(st) {
    if (st.portrait) return this._isSetupMode() ? 262 : 210;
    return this._isSetupMode() ? 306 : 260;
  }

  onBeatChange(beat, count) {
    if (typeof count === 'number' && count > 0) this._beatCount = count;
    if (beat === Number.MAX_SAFE_INTEGER || count === 0) {
      // Question-companion / setup sentinel: enter neutral poised state with ZERO answer spoilers
      this._setupMode = true;
      this._worldId = 'sea-model';
      this._pin = false;
      this._enterSetupBeat(0, false);
      this.repaint();
      this.requestUiUpdate?.();
      return;
    }
    if (this._isSetupMode()) {
      // NEVER clamp setup beats 0..2 so Teach Quill (q-l03-tq01) cardBeat 0..2 seek cleanly
      const safe = (Number.isFinite(beat) && beat >= 0 && beat < 1000) ? Math.trunc(beat) : 0;
      const b = Math.max(0, Math.min(2, safe));
      this._enterSetupBeat(b, true);
      this.repaint();
      this.requestUiUpdate?.();
      return;
    }
    super.onBeatChange(beat, count);
  }

  narrationSeek(beat) {
    const num = Number(beat);
    const b = Math.max(0, Math.min(2, Number.isFinite(num) ? Math.trunc(num) : 0));
    if (this._isSetupMode()) {
      this._enterSetupBeat(b, true);
      this.repaint();
      this.requestUiUpdate?.();
      return;
    }
    this.onBeatChange(b, 3);
  }

  seek(beat) {
    this.narrationSeek(beat);
  }

  _enterSetupBeat(b, animate = true) {
    this._setupBeat = b;
    this.stepIndex = b;
    if (this.root) this.root.dataset.step = String(b);
    this._animGen += 1;
    this.clockReset();
    this._anim = null;

    if (b === 0) {
      this._action = 'poised';
      this._pushed = false;
    } else if (b === 1) {
      this._action = this._pin ? 'crack' : 'hammer';
      this._pushed = true;
      if (animate) this._startAnim(this._action, 0.85);
    } else {
      this._action = this._pin ? 'crack' : 'hammer';
      this._pushed = true;
      if (animate) this._startAnim(this._pin ? 'crack' : 'sea-hold', 0.80);
    }
    this._syncButton();
  }

  enter(idx) {
    this._animGen += 1;
    this._anim = null;

    if (this._isSetupMode()) {
      this._enterSetupBeat(Math.max(0, Math.min(2, idx | 0)), true);
      return;
    }

    if (idx === 0) {
      // blk-l03-s06 b0: sea-model hammer -> top 2 rows slide 1 column right and STAY shifted
      this._worldId = 'sea-model';
      this._pin = false;
      this._pushed = true;
      this._action = 'hammer';
      this._startAnim('hammer', 0.90);
    } else if (idx === 1) {
      // blk-l03-s06 b1: sea-model pull -> lattice elongates into wire and STAYS elongated
      this._worldId = 'sea-model';
      this._pin = false;
      this._pushed = true;
      this._action = 'pull';
      this._startAnim('pull', 0.90);
    } else if (idx === 2) {
      // blk-l03-s06 b2: pinned directional pairs snap and slab STAYS cracked
      this._worldId = 'pair-model';
      this._pin = true;
      this._pushed = true;
      this._action = 'crack';
      this._startAnim('crack', 0.95);
    } else {
      // idx === 3: blk-l03-d01 (1-beat detour), opens in pair-model -> crack immediately on land
      this._worldId = 'pair-model';
      this._pin = true;
      this._pushed = true;
      this._action = 'crack';
      this._startAnim('crack', 0.95);
    }
    this._syncButton();
  }

  applyWorldParams(rest, worldId) {
    const nextPin = (rest?.pin === true || worldId === 'pair-model');
    const nextId = nextPin ? 'pair-model' : 'sea-model';
    const switched = this._worldId !== nextId;
    this._worldId = nextId;
    this._pin = nextPin;
    this._animGen += 1;
    this.clockReset();
    this._anim = null;

    if (this._isSetupMode()) {
      // Showdown (q-l03-g01) world reveal or setup switch: animate model behavior cleanly with neutral labels
      if (switched) {
        this._pushed = true;
        this._action = nextPin ? 'crack' : 'hammer';
        this._startAnim(this._action, 0.85);
      } else if (this._setupBeat === 0) {
        this._pushed = false;
        this._action = 'poised';
      }
      this._syncButton();
      this.repaint();
      this.requestUiUpdate?.();
      return;
    }

    if (this._beatCount === 1) {
      // blk-l03-d01 detour: flipping world switch plays crack (pair-model) or slide-and-hold (sea-model)
      this._pushed = true;
      this._action = nextPin ? 'crack' : 'hammer';
      this._startAnim(this._action, 0.92);
    } else if (nextPin) {
      if (switched) {
        // Switched to pair-model on blk-l03-s06 (bi-crack-metal): poise hammer over pinned pairs so learner presses Push layer!
        this._pushed = false;
        this._action = 'poised';
      } else {
        this._pushed = true;
        this._action = 'crack';
        this._startAnim('crack', 0.95);
      }
    } else {
      // sea-model on blk-l03-s06: keep beat 1 pull or beat 0/2 hammer slide
      this._pushed = true;
      this._action = this.stepIndex === 1 ? 'pull' : 'hammer';
      this._startAnim(this._action, 0.90);
    }

    this._syncButton();
    this.repaint();
    this.requestUiUpdate?.();
  }

  worldValues() {
    return {
      ...super.worldValues(),
      pin: this._pin,
      pushed: this._pushed,
    };
  }

  _triggerAction() {
    this._animGen += 1;
    this.clockReset();
    this._pushed = true;
    if (this._pin) {
      this._action = 'crack';
      this._startAnim('crack', 0.95);
    } else if (this.stepIndex === 1 && this._beatCount === 3) {
      this._action = 'pull';
      this._startAnim('pull', 0.90);
    } else {
      this._action = 'hammer';
      this._startAnim('hammer', 0.90);
    }
    this._syncButton();
    this.repaint();
    this.worldChanged(this._worldId, this.worldValues(), 'scene');
    this.requestUiUpdate?.();
  }

  _startAnim(kind, durSec) {
    if (reducedMotion()) {
      this._anim = null;
      return;
    }
    const gen = ++this._animGen;
    this._anim = { kind, dur: durSec };
    this.play(durSec);
    this.after(durSec + 0.05, () => {
      if (this._animGen !== gen) return;
      this._anim = null;
      this.repaint();
    });
  }

  _syncButton() {
    if (!this._bar) return;
    const isP = !!this.sv?.portrait;
    this._bar.classList.toggle('ls-bar--p', isP);
    if (this._isSetupMode()) {
      this._bar.innerHTML = '';
      this._bar.style.display = 'none';
      return;
    }
    this._bar.style.display = 'flex';
    let lbl = 'Hammer';
    if (this._pin) lbl = 'Push layer';
    else if (this._action === 'pull') lbl = 'Pull';
    this._bar.innerHTML = `<button type="button" class="ls-btn" data-act="push">${lbl}</button>`;
  }

  geo(st) {
    const P = st.portrait;
    const W = st.W;
    const H = st.H;
    const header = { x: P ? 8 : 14, y: P ? 4 : 6, w: W - (P ? 16 : 28), h: P ? 28 : 32 };
    const cationR = P ? 10 : 13.5;
    return { P, W, H, header, cationR };
  }

  _headerSvg(g) {
    const h = g.header;
    const midY = h.y + h.h / 2;
    const fs = g.P ? 16 : 15;
    let label = '';
    let accent = 'var(--sim-stroke)';
    let bg = 'var(--sim-bg-surface)';

    if (this._isSetupMode()) {
      // Strictly neutral labels in setup mode (NO rule-answer spoilers!)
      if (this._pin) {
        label = this._pushed
          ? (g.P ? 'Fixed pairs model' : 'Fixed shared-pair model')
          : (g.P ? 'Fixed pairs · poised' : 'Fixed pairs · poised for test');
      } else if (this._setupBeat === 0 && !this._pushed) {
        label = 'Metal lattice · poised for test';
      } else if (this._setupBeat === 1) {
        label = g.P ? 'Hammer pushes top layer' : 'Hammer pushes top ion layer sideways';
      } else {
        label = g.P ? 'Shifted ions in sea' : 'Electron sea around shifted ion layer';
      }
    } else if (this._pin) {
      if (this._action === 'crack') {
        label = g.P ? 'Fixed pairs snap · crack' : 'Fixed pairs snap · lattice cracks apart';
        accent = 'var(--sim-danger)';
        bg = 'color-mix(in oklab, var(--sim-danger) 14%, var(--sim-bg-surface))';
      } else {
        label = g.P ? 'Fixed pairs · push layer' : 'Fixed pairs active · press Push layer';
        accent = 'var(--sim-warning)';
        bg = 'color-mix(in oklab, var(--sim-warning) 16%, var(--sim-bg-surface))';
      }
    } else if (this._action === 'pull') {
      label = g.P ? 'Sea holds · draws to wire' : 'Electron sea holds · lattice stretches into a wire';
      accent = 'var(--sim-good)';
      bg = 'color-mix(in oklab, var(--sim-good) 14%, var(--sim-bg-surface))';
    } else {
      label = g.P ? 'Sea holds · layer slides' : 'Electron sea holds · top layers slide intact';
      accent = 'var(--sim-good)';
      bg = 'color-mix(in oklab, var(--sim-good) 14%, var(--sim-bg-surface))';
    }

    return `<rect x="${f1(h.x)}" y="${f1(h.y + 3)}" width="${f1(h.w)}" height="${f1(h.h)}" rx="12" ${fill(shade(accent, 58), 'opacity:0.45')}/>`
      + `<rect x="${f1(h.x)}" y="${f1(h.y)}" width="${f1(h.w)}" height="${f1(h.h)}" rx="12" ${fill(bg, `stroke:${accent};stroke-width:2.2`)}/>`
      + `<text x="${f1(h.x + h.w / 2)}" y="${f1(midY + 1)}" text-anchor="middle" dominant-baseline="central" `
      + `style="font-family:var(--sim-font-display,var(--sim-font));font-weight:800;font-size:${fs}px;fill:var(--sim-label)">${label}</text>`;
  }

  _pullArrowsSvg(box, pull, P) {
    const cy = box.y + box.h / 2;
    const shift = pull * (P ? 6 : 10);
    const gap = P ? 5 : 8;
    const stem = P ? 10 : 16;
    const head = P ? 11 : 15;
    const lx = box.x - gap - shift;
    const rx = box.x + box.w + gap + shift;
    const col = 'var(--sim-accent)';
    const rim = shade(col, 54);
    const leftA = `<path d="M${f1(lx)} ${f1(cy - 7)} L${f1(lx - stem)} ${f1(cy - 7)} L${f1(lx - stem)} ${f1(cy - 14)} L${f1(lx - stem - head)} ${f1(cy)} L${f1(lx - stem)} ${f1(cy + 14)} L${f1(lx - stem)} ${f1(cy + 7)} L${f1(lx)} ${f1(cy + 7)} Z" ${fill(col, `stroke:${rim};stroke-width:2`)}/>`;
    const rightA = `<path d="M${f1(rx)} ${f1(cy - 7)} L${f1(rx + stem)} ${f1(cy - 7)} L${f1(rx + stem)} ${f1(cy - 14)} L${f1(rx + stem + head)} ${f1(cy)} L${f1(rx + stem)} ${f1(cy + 14)} L${f1(rx + stem)} ${f1(cy + 7)} L${f1(rx)} ${f1(cy + 7)} Z" ${fill(col, `stroke:${rim};stroke-width:2`)}/>`;
    return focusGroup('wire-pull', leftA + rightA);
  }

  _renderStageState(g, params) {
    const { slideFrac, stretch, crack, strike, pull, seaPhase, showHammer, showPull } = params;
    const P = g.P;
    const isPull = showPull || stretch > 0.01;
    const slabW = isPull ? (P ? 196 : 330) : (P ? 216 : 348);
    const slabX = isPull ? Math.round((g.W - slabW) / 2) : (P ? 56 : 98);
    const slabY = P ? (this._isSetupMode() ? 62 : 49) : (this._isSetupMode() ? 60 : 54);
    const slabH = P ? (this._isSetupMode() ? 148 : 118) : (this._isSetupMode() ? 182 : 148);

    const layout = latticeLayout(slabX, slabY, slabW, slabH, {
      rows: 4,
      cols: 6,
      padX: P ? 16 : 24,
      padY: P ? 14 : 17,
      slideRows: 2,
      slideFrac,
      stretch,
      crack,
      cationR: g.cationR,
    });

    const { cations, edges, box, cationR, shearY, dy } = layout;
    const parts = [];

    // 1. Metal slab body (splits cleanly along shear plane when crack > 0.08)
    const slabFill = this._pin
      ? 'color-mix(in oklab, var(--sim-bg-surface) 86%, var(--sim-warning))'
      : 'color-mix(in oklab, var(--sim-bg-surface) 80%, var(--sim-electron))';
    const slabRim = this._pin
      ? 'color-mix(in oklab, var(--sim-warning) 65%, var(--sim-stroke))'
      : 'color-mix(in oklab, var(--sim-stroke) 85%, var(--sim-label))';
    const slabLip = shade('var(--sim-stroke)', 56);

    if (crack > 0.08) {
      const gap = crack * 11;
      const topH = Math.max(24, shearY - box.y - gap * 0.5);
      const botY = shearY + gap * 0.5;
      const botH = Math.max(24, box.y + box.h - botY);
      const shiftX = crack * 12;
      parts.push(
        `<rect x="${f1(box.x + shiftX)}" y="${f1(box.y)}" width="${f1(box.w - shiftX)}" height="${f1(topH)}" rx="12" ${fill(slabFill, `stroke:${slabRim};stroke-width:2.2`)}/>`
        + `<rect x="${f1(box.x)}" y="${f1(botY + 3.5)}" width="${f1(box.w)}" height="${f1(botH)}" rx="12" ${fill(slabLip, 'opacity:0.6')}/>`
        + `<rect x="${f1(box.x)}" y="${f1(botY)}" width="${f1(box.w)}" height="${f1(botH)}" rx="12" ${fill(slabFill, `stroke:${slabRim};stroke-width:2.2`)}/>`
      );
    } else {
      parts.push(
        `<rect x="${f1(box.x)}" y="${f1(box.y + 4)}" width="${f1(box.w)}" height="${f1(box.h)}" rx="14" ${fill(slabLip, 'opacity:0.6')}/>`
        + `<rect x="${f1(box.x)}" y="${f1(box.y)}" width="${f1(box.w)}" height="${f1(box.h)}" rx="14" ${fill(slabFill, `stroke:${slabRim};stroke-width:2.4`)}/>`
      );
    }

    // Shear plane subtle guide line when sliding or poised
    if (!isPull && crack <= 0.08) {
      parts.push(
        `<line x1="${f1(box.x + 10)}" y1="${f1(shearY)}" x2="${f1(box.x + box.w - 10)}" y2="${f1(shearY)}" `
        + `${stroke('var(--sim-stroke)', 1.8, 'stroke-dasharray:6 5;opacity:0.55')}/>`
      );
    }

    // 2. Pinned directional covalent pairs OR free non-directional electron sea
    if (this._pin) {
      const pairParts = [];
      for (const ed of edges) {
        const ca = cations[ed.a];
        const cb = cations[ed.b];
        if (!ca || !cb) continue;
        if (crack > 0.14 && ed.shear) {
          const mx = (ca.x + cb.x) / 2;
          const my = (ca.y + cb.y) / 2;
          pairParts.push(
            `<line x1="${f1(ca.x)}" y1="${f1(ca.y)}" x2="${f1(mx - 4)}" y2="${f1(my - 4)}" ${stroke('var(--sim-danger)', 3.2, 'stroke-dasharray:3 3')}/>`
            + `<line x1="${f1(mx + 4)}" y1="${f1(my + 4)}" x2="${f1(cb.x)}" y2="${f1(cb.y)}" ${stroke('var(--sim-danger)', 3.2, 'stroke-dasharray:3 3')}/>`
          );
        } else {
          pairParts.push(bondingPairSvg(ca.x, ca.y, cb.x, cb.y, {
            dotR: P ? 3.0 : 3.8,
            spread: P ? 5.8 : 7.6,
            mode: 'dots',
          }));
        }
      }
      parts.push(`<g>${pairParts.join('')}</g>`);
      parts.push(`<g${na('sea-hold')}></g>`);
    } else {
      const sea = seaElectrons(layout, {
        count: 24,
        phase: seaPhase,
        drift: slideFrac * 0.25,
        seed: 5113,
      });
      const dotR = P ? 4.0 : 5.0;
      const seaParts = sea.map((el) => electronDotSvg(el.x, el.y, { kind: 'sea', r: dotR })).join('');
      // Gentle all-direction attraction halo arcs along shear plane when slid/stretched
      let holdArcs = '';
      if (slideFrac > 0.2 || stretch > 0.2) {
        const cTop = cations.filter((c) => c.r === 1);
        for (let i = 1; i < cTop.length - 1; i += 2) {
          const ct = cTop[i];
          holdArcs += `<circle cx="${f1(ct.x)}" cy="${f1(ct.y)}" r="${f1(cationR + (P ? 3.5 : 5))}" ${stroke('var(--sim-electron)', 2.0, 'stroke-dasharray:4 4;opacity:0.7')}/>`;
        }
      }
      parts.push(focusGroup('sea-hold', holdArcs + seaParts));
    }

    // 3. Positive cations (+) — top 2 rows wrapped in data-narr="slide-layer"
    const signSize = P ? 16 : Math.max(15, Math.round(cationR * 1.15));
    const topParts = [];
    const botParts = [];
    for (const cat of cations) {
      const disc = cushionDiscSvg(cat.x, cat.y, cationR, 'var(--sim-series-8)', { lift: 2, rimW: 2 })
        + `<text x="${f1(cat.x)}" y="${f1(cat.y + 0.5)}" text-anchor="middle" dominant-baseline="central" `
        + `style="font-family:var(--sim-font-display,var(--sim-font));font-weight:800;font-size:${signSize}px;fill:var(--sim-bg-surface)">+</text>`;
      if (cat.topHalf) topParts.push(disc);
      else botParts.push(disc);
    }
    parts.push(`<g>${botParts.join('')}</g>`);
    parts.push(focusGroup('slide-layer', topParts.join('')));

    // 4. Jagged crack fissure when pinned pairs snap (data-narr="pair-crack")
    if (crack > 0.14) {
      const segs = 7;
      const segW = box.w / segs;
      let pathD = `M${f1(box.x - 4)} ${f1(shearY)}`;
      for (let si = 1; si <= segs; si++) {
        const jx = box.x + si * segW;
        const jy = shearY + (si % 2 === 0 ? -6.5 : 6.5) * crack;
        pathD += ` L${f1(jx)} ${f1(jy)}`;
      }
      parts.push(focusGroup('pair-crack', `<path d="${pathD}" ${stroke('var(--sim-danger)', 3.8)}/>`));
    } else {
      parts.push(`<g${na('pair-crack')}></g>`);
    }

    // 5. Hammer or Pull tool
    if (showHammer) {
      const hitX = box.x + (slideFrac > 0 ? slideFrac * layout.dx * 0.25 : 0);
      const hitY = shearY - dy * 0.6;
      parts.push(hammerSvg(hitX, hitY, {
        strike,
        angle: -30,
        scale: P ? 0.56 : 0.86,
        narr: 'hammer',
      }));
    } else {
      parts.push(`<g${na('hammer')}></g>`);
    }

    if (showPull) {
      parts.push(this._pullArrowsSvg(box, pull, P));
    } else {
      parts.push(`<g${na('wire-pull')}></g>`);
    }

    // 6. Compact bottom legend tag (portrait >= 16px; neutral in setup!)
    const footY = P ? Math.min(g.H - 11, box.y + box.h + 16) : (box.y + box.h + 19);
    const footFs = P ? 16 : 14;
    let footTxt = '';
    if (this._isSetupMode()) {
      footTxt = this._pin ? '24 ions · fixed neighbour pairs' : '24 + ions · 24 free electrons';
    } else if (this._pin) {
      footTxt = crack > 0.2 ? 'Directional pairs snapped along shear' : 'Fixed pairs link specific neighbours';
    } else if (isPull) {
      footTxt = P ? 'Elongates · sea holds all ions' : 'Layers shift along length · sea holds every ion';
    } else {
      footTxt = P ? 'Top rows shift 1 col · intact' : 'Top 2 rows slide 1 column right · lattice stays intact';
    }
    parts.push(
      `<text x="${f1(g.W / 2)}" y="${f1(footY)}" text-anchor="middle" `
      + `style="font-family:var(--sim-font);font-weight:700;font-size:${footFs}px;fill:var(--sim-label-muted)">${footTxt}</text>`
    );

    return parts.join('');
  }

  _restParams() {
    if (this._action === 'hammer') {
      return {
        slideFrac: 1.0,
        stretch: 0,
        crack: 0,
        strike: 0.72,
        pull: 0,
        seaPhase: 1.2,
        showHammer: true,
        showPull: false,
      };
    }
    if (this._action === 'pull') {
      return {
        slideFrac: 0,
        stretch: 1.0,
        crack: 0,
        strike: 0,
        pull: 1.0,
        seaPhase: 1.4,
        showHammer: false,
        showPull: true,
      };
    }
    if (this._action === 'crack') {
      return {
        slideFrac: 0.36,
        stretch: 0,
        crack: 1.0,
        strike: 0.78,
        pull: 0,
        seaPhase: 0,
        showHammer: true,
        showPull: false,
      };
    }
    return {
      slideFrac: 0,
      stretch: 0,
      crack: 0,
      strike: 0.08,
      pull: 0,
      seaPhase: 0.4,
      showHammer: true,
      showPull: false,
    };
  }

  paint(st) {
    this._syncButton();
    const g = this.geo(st);
    const parts = [];
    parts.push(depthFieldSvg(g.W, g.H, { pad: 5, rx: 16 }));
    parts.push(this._headerSvg(g));

    if (!this._anim) {
      parts.push(this._renderStageState(g, this._restParams()));
    } else {
      // Keep focus anchors in base SVG while live layer runs smooth strike/pull/crack
      parts.push(`<g${na('hammer')}></g><g${na('slide-layer')}></g><g${na('sea-hold')}></g><g${na('wire-pull')}></g><g${na('pair-crack')}></g>`);
    }

    return { svg: parts.join(''), over: '', head: '' };
  }

  animate(st, t) {
    const anim = this._anim;
    if (!anim) return;
    const g = this.geo(st);
    const u = clamp01(t / Math.max(0.01, anim.dur));
    let params;

    if (anim.kind === 'hammer') {
      const strikeU = u < 0.35 ? easeOut(u / 0.35) : (1 - (u - 0.35) * 0.43);
      const slideU = u < 0.22 ? 0 : easeOut((u - 0.22) / 0.78);
      params = {
        slideFrac: slideU * 1.0,
        stretch: 0,
        crack: 0,
        strike: clamp01(strikeU),
        pull: 0,
        seaPhase: 0.2 + u * 1.0,
        showHammer: true,
        showPull: false,
      };
    } else if (anim.kind === 'sea-hold') {
      params = {
        slideFrac: 1.0,
        stretch: 0,
        crack: 0,
        strike: 0.72,
        pull: 0,
        seaPhase: 0.3 + u * 1.5,
        showHammer: true,
        showPull: false,
      };
    } else if (anim.kind === 'pull') {
      const pullU = easeOut(u);
      params = {
        slideFrac: 0,
        stretch: pullU,
        crack: 0,
        strike: 0,
        pull: pullU,
        seaPhase: 0.2 + u * 1.2,
        showHammer: false,
        showPull: true,
      };
    } else {
      // crack
      const strikeU = u < 0.32 ? easeOut(u / 0.32) : (1 - (u - 0.32) * 0.32);
      const crackU = u < 0.24 ? 0 : easeOut((u - 0.24) / 0.76);
      params = {
        slideFrac: crackU * 0.36,
        stretch: 0,
        crack: crackU,
        strike: clamp01(strikeU),
        pull: 0,
        seaPhase: 0,
        showHammer: true,
        showPull: false,
      };
    }

    const liveGrp = this.live.shape('ls-live', 'g', {
      html: this._renderStageState(g, params),
    });
    this.live.attrs(liveGrp, { opacity: '1' });
  }

  testState() {
    const rest = this._restParams();
    return {
      step: this.stepIndex,
      setupMode: this._isSetupMode(),
      poised: this._action === 'poised',
      setupBeat: this._setupBeat,
      world: this._worldId,
      pin: this._pin,
      pushed: this._pushed,
      action: this._action,
      slideFrac: rest.slideFrac,
      stretch: rest.stretch,
      crack: rest.crack,
      animating: !!this._anim,
    };
  }

  css() {
    return BOND_CSS + METAL_CSS + QUILL_HOST_CSS + (this._narrCss || '') + `
.ls-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: var(--sim-space-2, 8px);
  padding: 4px var(--sim-space-1, 4px) 2px;
}
.ls-btn {
  min-height: 44px;
  min-width: 136px;
  padding: 0 20px;
  border-radius: 999px;
  border: 2.5px solid var(--sim-accent);
  background: var(--sim-accent);
  color: var(--sim-ink-on-accent, var(--sim-bg-surface));
  font: 800 15px/1 var(--sim-font);
  box-shadow: 0 3px 0 color-mix(in oklab, var(--sim-accent) 55%, black);
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
.ls-btn:focus-visible {
  outline: 3px solid var(--sim-accent);
  outline-offset: 2px;
}
.ls-bar--p .ls-btn {
  font-size: 16px;
}
`;
  }
}
