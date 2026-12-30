/**
 * HammerMetalLabScene - Interactive Quill-look SVG companion simulation for
 * sciadv-bonding L03 Socratic episode (ep-l03-hammer-metal).
 *
 * Compares two competing bonding models of a solid metal under a sideways hammer push:
 *  - 'Fixed pairs': 4x4 lattice held by fixed directional shared pairs between neighbours.
 *    Under a hammer strike, directional pairs along the shear plane snap and the slab cracks.
 *  - 'Electron sea': 4x4 lattice of fixed positive ions (+) surrounded by a shared sea of
 *    16 delocalised electrons. Under a hammer strike, the top 2 rows slide 1 column right
 *    while the non-directional electron sea flows around them and holds the slab intact.
 *
 * Also supports a coaching highlight mode ('trapped') showing outer electrons stuck in tight
 * orbits on individual atoms so learners can contrast trapped electrons vs a shared sea.
 *
 * Strict Socratic v0.3 contract:
 *  - SvgScene with PORTRAIT_BREAKPOINT_PX = 420 and stageHeight(st) <= 324 landscape.
 *  - Zero hardcoded colors (#hex/rgb/rgba); theme tokens only.
 *  - Zero visual spoilers in setup-poised (no crack, no sea, no slide arrows, no cue pill).
 *  - Direct SVG tap parity on hammer/slab gated by this._guard('action').
 *  - onControlChange gated by if (!this._applyingEpisodeState && !this._guard(id)) return.
 *  - applyWorldParams(p) handles non-CONTROLS params (highlight).
 */
import { SvgScene, fill, stroke, shade } from 'simulations/base/kit/SimSvg.js';
import { clamp01 } from 'simulations/base/kit/SimLook.js';
import { reducedMotion } from 'simulations/base/kit/SimAnim.js';
import { BOND_CSS, depthFieldSvg, cushionDiscSvg, electronDotSvg, bondingPairSvg } from '../shared/BondingAtoms.js';
import { METAL_CSS, latticeLayout, seaElectrons, hammerSvg } from '../shared/MetalLattice.js';

const f1 = (v) => (Number.isFinite(v) ? v : 0).toFixed(1);
const easeOut = (u) => 1 - Math.pow(1 - clamp01(u), 3);

export class HammerMetalLabScene extends SvgScene {
  static CONTINUOUS = false;
  static WIDTH = 620;
  static HEIGHT = 284;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 408;
  static PORTRAIT_BREAKPOINT_PX = 420;

  static CONTROLS = [
    {
      id: 'model',
      type: 'segmented',
      label: 'Bond model',
      default: 'Fixed pairs',
      options: ['Fixed pairs', 'Electron sea'],
    },
    {
      id: 'action',
      type: 'segmented',
      label: 'Hammer test',
      default: 'Poised',
      options: ['Poised', 'Strike'],
    },
  ];

