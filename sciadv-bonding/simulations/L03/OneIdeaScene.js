/**
 * OneIdeaScene - Quill-look SVG synthesis scene for L03 blk-l03-s10 (3 beats).
 *
 * Five compact Quill structure panels side-by-side unifying all three lessons:
 *  - panel-hf:    H-F (1 shared bond pair + 6 F lone dots -> H=2, F=8)
 *  - panel-bf3:   BF3 (3 shared bond pairs + ALL 18 F lone dots -> B=6, every F=8)
 *  - panel-sf6:   SF6 (6 shared bond pairs + ALL 36 F lone dots -> S=12, every F=8)
 *  - panel-no:    NO  (2 shared bond pairs + 2 O lone pairs + 1 N lone pair + 1 rose unpaired dot -> N=7, O=8)
 *  - panel-metal: Metal sea (4x6 = 24 '+' cations + 24 blue sea dots)
 *
 * Beats (CONTINUOUS = false, settles cleanly at rest):
 *  - b0: spotlight animates onto panel-hf (gentle scale/glow pulse, others softly dimmed).
 *  - b1: spotlight sweeps across panel-bf3 -> panel-sf6 -> panel-no, ending with all 3 exceptions lit.
 *  - b2: spotlight shifts onto panel-metal (live drifting sea sweep), then all 5 panels illuminate evenly.
 *
 * Inline controls: Spotlight next / Show all (>= 44px).
 * Exact data-narr IDs: panel-hf, panel-bf3, panel-sf6, panel-no, panel-metal.
 * Theme tokens only (zero hex/rgb/rgba). Portrait SVG text >= 18px design font-size.
 */
import { SvgScene, fill, stroke, shade } from 'simulations/base/kit/SimSvg.js';
import { clamp01, mulberry32 } from 'simulations/base/kit/SimLook.js';
import { reducedMotion } from 'simulations/base/kit/SimAnim.js';
import { na } from 'simulations/base/kit/SimNarration.js';
import {
  BOND_CSS,
  depthFieldSvg,
  cushionDiscSvg,
  atomDiscSvg,
  bondingPairSvg,
  lonePairSvg,
  unpairedDotSvg,
} from '../shared/BondingAtoms.js';
import { wireNarrationFocus } from '../shared/QuillHost.js';

const MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
];

const PANEL_ORDER = ['hf', 'bf3', 'sf6', 'no', 'metal'];
const NARR_IDS = ['panel-hf', 'panel-bf3', 'panel-sf6', 'panel-no', 'panel-metal'];
const RAD = Math.PI / 180;
const TAU = Math.PI * 2;

const f1 = (v) => (Number.isFinite(v) ? v : 0).toFixed(1);
const easeOut = (t) => 1 - (1 - clamp01(t)) ** 3;

function panelChromeSvg(box, title, tag, { active, dim, pulse = 0, portrait, accent }) {
  const op = dim ? 0.42 : 1;
  const cx = box.x + box.w / 2;
  const cy = box.y + box.h / 2;
  const scale = active && pulse > 0 ? 1 + pulse * 0.024 : 1;
  const rimCol = active ? accent : 'var(--sim-stroke)';
  const rimW = active ? 2.8 : 1.8;
  const bg = active
    ? `color-mix(in oklab, ${accent} 10%, var(--sim-bg-surface))`
    : 'var(--sim-bg-surface)';
  const titleFs = portrait ? 18 : 16;
  const tagFs = portrait ? 18 : 15;
  const headY = box.y + (portrait ? 18 : 17);

  const glow = active
    ? `<rect x="${f1(box.x - 3)}" y="${f1(box.y - 3)}" width="${f1(box.w + 6)}" height="${f1(box.h + 6)}" rx="16" ${fill(`color-mix(in oklab, ${accent} ${Math.round(14 + pulse * 14)}%, transparent)`)}/>`
    : '';

  const tr = scale !== 1
    ? ` transform="translate(${f1(cx)} ${f1(cy)}) scale(${scale.toFixed(4)}) translate(${f1(-cx)} ${f1(-cy)})"`
    : '';

  return {
    open: `<g style="opacity:${op.toFixed(2)}"${tr}>`
      + glow
      + `<rect x="${f1(box.x)}" y="${f1(box.y + 3)}" width="${f1(box.w)}" height="${f1(box.h)}" rx="13" ${fill(shade('var(--sim-stroke)', 56), 'opacity:0.45')}/>`
      + `<rect x="${f1(box.x)}" y="${f1(box.y)}" width="${f1(box.w)}" height="${f1(box.h)}" rx="13" ${fill(bg, `stroke:${rimCol};stroke-width:${rimW}`)}/>`
      + `<text x="${f1(box.x + 10)}" y="${f1(headY)}" dominant-baseline="central" `
      + `style="font-family:var(--sim-font-display,var(--sim-font));font-weight:800;font-size:${titleFs}px;fill:var(--sim-label)">${title}</text>`
      + `<text x="${f1(box.x + box.w - 10)}" y="${f1(headY)}" text-anchor="end" dominant-baseline="central" `
      + `style="font-family:var(--sim-font-display,var(--sim-font));font-weight:800;font-size:${tagFs}px;fill:${accent}">${tag}</text>`,
    close: '</g>',
  };
}

/** HF panel: 1 bond pair (2 dots) + 3 F lone pairs (6 lone dots) = 8 valence electrons. */
function drawHfContent(box, P) {
  const cy = box.y + box.h * 0.60;
  const cx = box.x + box.w * 0.50;
  const sep = P ? 36 : 38;
  const hx = cx - sep;
  const fx = cx + sep * 0.85;
  const rH = P ? 15 : 16;
  const rF = P ? 16 : 17;
  const fSize = P ? 18 : 16;
  const dotR = P ? 4.2 : 4.4;
  const loneDist = rF + 11;

  const parts = [];
  parts.push(bondingPairSvg(hx, cy, fx, cy, { order: 1, mode: 'dots', dotR, spread: 10 }));
  for (const ang of [-Math.PI / 2, 0, Math.PI / 2]) {
    parts.push(`<g data-hf-lone="1">${lonePairSvg(fx, cy, ang, loneDist, { r: dotR * 0.92, spread: 9.5, capsule: true })}</g>`);
  }
  parts.push(atomDiscSvg(hx, cy, 'H', { r: rH, fontSize: fSize }));
  parts.push(atomDiscSvg(fx, cy, 'F', { r: rF, fontSize: fSize }));
  return parts.join('');
}

/** BF3 panel: 3 bond pairs (6 dots) + ALL 18 F lone dots (3 lone pairs on each of 3 F). */
function drawBf3Content(box, P) {
  const cx = box.x + box.w * 0.50;
  const cy = box.y + box.h * (P ? 0.62 : 0.61);
  const armX = P ? 42 : 45;
  const armY = P ? 32 : 37;
  const rB = P ? 14 : 14.5;
  const rF = P ? 12.2 : 13;
  const fSize = P ? 18 : 15;
  const dotR = P ? 3.0 : 3.2;
  const spread = P ? 6.8 : 7.2;
  const loneDist = rF + 7.2;

  const degs = [-90, 30, 150];
  const fPts = degs.map((deg) => {
    const a = deg * RAD;
    return { a, x: cx + Math.cos(a) * armX, y: cy + Math.sin(a) * armY };
  });

  const parts = [];
  for (const pt of fPts) {
    parts.push(`<g data-bf3-bond="1">${bondingPairSvg(cx, cy, pt.x, pt.y, { order: 1, mode: 'dots', dotR, spread })}</g>`);
  }
  for (const pt of fPts) {
    const lones = [pt.a - 1.05, pt.a, pt.a + 1.05];
    for (const la of lones) {
      parts.push(`<g data-bf3-lone="1">${lonePairSvg(pt.x, pt.y, la, loneDist, { r: dotR * 0.92, spread: spread * 0.9, capsule: false })}</g>`);
    }
  }
  parts.push(atomDiscSvg(cx, cy, 'B', { r: rB, fontSize: fSize }));
  for (const pt of fPts) {
    parts.push(atomDiscSvg(pt.x, pt.y, 'F', { r: rF, fontSize: fSize }));
  }
  return parts.join('');
}