  static EPISODE_STATES = {
    'setup-poised': {
      params: { model: 'Fixed pairs', action: 'Poised', highlight: 'none' },
      interactiveControls: [],
      ariaLabel: 'A four by four grid of metal atoms joined by fixed neighbour shared pairs, with a hammer poised beside the top layer. No movement or outcome is shown.',
    },
    'observe-fixed-pairs': {
      params: { model: 'Fixed pairs', action: 'Poised', highlight: 'none' },
      interactiveControls: ['action'],
      observations: {
        action: {
          Poised: { en: 'Reset the hammer to poised beside the fixed-pair lattice' },
          Strike: { en: 'Struck the fixed-pair metal with the hammer' },
        },
      },
      ariaLabel: 'A four by four grid of metal atoms joined by fixed neighbour pairs with a poised hammer. Tap the hammer or choose Strike to test what happens.',
    },
    'coach-elastic-pairs': {
      params: { model: 'Fixed pairs', action: 'Strike', highlight: 'crack' },
      interactiveControls: ['action'],
      observations: {
        action: {
          Poised: { en: 'Reset the hammer to poised' },
          Strike: { en: 'Tested the fixed-pair metal under the hammer' },
        },
      },
      ariaLabel: 'The fixed-pair metal after a hammer strike, showing broken directional bonds along the shear plane and a jagged crack splitting the slab.',
    },
    'coach-trapped-electrons': {
      params: { model: 'Fixed pairs', action: 'Poised', highlight: 'trapped' },
      interactiveControls: ['model', 'action'],
      observations: {
        model: {
          'Fixed pairs': { en: 'Viewed the fixed-pair model' },
          'Electron sea': { en: 'Switched to the shared electron sea model' },
        },
        action: {
          Poised: { en: 'Reset the hammer to poised' },
          Strike: { en: 'Tested the hammer on the lattice' },
        },
      },
      ariaLabel: 'A metal lattice showing electrons trapped on individual atoms compared with switching to the shared electron sea.',
    },
    'observe-electron-sea': {
      params: { model: 'Electron sea', action: 'Poised', highlight: 'none' },
      interactiveControls: ['model', 'action'],
      observations: {
        model: {
          'Fixed pairs': { en: 'Switched to the fixed-pair model' },
          'Electron sea': { en: 'Switched to the electron sea model' },
        },
        action: {
          Poised: { en: 'Reset the hammer to poised' },
          Strike: { en: 'Struck the electron sea lattice with the hammer' },
        },
      },
      ariaLabel: 'A four by four grid of positive metal ions surrounded by a shared sea of free electrons, with a hammer poised beside the top layer. Tap the hammer or choose Strike to test what happens.',
    },
    'coach-sea-slide': {
      params: { model: 'Electron sea', action: 'Poised', highlight: 'none' },
      interactiveControls: ['action'],
      observations: {
        action: {
          Poised: { en: 'Reset the hammer to poised' },
          Strike: { en: 'Struck the electron sea lattice to watch the layers slide' },
        },
      },
      ariaLabel: 'Positive metal ions in a shared electron sea with the hammer poised to push the top two rows sideways.',
    },
    'summary-sea-holds': {
      params: { model: 'Electron sea', action: 'Strike', highlight: 'sea' },
      interactiveControls: [],
      ariaLabel: 'Positive metal ions after a hammer strike in the electron sea model: the top two rows have slid one column right while the shared electron sea surrounds and holds every ion intact.',
    },
  };

  static ARIA_LABEL = 'Interactive metal bonding lab comparing fixed covalent pairs against a shared electron sea under a hammer strike.';

  _guard(id) {
    if (this._episodeInteractiveControls == null) return true;
    return this._episodeInteractiveControls.includes(id);
  }

  async setup() {
    this._model = 'Fixed pairs';
    this._action = 'Poised';
    this._highlight = 'none';
    this._anim = null;
    this._animGen = 0;

    await super.setup();

    this._onSvgClick = (e) => {
      if (!(e.target instanceof Element)) return;
      const replayHit = e.target.closest('[data-hit="replay"]');
      if (replayHit) {
        this._replayCurrent();
        return;
      }
      if (!this._guard('action')) return;
      const hit = e.target.closest('[data-hit="strike"]');
      if (!hit) return;
      const nextAct = this._action === 'Strike' ? 'Poised' : 'Strike';
      this._setControlFromUser('action', nextAct);
    };
    this.root?.addEventListener('click', this._onSvgClick);
    this.repaint();
  }

  destroy() {
    this.root?.removeEventListener('click', this._onSvgClick);
    super.destroy();
  }

  stageHeight(st) {
    return st.portrait ? 384 : 260;
  }

  _replayCurrent() {
    this._animGen += 1;
    this.clockReset();
    this._anim = null;
    if (this._action === 'Strike') {
      this._startAnim(this._model === 'Electron sea' ? 'slide' : 'crack', 0.95);
    } else if (this._highlight === 'trapped' && this._model !== 'Electron sea') {
      this._startAnim('trapped', 1.25);
    } else if (this._model === 'Electron sea') {
      this._startAnim('sea-idle', 1.15);
    }
    this.repaint();
  }

  _setControlFromUser(id, value) {
    if (id === 'model') {
      this._model = value === 'Electron sea' ? 'Electron sea' : 'Fixed pairs';
      this._highlight = 'none';
    } else if (id === 'action') {
      this._action = value === 'Strike' ? 'Strike' : 'Poised';
    }
    this._animGen += 1;
    this.clockReset();
    this._anim = null;
    if (this._action === 'Strike') {
      this._startAnim(this._model === 'Electron sea' ? 'slide' : 'crack', 0.95);
    } else if (this._model === 'Electron sea') {
      this._startAnim('sea-idle', 1.15);
    }
    this.recordObservation(id, value);
    this.repaint();
    this.requestUiUpdate?.();
  }