/** SF6 panel: 6 bond pairs (12 dots) + ALL 36 F lone dots (3 lone pairs on each of 6 F). */
function drawSf6Content(box, P) {
  const cx = box.x + box.w * 0.50;
  const cy = box.y + box.h * 0.60;
  const rx = P ? 51 : 54;
  const ry = P ? 41 : 42;
  const rS = P ? 13 : 13.5;
  const rF = P ? 11.8 : 12;
  const fSize = P ? 18 : 15;
  const dotR = P ? 2.5 : 2.6;
  const spread = P ? 5.6 : 6.0;
  const loneDist = rF + 5.8;

  const degs = [-120, -60, 0, 60, 120, 180];
  const fPts = degs.map((deg) => {
    const a = deg * RAD;
    return { a, x: cx + Math.cos(a) * rx, y: cy + Math.sin(a) * ry };
  });

  const parts = [];
  for (const pt of fPts) {
    parts.push(`<g data-sf6-bond="1">${bondingPairSvg(cx, cy, pt.x, pt.y, { order: 1, mode: 'dots', dotR, spread })}</g>`);
  }
  for (const pt of fPts) {
    const lones = [pt.a - 1.02, pt.a, pt.a + 1.02];
    for (const la of lones) {
      parts.push(`<g data-sf6-lone="1">${lonePairSvg(pt.x, pt.y, la, loneDist, { r: dotR * 0.92, spread: spread * 0.88, capsule: false })}</g>`);
    }
  }
  parts.push(atomDiscSvg(cx, cy, 'S', { r: rS, fontSize: fSize }));
  for (const pt of fPts) {
    parts.push(atomDiscSvg(pt.x, pt.y, 'F', { r: rF, fontSize: fSize }));
  }
  return parts.join('');
}

/** NO panel: 2 bond pairs (4 dots) + 2 O lone pairs (4) + 1 N lone pair (2) + 1 rose unpaired dot = 11. */
function drawNoContent(box, P) {
  const cy = box.y + box.h * 0.60;
  const cx = box.x + box.w * 0.50;
  const sep = P ? 36 : 44;
  const nx = cx - sep;
  const ox = cx + sep;
  const rN = P ? 16 : 18;
  const rO = P ? 16 : 18;
  const fSize = P ? 18 : 16;
  const dotR = P ? 4.2 : 4.6;
  const loneDist = rN + 11.5;

  const parts = [];
  parts.push(`<g data-no-bond="1">${bondingPairSvg(nx, cy, ox, cy, { order: 2, mode: 'dots', dotR, spread: 10, pairGap: 14 })}</g>`);
  // 1 lone pair on N (left) + 1 rose unpaired dot on N (top)
  parts.push(`<g data-no-lone="1">${lonePairSvg(nx, cy, Math.PI, loneDist, { r: dotR * 0.92, spread: 9.5, capsule: true })}</g>`);
  parts.push(`<g data-no-unpaired="1">${unpairedDotSvg(nx, cy, -Math.PI / 2, loneDist + 2, { r: dotR * 1.04, pulse: true })}</g>`);
  // 2 lone pairs on O (top-right and bottom-right)
  parts.push(`<g data-no-lone="1">${lonePairSvg(ox, cy, -Math.PI / 3, loneDist, { r: dotR * 0.92, spread: 9.5, capsule: true })}</g>`);
  parts.push(`<g data-no-lone="1">${lonePairSvg(ox, cy, Math.PI / 3, loneDist, { r: dotR * 0.92, spread: 9.5, capsule: true })}</g>`);

  parts.push(atomDiscSvg(nx, cy, 'N', { r: rN, fontSize: fSize }));
  parts.push(atomDiscSvg(ox, cy, 'O', { r: rO, fontSize: fSize }));
  return parts.join('');
}

/** Metal sea panel: 4x6 = 24 '+' cations (vector crosses, no tiny text!) + 24 blue sea dots. */
function drawMetalContent(box, P, seaPhase = 0) {
  const padX = P ? 22 : 26;
  const topY = box.y + (P ? 30 : 34);
  const botY = box.y + box.h - (P ? 8 : 12);
  const slabX = box.x + 12;
  const slabW = box.w - 24;
  const slabH = Math.max(48, botY - topY);

  const rows = 4;
  const cols = 6;
  const innerX = slabX + padX;
  const innerW = slabW - padX * 2;
  const innerY = topY + (P ? 10 : 12);
  const innerH = slabH - (P ? 20 : 24);
  const dx = innerW / (cols - 1);
  const dy = innerH / (rows - 1);
  const catR = P ? 6.4 : 8.4;
  const cross = catR * 0.46;

  const slabFill = 'color-mix(in oklab, var(--sim-bg-surface) 80%, var(--sim-electron))';
  const slabRim = 'color-mix(in oklab, var(--sim-stroke) 82%, var(--sim-label))';

  const parts = [
    `<rect x="${f1(slabX)}" y="${f1(topY + 2.5)}" width="${f1(slabW)}" height="${f1(slabH)}" rx="10" ${fill(shade('var(--sim-stroke)', 56), 'opacity:0.48')}/>`,
    `<rect x="${f1(slabX)}" y="${f1(topY)}" width="${f1(slabW)}" height="${f1(slabH)}" rx="10" ${fill(slabFill, `stroke:${slabRim};stroke-width:1.8`)}/>`,
  ];

  // 24 cations (4 rows x 6 cols) with crisp vector '+' signs
  const catParts = [];
  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      const cx = innerX + col * dx;
      const cy = innerY + r * dy;
      catParts.push(
        `<g data-metal-cation="1">`
        + cushionDiscSvg(cx, cy, catR, 'var(--sim-series-8)', { lift: 1.4, rimW: 1.5, gloss: false })
        + `<line x1="${f1(cx - cross)}" y1="${f1(cy)}" x2="${f1(cx + cross)}" y2="${f1(cy)}" ${stroke('var(--sim-bg-surface)', 2)}/>`
        + `<line x1="${f1(cx)}" y1="${f1(cy - cross)}" x2="${f1(cx)}" y2="${f1(cy + cross)}" ${stroke('var(--sim-bg-surface)', 2)}/>`
        + `</g>`
      );
    }
  }
  parts.push(catParts.join(''));

  // 24 deterministic blue sea dots (drift smoothly during b2/spotlight sweep, settle at rest)
  const rand = mulberry32(3109);
  const dotR = P ? 3.2 : 3.6;
  const pad = 7;
  const wSpan = slabW - pad * 2;
  const hSpan = slabH - pad * 2;
  for (let i = 0; i < 24; i++) {
    const u0 = rand();
    const v0 = rand();
    const spd = 0.75 + rand() * 0.7;
    const ang = rand() * TAU;
    const rawX = u0 * wSpan + seaPhase * 42 * spd + Math.cos(ang + seaPhase * 2.2) * 8;
    const rawY = v0 * hSpan + Math.sin(ang + seaPhase * 2.6) * 6;
    const wx = ((rawX % wSpan) + wSpan) % wSpan;
    const wy = ((rawY % hSpan) + hSpan) % hSpan;
    const ex = slabX + pad + wx;
    const ey = topY + pad + wy;
    parts.push(`<circle data-metal-sea="1" cx="${f1(ex)}" cy="${f1(ey)}" r="${dotR}" ${fill('var(--sim-electron)', `stroke:${shade('var(--sim-electron)', 48)};stroke-width:1.2`)}/>`);
  }

  return parts.join('');
}

export class OneIdeaScene extends SvgScene {
  static CONTINUOUS = false;
  static BEAT_STEP_MAP = MAP;
  static CONTROLS = [];
  static WIDTH = 608;
  static HEIGHT = 444;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 536;
  static ARIA_LABEL = 'Five bonding structures across the chapter: HF (H=2, F=8 with 6 fluorine lone dots), BF3 (B=6 with 18 fluorine lone dots), SF6 (S=12 with 36 fluorine lone dots), NO (11 valence electrons with 1 unpaired on N), and a 4 by 6 metal cation lattice in a sea of 24 electrons.';