  onControlChange(id, v) {
    if (!this._applyingEpisodeState && !this._guard(id)) return;
    if (id === 'model') {
      this._model = v === 'Electron sea' ? 'Electron sea' : 'Fixed pairs';
      if (!this._applyingEpisodeState) this._highlight = 'none';
    } else if (id === 'action') {
      this._action = v === 'Strike' ? 'Strike' : 'Poised';
    }

    this._animGen += 1;
    this.clockReset();
    this._anim = null;

    if (!this._applyingEpisodeState) {
      if (this._action === 'Strike') {
        this._startAnim(this._model === 'Electron sea' ? 'slide' : 'crack', 0.95);
      } else if (this._model === 'Electron sea') {
        this._startAnim('sea-idle', 1.15);
      }
      this.recordObservation(id, v);
    }
    this.repaint();
    this.requestUiUpdate?.();
  }

  applyWorldParams(p) {
    if (!p || typeof p !== 'object') return;
    if (typeof p.highlight === 'string') {
      this._highlight = p.highlight;
    }
    if (typeof p.model === 'string') {
      this._model = p.model === 'Electron sea' ? 'Electron sea' : 'Fixed pairs';
    }
    if (typeof p.action === 'string') {
      this._action = p.action === 'Strike' ? 'Strike' : 'Poised';
    }
    this._animGen += 1;
    this.clockReset();
    this._anim = null;

    // Animate coaching & summary entries (never spoil setup-poised!)
    if (this._action === 'Strike') {
      this._startAnim(this._model === 'Electron sea' ? 'slide' : 'crack', 0.95);
    } else if (this._highlight === 'trapped' && this._model !== 'Electron sea') {
      this._startAnim('trapped', 1.25);
    } else if (this._model === 'Electron sea') {
      this._startAnim('sea-idle', 1.15);
    }
    this.repaint();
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

  _restParams() {
    const isSea = this._model === 'Electron sea';
    const isStrike = this._action === 'Strike';
    if (!isStrike) {
      return {
        slideFrac: 0,
        crack: 0,
        strike: 0.06,
        seaPhase: 0.4,
        impact: 0,
      };
    }
    if (isSea) {
      return {
        slideFrac: 1.0,
        crack: 0,
        strike: 0.72,
        seaPhase: 1.4,
        impact: 0,
      };
    }
    return {
      slideFrac: 0.34,
      crack: 1.0,
      strike: 0.78,
      seaPhase: 0,
      impact: 0,
    };
  }

  _showReplay() {
    return this._action === 'Strike' || (this._highlight === 'trapped' && this._model !== 'Electron sea');
  }

  _bannerSvg(W, P) {
    const hasReplay = this._showReplay();
    const cx = hasReplay ? (P ? W / 2 - 20 : W / 2 - 26) : W / 2;
    const y = P ? 8 : 6;
    const h = P ? 32 : 28;
    const fs = 15;
    const isSea = this._model === 'Electron sea';
    const isStrike = this._action === 'Strike';
    const isTrapped = !isSea && this._highlight === 'trapped';

    let text = '4 \u00d7 4 fixed-pair model \u00b7 poised';
    let accent = 'var(--sim-stroke)';
    let bg = 'var(--sim-bg-surface)';

    if (isTrapped && !isStrike) {
      text = P ? 'Trapped electrons on atoms' : 'Trapped electrons stay on own atoms';
      accent = 'var(--sim-warning)';
      bg = 'color-mix(in oklab, var(--sim-warning) 14%, var(--sim-bg-surface))';
    } else if (!isSea && !isStrike) {
      text = P ? 'Fixed pairs \u00b7 poised' : '4 \u00d7 4 fixed-pair model \u00b7 poised';
    } else if (!isSea && isStrike) {
      text = P ? 'Fixed pairs snap \u00b7 cracks' : 'Fixed pairs snap \u00b7 lattice cracks';
      accent = 'var(--sim-danger)';
      bg = 'color-mix(in oklab, var(--sim-danger) 14%, var(--sim-bg-surface))';
    } else if (isSea && !isStrike) {
      text = P ? 'Electron sea \u00b7 poised' : '4 \u00d7 4 electron sea model \u00b7 poised';
      accent = 'var(--sim-electron)';
      bg = 'color-mix(in oklab, var(--sim-electron) 12%, var(--sim-bg-surface))';
    } else {
      text = P ? 'Sea holds \u00b7 top rows slide' : 'Electron sea holds \u00b7 top rows slide';
      accent = 'var(--sim-good)';
      bg = 'color-mix(in oklab, var(--sim-good) 14%, var(--sim-bg-surface))';
    }

    const maxW = hasReplay ? W - (P ? 62 : 76) : W - 24;
    const w = Math.min(maxW, Math.max(P ? 220 : 280, text.length * 9.0 + 30));
    const x = cx - w / 2;
    let out = `<g>`
      + `<rect x="${f1(x)}" y="${f1(y + 3)}" width="${f1(w)}" height="${f1(h)}" rx="999" ${fill(shade(accent, 56), 'opacity:0.45')}/>`
      + `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" rx="999" ${fill(bg, `stroke:${accent};stroke-width:2.2`)}/>`
      + `<text x="${f1(cx)}" y="${f1(y + h / 2 + 0.5)}" text-anchor="middle" dominant-baseline="central" `
      + `style="font-family:var(--sim-font-display,var(--sim-font));font-weight:800;font-size:${fs}px;fill:var(--sim-label)">${text}</text>`
      + `</g>`;

    if (hasReplay) {
      const r = 14;
      const rx = W - (P ? 24 : 28);
      const ry = y + h / 2;
      out += `<g data-hit="replay" role="button" aria-label="Replay animation" style="cursor:pointer">`
        + `<circle cx="${f1(rx)}" cy="${f1(ry + 2.5)}" r="${r}" ${fill(shade('var(--sim-stroke)', 56), 'opacity:0.45')}/>`
        + `<circle cx="${f1(rx)}" cy="${f1(ry)}" r="${r}" ${fill('var(--sim-bg-surface)', 'stroke:var(--sim-stroke);stroke-width:2')}/>`
        + `<path d="M${f1(rx + 4.8)} ${f1(ry - 3.6)} A6 6 0 1 0 ${f1(rx + 5.6)} ${f1(ry + 2.2)}" ${stroke('var(--sim-label)', 2.2)}/>`
        + `<path d="M${f1(rx + 1.8)} ${f1(ry - 5.2)} L${f1(rx + 6.0)} ${f1(ry - 3.4)} L${f1(rx + 3.4)} ${f1(ry + 0.6)}" ${stroke('var(--sim-label)', 2.2)}/>`
        + `</g>`;
    }

    return out;
  }

  _renderStage(W, H, P, params) {
    const { slideFrac, crack, strike, seaPhase, impact = 0 } = params;
    const isSea = this._model === 'Electron sea';
    const isTrapped = !isSea && this._highlight === 'trapped';
    const canStrike = this._guard('action');

    const slabW = P ? 210 : 300;
    const slabH = P ? 214 : 162;
    const slabX = P ? 104 : 186;
    const slabY = P ? 66 : 44;
    const cationR = 12.5;

    const layout = latticeLayout(slabX, slabY, slabW, slabH, {
      rows: 4,
      cols: 4,
      padX: P ? 20 : 28,
      padY: P ? 18 : 14,
      slideRows: 2,
      slideFrac,
      crack,
      cationR,
    });

    const { cations, edges, box, shearY, dy } = layout;
    const parts = [];

    // 1. Metal slab body
    const slabFill = isSea
      ? 'color-mix(in oklab, var(--sim-bg-surface) 80%, var(--sim-electron))'
      : 'color-mix(in oklab, var(--sim-bg-surface) 86%, var(--sim-warning))';
    const slabRim = isSea
      ? 'color-mix(in oklab, var(--sim-stroke) 85%, var(--sim-label))'
      : 'color-mix(in oklab, var(--sim-warning) 60%, var(--sim-stroke))';
    const slabLip = shade('var(--sim-stroke)', 56);

    const hitAttr = canStrike ? ' data-hit="strike" style="cursor:pointer"' : '';

    if (crack > 0.08) {
      const gap = crack * 11;
      const topH = Math.max(24, shearY - box.y - gap * 0.5);
      const botY = shearY + gap * 0.5;
      const botH = Math.max(24, box.y + box.h - botY);
      const shiftX = crack * 10;
      parts.push(
        `<g${hitAttr}>`
        + `<rect x="${f1(box.x + shiftX)}" y="${f1(box.y)}" width="${f1(box.w - shiftX)}" height="${f1(topH)}" rx="12" ${fill(slabFill, `stroke:${slabRim};stroke-width:2.2`)}/>`
        + `<rect x="${f1(box.x)}" y="${f1(botY + 3.5)}" width="${f1(box.w)}" height="${f1(botH)}" rx="12" ${fill(slabLip, 'opacity:0.6')}/>`
        + `<rect x="${f1(box.x)}" y="${f1(botY)}" width="${f1(box.w)}" height="${f1(botH)}" rx="12" ${fill(slabFill, `stroke:${slabRim};stroke-width:2.2`)}/>`
        + `</g>`
      );
    } else {
      parts.push(
        `<g${hitAttr}>`
        + `<rect x="${f1(box.x)}" y="${f1(box.y + 4)}" width="${f1(box.w)}" height="${f1(box.h)}" rx="14" ${fill(slabLip, 'opacity:0.6')}/>`
        + `<rect x="${f1(box.x)}" y="${f1(box.y)}" width="${f1(box.w)}" height="${f1(box.h)}" rx="14" ${fill(slabFill, `stroke:${slabRim};stroke-width:2.4`)}/>`
        + `</g>`
      );
    }

    // Shear plane guide line when poised or sliding intact
    if (crack <= 0.08) {
      parts.push(
        `<line x1="${f1(box.x + 10)}" y1="${f1(shearY)}" x2="${f1(box.x + box.w - 10)}" y2="${f1(shearY)}" `
        + `${stroke('var(--sim-stroke)', 1.8, 'stroke-dasharray:6 5')}/>`
      );
    }

    // 2. Bonds: fixed covalent pairs, trapped electrons, or free electron sea
    if (isTrapped) {
      // Show trapped electrons orbiting individual atoms (no shared sea)
      const sea = seaElectrons(layout, { count: 16, phase: seaPhase, trapped: true, seed: 3109 });
      const dotR = P ? 4.2 : 4.8;
      for (const cat of cations) {
        parts.push(`<circle cx="${f1(cat.x)}" cy="${f1(cat.y)}" r="${f1(cationR + 5.5)}" ${stroke('var(--sim-warning)', 1.8, 'stroke-dasharray:3 3')}/>`);
      }
      parts.push(sea.map((el) => electronDotSvg(el.x, el.y, { kind: 'sea', r: dotR })).join(''));
    } else if (!isSea) {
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
            + `<path d="M${f1(mx - 4.5)} ${f1(my - 4.5)} L${f1(mx + 4.5)} ${f1(my + 4.5)} M${f1(mx + 4.5)} ${f1(my - 4.5)} L${f1(mx - 4.5)} ${f1(my + 4.5)}" ${stroke('var(--sim-danger)', 2.2)}/>`
          );
        } else {
          pairParts.push(bondingPairSvg(ca.x, ca.y, cb.x, cb.y, {
            dotR: P ? 3.2 : 3.8,
            spread: P ? 6.0 : 7.6,
            mode: 'dots',
          }));
        }
      }
      parts.push(`<g>${pairParts.join('')}</g>`);
    } else {
      const sea = seaElectrons(layout, {
        count: 16,
        phase: seaPhase,
        drift: slideFrac * 0.28,
        seed: 5113,
      });
      const dotR = P ? 4.4 : 5.0;
      let holdArcs = '';
      if (slideFrac > 0.25) {
        const cTop = cations.filter((c) => c.r === 1);
        for (const ct of cTop) {
          holdArcs += `<circle cx="${f1(ct.x)}" cy="${f1(ct.y)}" r="${f1(cationR + 4.5)}" ${stroke('var(--sim-electron)', 2.0, 'stroke-dasharray:4 4')}/>`;
        }
      }
      parts.push(holdArcs + sea.map((el) => electronDotSvg(el.x, el.y, { kind: 'sea', r: dotR })).join(''));
    }

    // 3. Metal atoms (neutral in fixed-pair model, '+' cations in electron sea model)
    const cationCol = isSea ? 'var(--sim-series-8)' : 'var(--sim-series-2)';
    const signSize = 16;
    const atomParts = [];
    for (const cat of cations) {
      atomParts.push(cushionDiscSvg(cat.x, cat.y, cationR, cationCol, { lift: 2, rimW: 2 }));
      if (isSea) {
        atomParts.push(
          `<text x="${f1(cat.x)}" y="${f1(cat.y + 0.5)}" text-anchor="middle" dominant-baseline="central" `
          + `style="font-family:var(--sim-font-display,var(--sim-font));font-weight:800;font-size:${signSize}px;fill:var(--sim-bg-surface)">+</text>`
        );
      }
    }
    parts.push(`<g${hitAttr}>${atomParts.join('')}</g>`);

    // Slide-direction indicator when electron sea shifts intact
    if (isSea && slideFrac > 0.35 && !P) {
      const ax0 = box.x + box.w + 14;
      const ax1 = ax0 + 34 * clamp01((slideFrac - 0.35) / 0.65);
      const ay = box.y + (shearY - box.y) * 0.5;
      parts.push(
        `<g>`
        + `<line x1="${f1(ax0)}" y1="${f1(ay)}" x2="${f1(ax1)}" y2="${f1(ay)}" ${stroke('var(--sim-good)', 3.2)}/>`
        + `<path d="M${f1(ax1 - 7)} ${f1(ay - 5)} L${f1(ax1 + 1)} ${f1(ay)} L${f1(ax1 - 7)} ${f1(ay + 5)}" ${stroke('var(--sim-good)', 3.2)}/>`
        + `<text x="${f1(ax0 + 22)}" y="${f1(ay + 22)}" text-anchor="middle" `
        + `style="font-family:var(--sim-font);font-weight:800;font-size:15px;fill:var(--sim-good)">+1 col</text>`
        + `</g>`
      );
    }

    // 4. Jagged crack fissure when pinned pairs snap
    if (crack > 0.14) {
      const segs = 7;
      const segW = box.w / segs;
      let pathD = `M${f1(box.x - 4)} ${f1(shearY)}`;
      for (let si = 1; si <= segs; si++) {
        const jx = box.x + si * segW;
        const jy = shearY + (si % 2 === 0 ? -6.5 : 6.5) * crack;
        pathD += ` L${f1(jx)} ${f1(jy)}`;
      }
      parts.push(`<path d="${pathD}" ${stroke('var(--sim-danger)', 3.8)}/>`);
    }

    // 5. Hammer poised or striking top layer + transient impact burst
    const hitX = box.x - (P ? 6 : 12) + (slideFrac > 0 ? slideFrac * layout.dx * 0.18 : 0);
    const hitY = shearY - dy * 0.58;
    if (impact > 0.05) {
      const r1 = 8 + impact * 10;
      const r2 = 15 + impact * 14;
      const burstCol = isSea ? 'var(--sim-electron)' : 'var(--sim-danger)';
      const op = (1 - impact * 0.7).toFixed(2);
      parts.push(
        `<g style="opacity:${op}">`
        + `<line x1="${f1(hitX + 4)}" y1="${f1(hitY - r1)}" x2="${f1(hitX + 4)}" y2="${f1(hitY - r2)}" ${stroke(burstCol, 2.6)}/>`
        + `<line x1="${f1(hitX + 10)}" y1="${f1(hitY - r1 * 0.6)}" x2="${f1(hitX + 18)}" y2="${f1(hitY - r2 * 0.7)}" ${stroke(burstCol, 2.6)}/>`
        + `<line x1="${f1(hitX + 10)}" y1="${f1(hitY + r1 * 0.6)}" x2="${f1(hitX + 18)}" y2="${f1(hitY + r2 * 0.7)}" ${stroke(burstCol, 2.6)}/>`
        + `</g>`
      );
    }
    parts.push(
      `<g${hitAttr}>`
      + hammerSvg(hitX, hitY, {
        strike,
        angle: -26,
        scale: P ? 0.62 : 0.86,
        narr: 'hammer',
      })
      + `</g>`
    );

    // 6. Bottom status caption OR interactive cue pill (only when _guard('action') is true!)
    const footY = H - (P ? 22 : 16);
    if (canStrike && this._action === 'Poised') {
      const cueTxt = P ? 'Tap hammer or Strike' : 'Tap the hammer or choose Strike below';
      const cw = Math.min(W - 24, cueTxt.length * 8.6 + 32);
      const cx = W / 2;
      const ch = 26;
      const cy = footY - ch / 2;
      parts.push(
        `<g data-hit="strike" style="cursor:pointer">`
        + `<rect x="${f1(cx - cw / 2)}" y="${f1(cy)}" width="${f1(cw)}" height="${ch}" rx="999" ${fill('var(--sim-accent)', 'stroke:var(--sim-stroke);stroke-width:1.6')}/>`
        + `<text x="${f1(cx)}" y="${f1(cy + ch / 2 + 0.5)}" text-anchor="middle" dominant-baseline="central" `
        + `style="font-family:var(--sim-font);font-weight:800;font-size:15px;fill:var(--sim-bg-surface)">${cueTxt}</text>`
        + `</g>`
      );
    } else {
      let footTxt = '16 metal atoms \u00b7 fixed neighbour pairs';
      if (isTrapped) {
        footTxt = P ? 'Electrons locked on own atoms' : 'Each electron locked to one atom \u00b7 no shared sea';
      } else if (!isSea && crack > 0.2) {
        footTxt = P ? 'Directional pairs snapped' : 'Directional pairs snapped along the shear plane';
      } else if (isSea && slideFrac > 0.2) {
        footTxt = P ? 'Top rows slid \u00b7 sea holds' : 'Top 2 rows slid 1 column \u00b7 electron sea holds every ion';
      } else if (isSea) {
        footTxt = P ? '16 + ions \u00b7 16 free sea electrons' : '16 positive ions (+) \u00b7 16 delocalised sea electrons';
      }
      parts.push(
        `<text x="${f1(W / 2)}" y="${f1(footY)}" text-anchor="middle" `
        + `style="font-family:var(--sim-font);font-weight:700;font-size:15px;fill:var(--sim-label-muted)">${footTxt}</text>`
      );
    }

    return parts.join('');
  }

  paint(st) {
    const P = st.portrait;
    const W = st.W;
    const H = st.H;
    const parts = [
      depthFieldSvg(W, H, { pad: 5, rx: 16 }),
      this._bannerSvg(W, P),
    ];
    if (!this._anim) {
      parts.push(this._renderStage(W, H, P, this._restParams()));
    }
    return { svg: parts.join(''), over: '', head: '' };
  }

  animate(st, t) {
    const anim = this._anim;
    if (!anim) return;
    const u = clamp01(t / Math.max(0.01, anim.dur));
    let params;
    if (anim.kind === 'slide') {
      const strikeU = u < 0.35 ? easeOut(u / 0.35) : (1 - (u - 0.35) * 0.43);
      const slideU = u < 0.22 ? 0 : easeOut((u - 0.22) / 0.78);
      const impact = u > 0.2 && u < 0.55 ? Math.sin(((u - 0.2) / 0.35) * Math.PI) : 0;
      params = {
        slideFrac: slideU * 1.0,
        crack: 0,
        strike: clamp01(strikeU),
        seaPhase: 0.4 + u * 1.0,
        impact,
      };
    } else if (anim.kind === 'trapped') {
      params = {
        slideFrac: 0,
        crack: 0,
        strike: 0.06,
        seaPhase: 0.4 + u * 3.6,
        impact: 0,
      };
    } else if (anim.kind === 'sea-idle') {
      params = {
        slideFrac: 0,
        crack: 0,
        strike: 0.06,
        seaPhase: 0.4 + u * 1.2,
        impact: 0,
      };
    } else {
      const strikeU = u < 0.32 ? easeOut(u / 0.32) : (1 - (u - 0.32) * 0.32);
      const crackU = u < 0.24 ? 0 : easeOut((u - 0.24) / 0.76);
      const impact = u > 0.2 && u < 0.55 ? Math.sin(((u - 0.2) / 0.35) * Math.PI) : 0;
      params = {
        slideFrac: crackU * 0.34,
        crack: crackU,
        strike: clamp01(strikeU),
        seaPhase: 0,
        impact,
      };
    }
    const grp = this.live.shape('hm-live', 'g', {
      html: this._renderStage(st.W, st.H, st.portrait, params),
    });
    this.live.attrs(grp, { opacity: '1' });
  }

  testState() {
    const rest = this._restParams();
    return {
      model: this._model,
      action: this._action,
      highlight: this._highlight,
      slideFrac: rest.slideFrac,
      crack: rest.crack,
      animating: !!this._anim,
    };
  }

  css() {
    return BOND_CSS + METAL_CSS;
  }
}