  async setup() {
    this._stage = 0;
    this._mode = 'beat'; // 'beat' | 'single' | 'all'
    this._spotIdx = 0;
    this._anim = null;
    this._animGen = 0;
    this._narrCss = wireNarrationFocus(this, NARR_IDS);
    await super.setup();

    const bar = document.createElement('div');
    bar.className = 'oi-bar';
    bar.innerHTML = ''
      + '<button type="button" class="oi-btn oi-btn--primary" data-act="next" data-testid="spotlight-next">Spotlight next</button>'
      + '<button type="button" class="oi-btn" data-act="all" data-testid="show-all">Show all</button>';
    this.root.appendChild(bar);
    this._bar = bar;
    this._onClick = (e) => {
      const btn = e.target instanceof Element ? e.target.closest('[data-act]') : null;
      if (!btn) return;
      if (btn.dataset.act === 'next') this._spotlightNext();
      else if (btn.dataset.act === 'all') this._showAll();
    };
    bar.addEventListener('click', this._onClick);

    this._startAnim('b0', 0.85);
    this.repaint();
  }

  destroy() {
    this._bar?.removeEventListener('click', this._onClick);
    super.destroy();
  }

  stageHeight(st) {
    return st.portrait ? 444 : 352;
  }

  enter(idx) {
    this._stage = Math.max(0, Math.min(2, idx | 0));
    this._mode = 'beat';
    this._spotIdx = this._stage === 0 ? 0 : this._stage === 1 ? 1 : 4;
    const kind = this._stage === 0 ? 'b0' : this._stage === 1 ? 'b1' : 'b2';
    const dur = this._stage === 0 ? 0.85 : this._stage === 1 ? 1.15 : 1.20;
    this._startAnim(kind, dur);
  }

  _spotlightNext() {
    this._mode = 'single';
    this._spotIdx = (this._spotIdx + 1) % PANEL_ORDER.length;
    this._startAnim('single', this._spotIdx === 4 ? 0.95 : 0.72);
    this.repaint();
  }

  _showAll() {
    this._mode = 'all';
    this._startAnim('all', 0.65);
    this.repaint();
  }

  _startAnim(kind, durSec) {
    this._animGen += 1;
    const gen = this._animGen;
    if (reducedMotion()) {
      this._anim = null;
      return;
    }
    this._anim = { kind, dur: durSec, spotIdx: this._spotIdx };
    this.clockReset();
    this.play(durSec + 0.04);
    this.after(durSec + 0.06, () => {
      if (this._animGen !== gen) return;
      this._anim = null;
      this.repaint();
    });
  }

  geo(st) {
    const P = st.portrait;
    const W = st.W;
    const H = st.H;

    if (P) {
      // Portrait 2 + 2 + 1 grid so SF6 & BF3 have full width for all lone dots & >=18px text
      const pad = 10;
      const gap = 8;
      const colW = (W - pad * 2 - gap) / 2;
      const r1Y = 8;
      const r1H = 136;
      const r2Y = r1Y + r1H + gap;
      const r2H = 152;
      const r3Y = r2Y + r2H + gap;
      const r3H = H - r3Y - 8;
      return {
        P, W, H,
        boxes: {
          hf:    { x: pad, y: r1Y, w: colW, h: r1H },
          bf3:   { x: pad + colW + gap, y: r1Y, w: colW, h: r1H },
          sf6:   { x: pad, y: r2Y, w: colW, h: r2H },
          no:    { x: pad + colW + gap, y: r2Y, w: colW, h: r2H },
          metal: { x: pad, y: r3Y, w: W - pad * 2, h: r3H },
        },
      };
    }

    // Landscape 3-top (HF, BF3, SF6) + 2-bottom (NO, Metal sea)
    const pad = 12;
    const gap = 10;
    const topW = (W - pad * 2 - gap * 2) / 3;
    const topH = 166;
    const botY = 8 + topH + gap;
    const botH = H - botY - 8;
    const noW = 246;
    const metalW = W - pad * 2 - gap - noW;
    return {
      P, W, H,
      boxes: {
        hf:    { x: pad, y: 8, w: topW, h: topH },
        bf3:   { x: pad + topW + gap, y: 8, w: topW, h: topH },
        sf6:   { x: pad + (topW + gap) * 2, y: 8, w: topW, h: topH },
        no:    { x: pad, y: botY, w: noW, h: botH },
        metal: { x: pad + noW + gap, y: botY, w: metalW, h: botH },
      },
    };
  }

  _resolveState(u, anim) {
    const active = { hf: false, bf3: false, sf6: false, no: false, metal: false };
    const pulse = { hf: 0, bf3: 0, sf6: 0, no: 0, metal: 0 };
    let seaPhase = 0;

    if (anim) {
      if (anim.kind === 'b0') {
        active.hf = true;
        pulse.hf = Math.sin(u * Math.PI);
      } else if (anim.kind === 'b1') {
        if (u < 0.34) {
          active.bf3 = true;
          pulse.bf3 = Math.sin((u / 0.34) * Math.PI);
        } else if (u < 0.68) {
          active.bf3 = true;
          active.sf6 = true;
          pulse.sf6 = Math.sin(((u - 0.34) / 0.34) * Math.PI);
        } else {
          active.bf3 = true;
          active.sf6 = true;
          active.no = true;
          pulse.no = Math.sin(((u - 0.68) / 0.32) * Math.PI);
        }
      } else if (anim.kind === 'b2') {
        if (u < 0.66) {
          active.metal = true;
          const lu = u / 0.66;
          pulse.metal = Math.sin(lu * Math.PI);
          seaPhase = easeOut(lu) * 1.4;
        } else {
          const lu = (u - 0.66) / 0.34;
          for (const k of PANEL_ORDER) {
            active[k] = true;
            pulse[k] = Math.sin(lu * Math.PI) * 0.65;
          }
          seaPhase = 1.4;
        }
      } else if (anim.kind === 'single') {
        const key = PANEL_ORDER[anim.spotIdx] ?? 'hf';
        active[key] = true;
        pulse[key] = Math.sin(u * Math.PI);
        if (key === 'metal') seaPhase = easeOut(u) * 1.4;
      } else if (anim.kind === 'all') {
        for (const k of PANEL_ORDER) {
          active[k] = true;
          pulse[k] = Math.sin(u * Math.PI) * 0.55;
        }
        seaPhase = easeOut(u) * 0.9;
      }
      return { active, pulse, seaPhase };
    }

    // Rest state derived strictly from mode + beat
    if (this._mode === 'all') {
      for (const k of PANEL_ORDER) active[k] = true;
      seaPhase = 0.9;
    } else if (this._mode === 'single') {
      const key = PANEL_ORDER[this._spotIdx] ?? 'hf';
      active[key] = true;
      if (key === 'metal') seaPhase = 1.4;
    } else if (this._stage === 0) {
      active.hf = true;
    } else if (this._stage === 1) {
      active.bf3 = true;
      active.sf6 = true;
      active.no = true;
    } else {
      for (const k of PANEL_ORDER) active[k] = true;
      seaPhase = 1.4;
    }
    return { active, pulse, seaPhase };
  }

  _sceneSvg(g, u, anim) {
    const { active, pulse, seaPhase } = this._resolveState(u, anim);
    const anyDim = PANEL_ORDER.some((k) => !active[k]);

    const specs = [
      { key: 'hf',    narr: 'panel-hf',    title: 'HF',        tag: '2, 8', accent: 'var(--sim-good)',     draw: (b) => drawHfContent(b, g.P) },
      { key: 'bf3',   narr: 'panel-bf3',   title: 'BF\u2083',  tag: 'B = 6', accent: 'var(--sim-warning)',  draw: (b) => drawBf3Content(b, g.P) },
      { key: 'sf6',   narr: 'panel-sf6',   title: 'SF\u2086',  tag: 'S = 12', accent: 'var(--sim-series-5)', draw: (b) => drawSf6Content(b, g.P) },
      { key: 'no',    narr: 'panel-no',    title: 'NO',        tag: '7, 8', accent: 'var(--sim-annot)',    draw: (b) => drawNoContent(b, g.P) },
      { key: 'metal', narr: 'panel-metal', title: 'Metal sea', tag: '4\u00d76 +', accent: 'var(--sim-electron)', draw: (b) => drawMetalContent(b, g.P, seaPhase) },
    ];

    const parts = [depthFieldSvg(g.W, g.H, { pad: 4, rx: 16 })];
    for (const sp of specs) {
      const box = g.boxes[sp.key];
      const isActive = active[sp.key];
      const ch = panelChromeSvg(box, sp.title, sp.tag, {
        active: isActive,
        dim: anyDim && !isActive,
        pulse: pulse[sp.key],
        portrait: g.P,
        accent: sp.accent,
      });
      parts.push(`<g${na(sp.narr)}>${ch.open}${sp.draw(box)}${ch.close}</g>`);
    }
    return parts.join('');
  }

  paint(st) {
    const g = this.geo(st);
    this._bar?.classList.toggle('oi-bar--p', !!g.P);
    if (this._anim) {
      const base = depthFieldSvg(g.W, g.H, { pad: 4, rx: 16 })
        + NARR_IDS.map((id) => `<g${na(id)}></g>`).join('');
      return { svg: base, over: '', head: '' };
    }
    return { svg: this._sceneSvg(g, 1, null), over: '', head: '' };
  }

  animate(st, t) {
    const anim = this._anim;
    if (!anim) return;
    const g = this.geo(st);
    const u = this.live.skipping ? 1 : clamp01(t / anim.dur);
    const frame = this.live.shape('oi-live', 'g');
    frame.innerHTML = this._sceneSvg(g, u, anim);
    if (u < 1 && !this.live.skipping) this.live.more();
  }

  testState() {
    const qAll = (sel) => (this.root ? this.root.querySelectorAll(sel).length : 0);
    return {
      stage: this._stage,
      stepIndex: this.stepIndex,
      mode: this._mode,
      spotKey: PANEL_ORDER[this._spotIdx],
      animating: !!this._anim,
      hfLonePairs: qAll('[data-hf-lone]'),
      bf3LonePairs: qAll('[data-bf3-lone]'),
      bf3LoneDots: qAll('[data-bf3-lone]') * 2,
      sf6LonePairs: qAll('[data-sf6-lone]'),
      sf6LoneDots: qAll('[data-sf6-lone]') * 2,
      noLonePairs: qAll('[data-no-lone]'),
      noUnpaired: qAll('[data-no-unpaired]'),
      metalCations: qAll('[data-metal-cation]'),
      metalSeaDots: qAll('[data-metal-sea]'),
    };
  }

  css() {
    return BOND_CSS + (this._narrCss || '') + `
.oi-bar {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 10px;
  padding: 6px 4px 2px;
}
.oi-btn {
  min-height: 44px;
  min-width: 122px;
  padding: 0 16px;
  border-radius: 999px;
  border: 2.2px solid var(--sim-stroke);
  background: var(--sim-bg-surface);
  color: var(--sim-label);
  font: 800 15px/1 var(--sim-font);
  box-shadow: 0 3px 0 color-mix(in oklab, var(--sim-stroke) 60%, var(--sim-bg-deep));
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
.oi-btn--primary {
  background: var(--sim-accent);
  color: var(--sim-ink-on-accent, var(--sim-bg-surface));
  border-color: color-mix(in oklab, var(--sim-accent) 65%, var(--sim-label));
}
.oi-btn:focus-visible {
  outline: 3px solid var(--sim-accent);
  outline-offset: 2px;
}
.oi-bar--p .oi-btn {
  font-size: 16px;
  min-width: 140px;
  padding: 0 14px;
}
`;
  }
}
