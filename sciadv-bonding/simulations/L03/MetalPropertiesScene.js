/**
 * MetalPropertiesScene - Quill-look SVG scene for L03 blk-l03-s01 (3 beats).
 *
 * One gleaming piece of hard copper on a workbench followed across 3 beats:
 *  - b0: hammer strikes copper block twice -> compresses thinner and widens into a copper-sheet, at rest.
 *  - b1: copper slab draws smoothly through a steel die ring into a coiled copper-wire, at rest.
 *  - b2: copper wire connects to a battery and bulb-circuit -> bulb emitter glows and soft current
 *        beads pulse along the wire, ending at rest.
 *
 * Exact data-narr IDs: hammer, copper-sheet, copper-wire, bulb-circuit.
 * Theme tokens only (zero hex, zero rgb/rgba). Portrait SVG text >= 18px design font-size.
 */
import { SvgScene, fill, stroke, shade, glossOf } from 'simulations/base/kit/SimSvg.js';
import { clamp01, lerp } from 'simulations/base/kit/SimLook.js';
import { reducedMotion } from 'simulations/base/kit/SimAnim.js';
import { na } from 'simulations/base/kit/SimNarration.js';
import { BOND_CSS, depthFieldSvg } from '../shared/BondingAtoms.js';
import { wireNarrationFocus } from '../shared/QuillHost.js';

const MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
];

const DUR = [1.22, 1.25, 1.32];
const BTN_LABELS = ['Replay hammer', 'Replay draw', 'Replay circuit'];

const f1 = (v) => (Number.isFinite(v) ? v : 0).toFixed(1);
const easeOut = (t) => 1 - Math.pow(1 - clamp01(t), 3);

const COPPER = 'color-mix(in oklab, var(--sim-series-8) 76%, var(--sim-gold))';
const COPPER_RIM = shade(COPPER, 46);
const COPPER_LIP = shade(COPPER, 58);
const COPPER_HI = glossOf(COPPER, 42);
const WOOD = 'color-mix(in oklab, var(--sim-series-8) 52%, var(--sim-gold))';
const STEEL = 'color-mix(in oklab, var(--sim-wire) 66%, var(--sim-bg-surface))';
const BENCH = 'color-mix(in oklab, var(--sim-surface-raised) 82%, var(--sim-series-8))';

function samplePolyline(pts, u) {
  const segs = [];
  let total = 0;
  for (let i = 1; i < pts.length; i++) {
    const d = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
    segs.push(d);
    total += d;
  }
  const target = clamp01(u) * total;
  let acc = 0;
  for (let i = 0; i < segs.length; i++) {
    if (acc + segs[i] >= target || i === segs.length - 1) {
      const f = segs[i] > 0 ? clamp01((target - acc) / segs[i]) : 0;
      return {
        x: lerp(pts[i].x, pts[i + 1].x, f),
        y: lerp(pts[i].y, pts[i + 1].y, f),
      };
    }
    acc += segs[i];
  }
  return pts[pts.length - 1];
}

function partialPolylinePath(pts, u) {
  const frac = clamp01(u);
  if (frac <= 0.001) return '';
  const segs = [];
  let total = 0;
  for (let i = 1; i < pts.length; i++) {
    const d = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
    segs.push(d);
    total += d;
  }
  const target = frac * total;
  let acc = 0;
  let dStr = `M${f1(pts[0].x)} ${f1(pts[0].y)}`;
  for (let i = 0; i < segs.length; i++) {
    if (acc + segs[i] <= target) {
      dStr += ` L${f1(pts[i + 1].x)} ${f1(pts[i + 1].y)}`;
      acc += segs[i];
    } else {
      const f = segs[i] > 0 ? clamp01((target - acc) / segs[i]) : 0;
      const ex = lerp(pts[i].x, pts[i + 1].x, f);
      const ey = lerp(pts[i].y, pts[i + 1].y, f);
      dStr += ` L${f1(ex)} ${f1(ey)}`;
      break;
    }
  }
  return dStr;
}

function topPillSvg(cx, y, text, portrait) {
  const fs = portrait ? 19 : 16;
  const h = portrait ? 36 : 32;
  const w = Math.max(portrait ? 164 : 144, text.length * (portrait ? 11.4 : 9.8) + 28);
  const x = cx - w / 2;
  return `<g>`
    + `<rect x="${f1(x)}" y="${f1(y + 3)}" width="${f1(w)}" height="${f1(h)}" rx="999" ${fill(shade('var(--sim-stroke)', 56), 'opacity:0.45')}/>`
    + `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" rx="999" ${fill('var(--sim-bg-surface)', 'stroke:var(--sim-stroke);stroke-width:2.2')}/>`
    + `<text x="${f1(cx)}" y="${f1(y + h / 2 + 0.5)}" text-anchor="middle" dominant-baseline="central" `
    + `style="font-family:var(--sim-font-display,var(--sim-font));font-weight:800;font-size:${fs}px;fill:var(--sim-label)">${text}</text>`
    + `</g>`;
}

function benchSvg(W, H, benchY) {
  const bx = 22;
  const bw = W - 44;
  const bh = 24;
  const legW = 20;
  const legH = Math.max(24, H - benchY - bh - 8);
  return `<g>`
    + `<rect x="${f1(bx + 26)}" y="${f1(benchY + bh - 2)}" width="${legW}" height="${f1(legH)}" rx="6" ${fill(shade(BENCH, 68), `stroke:${shade(BENCH, 46)};stroke-width:2`)}/>`
    + `<rect x="${f1(bx + bw - 26 - legW)}" y="${f1(benchY + bh - 2)}" width="${legW}" height="${f1(legH)}" rx="6" ${fill(shade(BENCH, 68), `stroke:${shade(BENCH, 46)};stroke-width:2`)}/>`
    + `<rect x="${f1(bx)}" y="${f1(benchY + 5)}" width="${f1(bw)}" height="${bh}" rx="10" ${fill(shade(BENCH, 58), 'opacity:0.65')}/>`
    + `<rect x="${f1(bx)}" y="${f1(benchY)}" width="${f1(bw)}" height="${bh}" rx="10" ${fill(BENCH, `stroke:${shade(BENCH, 46)};stroke-width:2.4`)}/>`
    + `<rect x="${f1(bx + 12)}" y="${f1(benchY + 4)}" width="${f1(bw - 24)}" height="5" rx="2.5" ${fill(glossOf(BENCH, 38), 'opacity:0.65')}/>`
    + `</g>`;
}

/** Chunky Quill overhead mallet striking straight down onto (hitX, hitY). */
function overheadHammerSvg(hitX, hitY, liftPx, tiltDeg, sparkStrength, scale) {
  const sc = scale;
  const headW = 74 * sc;
  const headH = 38 * sc;
  const headCx = hitX;
  const headCy = hitY - headH / 2 - liftPx;
  const pivotX = hitX + 86 * sc;
  const pivotY = hitY - 34 * sc - liftPx * 0.45;
  const parts = [];

  if (sparkStrength > 0.15) {
    const sp = sparkStrength;
    parts.push(
      `<path d="M${f1(hitX - 42 * sc)} ${f1(hitY - 2)} L${f1(hitX - 58 * sc)} ${f1(hitY - 14 * sc)} `
      + `M${f1(hitX - 34 * sc)} ${f1(hitY - 14 * sc)} L${f1(hitX - 46 * sc)} ${f1(hitY - 28 * sc)} `
      + `M${f1(hitX + 42 * sc)} ${f1(hitY - 2)} L${f1(hitX + 58 * sc)} ${f1(hitY - 14 * sc)} `
      + `M${f1(hitX + 34 * sc)} ${f1(hitY - 14 * sc)} L${f1(hitX + 46 * sc)} ${f1(hitY - 28 * sc)}" `
      + `${stroke('var(--sim-gold)', 3.2, `opacity:${sp.toFixed(2)}`)}/>`
    );
  }

  parts.push(
    `<g transform="rotate(${f1(tiltDeg)} ${f1(pivotX)} ${f1(pivotY)})">`
    // Wooden handle extending right-up from mallet head
    + `<rect x="${f1(headCx + headW * 0.32)}" y="${f1(headCy - 8 * sc)}" width="${f1(106 * sc)}" height="${f1(16 * sc)}" rx="${f1(8 * sc)}" `
    + `${fill(WOOD, `stroke:${shade(WOOD, 48)};stroke-width:2.4`)}/>`
    + `<rect x="${f1(headCx + headW * 0.40)}" y="${f1(headCy - 5 * sc)}" width="${f1(84 * sc)}" height="${f1(4.5 * sc)}" rx="2.5" ${fill(glossOf(WOOD, 36), 'opacity:0.65')}/>`
    // Steel mallet head with bottom cushion lip, main face, top highlight
    + `<rect x="${f1(headCx - headW / 2)}" y="${f1(headCy - headH / 2 + 4 * sc)}" width="${f1(headW)}" height="${f1(headH)}" rx="${f1(10 * sc)}" ${fill(shade(STEEL, 64))}/>`
    + `<rect x="${f1(headCx - headW / 2)}" y="${f1(headCy - headH / 2)}" width="${f1(headW)}" height="${f1(headH)}" rx="${f1(10 * sc)}" ${fill(STEEL, `stroke:${shade(STEEL, 46)};stroke-width:2.6`)}/>`
    + `<rect x="${f1(headCx - headW / 2 + 8 * sc)}" y="${f1(headCy - headH / 2 + 5 * sc)}" width="${f1(headW - 16 * sc)}" height="${f1(7 * sc)}" rx="3.5" ${fill(glossOf(STEEL, 40), 'opacity:0.75')}/>`
    + `</g>`
  );
  return `<g${na('hammer')}>${parts.join('')}</g>`;
}

function copperSheetSvg(cx, benchY, w, h) {
  const x = cx - w / 2;
  const y = benchY - h;
  const rx = Math.min(12, h * 0.42);
  return `<g${na('copper-sheet')}>`
    + `<rect x="${f1(x)}" y="${f1(y + 4)}" width="${f1(w)}" height="${f1(h)}" rx="${f1(rx)}" ${fill(COPPER_LIP, 'opacity:0.75')}/>`
    + `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" rx="${f1(rx)}" ${fill(COPPER, `stroke:${COPPER_RIM};stroke-width:2.6`)}/>`
    + `<rect x="${f1(x + 10)}" y="${f1(y + 4)}" width="${f1(Math.max(16, w - 20))}" height="${f1(Math.max(5, h * 0.22))}" rx="4" ${fill(COPPER_HI, 'opacity:0.78')}/>`
    + `</g>`;
}

export class MetalPropertiesScene extends SvgScene {
  static CONTINUOUS = false;
  static BEAT_STEP_MAP = MAP;
  static CONTROLS = [];
  static WIDTH = 600;
  static HEIGHT = 446;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 488;
  static ARIA_LABEL = 'One hard piece of copper on a workbench: hammered thinner and wider into a flat sheet, drawn through a die into a coiled wire, and joined into a circuit that lights a bulb.';

  async setup() {
    this._stage = 0;
    this._anim = null;
    this._animGen = 0;
    this._narrCss = wireNarrationFocus(this, ['hammer', 'copper-sheet', 'copper-wire', 'bulb-circuit']);
    await super.setup();

    const bar = document.createElement('div');
    bar.className = 'mp-bar';
    bar.innerHTML = `<button type="button" class="mp-act" data-act="replay">${BTN_LABELS[0]}</button>`;
    this.root.appendChild(bar);
    this._bar = bar;
    this._btn = bar.querySelector('[data-act="replay"]');
    this._onClick = (e) => {
      const btn = e.target instanceof Element ? e.target.closest('[data-act]') : null;
      if (btn) this._replay();
    };
    bar.addEventListener('click', this._onClick);
    this._startBeatAnim(0);
    this.repaint();
  }

  destroy() {
    this._bar?.removeEventListener('click', this._onClick);
    super.destroy();
  }

  stageHeight(st) {
    return st.portrait ? 396 : 356;
  }

  enter(idx) {
    this._stage = Math.max(0, Math.min(2, idx | 0));
    this._startBeatAnim(this._stage);
    this._syncButton();
  }

  _syncButton() {
    if (this._btn) this._btn.textContent = BTN_LABELS[this._stage] ?? 'Replay';
  }

  _startBeatAnim(stageIdx) {
    const dur = DUR[stageIdx] ?? 1.2;
    this._animGen += 1;
    const gen = this._animGen;
    if (reducedMotion()) {
      this._anim = null;
      return;
    }
    this._anim = { stage: stageIdx, dur };
    this.clockReset();
    this.play(dur + 0.04);
    this.after(dur + 0.06, () => {
      if (this._animGen !== gen) return;
      this._anim = null;
      this.repaint();
    });
  }

  _replay() {
    this._startBeatAnim(this._stage);
    this._syncButton();
    this.repaint();
  }

  geo(st) {
    const P = st.portrait;
    const W = st.W;
    const H = st.H;
    const cx = W / 2;
    const benchY = P ? 314 : 274;

    // b0 copper block -> hammered sheet
    const b0 = {
      wStart: P ? 128 : 154,
      hStart: P ? 68 : 74,
      wEnd: P ? 268 : 326,
      hEnd: P ? 26 : 28,
      scale: P ? 0.84 : 1.0,
    };

    // b1 draw die + coiled copper wire polyline
    const dieX = P ? 132 : 210;
    const wireY = benchY - 48;
    const wirePts = P
      ? [
          { x: dieX + 20, y: wireY },
          { x: 224, y: wireY },
          { x: 294, y: wireY - 12 },
          { x: 332, y: wireY - 56 },
          { x: 314, y: wireY - 108 },
          { x: 256, y: wireY - 118 },
          { x: 214, y: wireY - 82 },
          { x: 228, y: wireY - 38 },
          { x: 296, y: wireY - 36 },
          { x: 344, y: wireY - 46 },
        ]
      : [
          { x: dieX + 24, y: wireY },
          { x: 326, y: wireY },
          { x: 432, y: wireY - 10 },
          { x: 516, y: wireY - 48 },
          { x: 528, y: wireY - 104 },
          { x: 468, y: wireY - 134 },
          { x: 396, y: wireY - 112 },
          { x: 382, y: wireY - 62 },
          { x: 446, y: wireY - 44 },
          { x: 544, y: wireY - 48 },
        ];

    // b2 battery + copper loop + bulb
    const bat = P
      ? { x: 48, y: benchY - 76, w: 96, h: 76 }
      : { x: 86, y: benchY - 82, w: 112, h: 82 };
    const bulb = P
      ? { x: 258, y: 148, r: 30 }
      : { x: 422, y: 130, r: 32 };
    const termMinus = { x: bat.x + bat.w * 0.28, y: bat.y };
    const termPlus = { x: bat.x + bat.w * 0.72, y: bat.y };
    const bulbL = { x: bulb.x - 16, y: bulb.y + bulb.r + 12 };
    const bulbR = { x: bulb.x + 16, y: bulb.y + bulb.r + 12 };
    const loopPts = P
      ? [
          termMinus,
          { x: termMinus.x, y: 126 },
          { x: bulb.x - 74, y: 126 },
          { x: bulb.x - 52, y: bulbL.y },
          bulbL,
          bulbR,
          { x: bulb.x + 68, y: bulbR.y },
          { x: bulb.x + 68, y: benchY - 26 },
          { x: termPlus.x + 48, y: benchY - 26 },
          { x: termPlus.x, y: bat.y - 26 },
          termPlus,
        ]
      : [
          termMinus,
          { x: termMinus.x, y: 108 },
          { x: bulb.x - 110, y: 108 },
          { x: bulb.x - 62, y: bulbL.y },
          bulbL,
          bulbR,
          { x: bulb.x + 92, y: bulbR.y },
          { x: bulb.x + 92, y: benchY - 24 },
          { x: termPlus.x + 56, y: benchY - 24 },
          { x: termPlus.x, y: bat.y - 26 },
          termPlus,
        ];

    return { P, W, H, cx, benchY, b0, dieX, wireY, wirePts, bat, bulb, termMinus, termPlus, loopPts };
  }

  _drawHammerFrame(g, u) {
    // Two distinct strikes: strike 1 peaks at u=0.22, strike 2 peaks at u=0.58, settles poised by u=1.0
    const s1 = Math.sin(Math.PI * clamp01((u - 0.04) / 0.32));
    const s2 = Math.sin(Math.PI * clamp01((u - 0.42) / 0.34));
    const hit1 = clamp01((u - 0.16) / 0.16);
    const hit2 = clamp01((u - 0.54) / 0.16);
    const flatten = 0.5 * easeOut(hit1) + 0.5 * easeOut(hit2);

    const w = lerp(g.b0.wStart, g.b0.wEnd, flatten);
    const h = lerp(g.b0.hStart, g.b0.hEnd, flatten);
    const strikePeak = Math.max(s1, s2);
    const restLift = g.P ? 64 : 74;
    const liftPx = lerp(restLift, 0, strikePeak);
    const tiltDeg = lerp(-18, 0, strikePeak);
    const spark = strikePeak > 0.78 ? (strikePeak - 0.78) / 0.22 : 0;

    return topPillSvg(g.cx, 12, 'Copper sheet', g.P)
      + benchSvg(g.W, g.H, g.benchY)
      + copperSheetSvg(g.cx, g.benchY, w, h)
      + overheadHammerSvg(g.cx, g.benchY - h, liftPx, tiltDeg, spark, g.b0.scale)
      + `<g${na('copper-wire')}></g><g${na('bulb-circuit')}></g>`;
  }

  _drawWireFrame(g, u) {
    const p = easeOut(u);
    const dieX = g.dieX;
    const wy = g.wireY;
    const slabMaxW = g.P ? 88 : 148;
    const slabW = lerp(slabMaxW, slabMaxW * 0.42, p);
    const slabH = 42;
    const slabX = dieX - 18 - slabW;

    // Drawn copper wire path growing progressively from the die exit
    const wireD = partialPolylinePath(g.wirePts, Math.max(0.06, p));
    const tip = samplePolyline(g.wirePts, Math.max(0.06, p));

    // Die jaws (steel ring with tapered bore)
    const jawW = g.P ? 46 : 56;
    const jawH = 48;
    const dieSvg = `<g>`
      + `<rect x="${f1(dieX - jawW / 2)}" y="${f1(wy - 10 - jawH)}" width="${jawW}" height="${jawH}" rx="10" ${fill(STEEL, `stroke:${shade(STEEL, 46)};stroke-width:2.5`)}/>`
      + `<rect x="${f1(dieX - jawW / 2 + 8)}" y="${f1(wy - 6 - jawH)}" width="${jawW - 16}" height="6" rx="3" ${fill(glossOf(STEEL, 38), 'opacity:0.75')}/>`
      + `<rect x="${f1(dieX - jawW / 2)}" y="${f1(wy + 10)}" width="${jawW}" height="${jawH}" rx="10" ${fill(STEEL, `stroke:${shade(STEEL, 46)};stroke-width:2.5`)}/>`
      + `<path d="M${f1(dieX - jawW / 2)} ${f1(wy - 22)} L${f1(dieX + jawW / 2)} ${f1(wy - 10)} M${f1(dieX - jawW / 2)} ${f1(wy + 22)} L${f1(dieX + jawW / 2)} ${f1(wy + 10)}" ${stroke(shade(STEEL, 52), 2.4)}/>`
      + `</g>`;

    // Feed copper slab on left of die
    const feedSvg = `<rect x="${f1(slabX)}" y="${f1(wy - slabH / 2 + 3)}" width="${f1(slabW + 14)}" height="${slabH}" rx="10" ${fill(COPPER_LIP, 'opacity:0.7')}/>`
      + `<rect x="${f1(slabX)}" y="${f1(wy - slabH / 2)}" width="${f1(slabW + 14)}" height="${slabH}" rx="10" ${fill(COPPER, `stroke:${COPPER_RIM};stroke-width:2.5`)}/>`
      + `<rect x="${f1(slabX + 8)}" y="${f1(wy - slabH / 2 + 5)}" width="${f1(Math.max(12, slabW - 4))}" height="7" rx="3.5" ${fill(COPPER_HI, 'opacity:0.76')}/>`;

    // Gleaming drawn copper wire (rim + copper core + bright gloss)
    const wireSvg = wireD
      ? `<path d="${wireD}" fill="none" stroke-linecap="round" stroke-linejoin="round" style="stroke:${COPPER_RIM};stroke-width:15"/>`
        + `<path d="${wireD}" fill="none" stroke-linecap="round" stroke-linejoin="round" style="stroke:${COPPER};stroke-width:10.5"/>`
        + `<path d="${wireD}" fill="none" stroke-linecap="round" stroke-linejoin="round" style="stroke:${COPPER_HI};stroke-width:3;opacity:0.72"/>`
      : '';

    // Outward pull arrow at right end
    const pullX = Math.min(g.W - 26, tip.x + 14);
    const pullY = tip.y;
    const pullArrow = p < 0.98
      ? `<path d="M${f1(pullX - 10)} ${f1(pullY)} L${f1(pullX + 14)} ${f1(pullY)} M${f1(pullX + 6)} ${f1(pullY - 7)} L${f1(pullX + 15)} ${f1(pullY)} L${f1(pullX + 6)} ${f1(pullY + 7)}" ${stroke('var(--sim-accent)', 3.2)}/>`
      : '';

    return topPillSvg(g.cx, 12, 'Copper wire', g.P)
      + benchSvg(g.W, g.H, g.benchY)
      + feedSvg
      + `<g${na('copper-wire')}>${wireSvg}${pullArrow}</g>`
      + dieSvg
      + `<g${na('hammer')}></g><g${na('copper-sheet')}></g><g${na('bulb-circuit')}></g>`;
  }

  _drawCircuitFrame(g, u) {
    const connectU = easeOut(clamp01(u / 0.34));
    const litU = easeOut(clamp01((u - 0.30) / 0.35));
    const beadShift = u >= 0.999 ? 0 : clamp01((u - 0.30) / 0.70) * 0.42;

    const bat = g.bat;
    const bulb = g.bulb;
    const wireD = partialPolylinePath(g.loopPts, Math.max(0.15, connectU));

    // Battery body with chunky Quill cushion and high-contrast - / + signs (>= 18px)
    const signFs = g.P ? 20 : 18;
    const batSvg = `<g>`
      + `<rect x="${f1(bat.x)}" y="${f1(bat.y + 4)}" width="${f1(bat.w)}" height="${f1(bat.h)}" rx="12" ${fill(shade('var(--sim-stroke)', 58), 'opacity:0.62')}/>`
      + `<rect x="${f1(bat.x)}" y="${f1(bat.y)}" width="${f1(bat.w)}" height="${f1(bat.h)}" rx="12" ${fill('var(--sim-bg-surface)', 'stroke:var(--sim-stroke);stroke-width:2.6')}/>`
      + `<rect x="${f1(bat.x + 8)}" y="${f1(bat.y + 10)}" width="${f1(bat.w - 16)}" height="16" rx="5" ${fill('color-mix(in oklab, var(--sim-accent) 20%, var(--sim-bg-surface))')}/>`
      + `<rect x="${f1(g.termMinus.x - 8)}" y="${f1(bat.y - 10)}" width="16" height="12" rx="4" ${fill('var(--sim-electron)', 'stroke:var(--sim-stroke);stroke-width:2')}/>`
      + `<rect x="${f1(g.termPlus.x - 8)}" y="${f1(bat.y - 10)}" width="16" height="12" rx="4" ${fill('var(--sim-series-6)', 'stroke:var(--sim-stroke);stroke-width:2')}/>`
      + `<text x="${f1(g.termMinus.x)}" y="${f1(bat.y + bat.h * 0.62)}" text-anchor="middle" dominant-baseline="central" `
      + `style="font-family:var(--sim-font-display,var(--sim-font));font-weight:800;font-size:${signFs}px;fill:var(--sim-electron)">-</text>`
      + `<text x="${f1(g.termPlus.x)}" y="${f1(bat.y + bat.h * 0.62)}" text-anchor="middle" dominant-baseline="central" `
      + `style="font-family:var(--sim-font-display,var(--sim-font));font-weight:800;font-size:${signFs}px;fill:var(--sim-series-6)">+</text>`
      + `</g>`;

    // Glowing glass bulb emitter
    const halo = litU > 0.04
      ? `<circle cx="${f1(bulb.x)}" cy="${f1(bulb.y)}" r="${f1(bulb.r + 24 * litU)}" ${fill(`color-mix(in oklab, var(--sim-gold) ${Math.round(litU * 26)}%, transparent)`)}/>`
        + `<circle cx="${f1(bulb.x)}" cy="${f1(bulb.y)}" r="${f1(bulb.r + 12 * litU)}" ${fill(`color-mix(in oklab, var(--sim-gold) ${Math.round(litU * 38)}%, transparent)`)}/>`
      : '';
    const bulbFill = litU > 0.2
      ? `color-mix(in oklab, var(--sim-gold) ${Math.round(28 + litU * 48)}%, var(--sim-bg-surface))`
      : 'color-mix(in oklab, var(--sim-bg-surface) 88%, var(--sim-stroke))';
    const bulbSvg = `<g>`
      + halo
      + `<rect x="${f1(bulb.x - 16)}" y="${f1(bulb.y + bulb.r - 4)}" width="32" height="20" rx="6" ${fill(STEEL, `stroke:${shade(STEEL, 46)};stroke-width:2.4`)}/>`
      + `<circle cx="${f1(bulb.x)}" cy="${f1(bulb.y)}" r="${f1(bulb.r)}" ${fill(bulbFill, 'stroke:var(--sim-stroke);stroke-width:2.6')}/>`
      + `<path d="M${f1(bulb.x - 11)} ${f1(bulb.y + 12)} L${f1(bulb.x - 5)} ${f1(bulb.y - 6)} L${f1(bulb.x)} ${f1(bulb.y + 4)} L${f1(bulb.x + 5)} ${f1(bulb.y - 6)} L${f1(bulb.x + 11)} ${f1(bulb.y + 12)}" `
      + `${stroke(litU > 0.4 ? 'var(--sim-flame)' : 'var(--sim-stroke)', 2.8)}/>`
      + `<ellipse cx="${f1(bulb.x - bulb.r * 0.34)}" cy="${f1(bulb.y - bulb.r * 0.32)}" rx="7" ry="4" transform="rotate(-32 ${f1(bulb.x - bulb.r * 0.34)} ${f1(bulb.y - bulb.r * 0.32)})" ${fill('var(--sim-bg-surface)', 'opacity:0.72')}/>`
      + `</g>`;

    // Copper circuit wire + travelling current beads
    const wireSvg = `<path d="${wireD}" fill="none" stroke-linecap="round" stroke-linejoin="round" style="stroke:${COPPER_RIM};stroke-width:12.5"/>`
      + `<path d="${wireD}" fill="none" stroke-linecap="round" stroke-linejoin="round" style="stroke:${COPPER};stroke-width:8.5"/>`
      + `<path d="${wireD}" fill="none" stroke-linecap="round" stroke-linejoin="round" style="stroke:${COPPER_HI};stroke-width:2.4;opacity:0.65"/>`;

    let beadsSvg = '';
    if (litU > 0.15) {
      const count = 8;
      for (let i = 0; i < count; i++) {
        const posU = ((i + 0.4) / count + beadShift) % 1;
        const pt = samplePolyline(g.loopPts, posU);
        beadsSvg += `<circle cx="${f1(pt.x)}" cy="${f1(pt.y)}" r="4.6" ${fill('var(--sim-electron)', `stroke:${shade('var(--sim-electron)', 48)};stroke-width:1.6;opacity:${litU.toFixed(2)}`)}/>`;
      }
    }

    return topPillSvg(g.cx, 12, 'Bulb lights', g.P)
      + benchSvg(g.W, g.H, g.benchY)
      + `<g${na('bulb-circuit')}>${wireSvg}${beadsSvg}${batSvg}${bulbSvg}</g>`
      + `<g${na('hammer')}></g><g${na('copper-sheet')}></g><g${na('copper-wire')}></g>`;
  }

  _frameSvg(g, stageIdx, u) {
    const field = depthFieldSvg(g.W, g.H, { pad: 6, rx: 16 });
    if (stageIdx === 0) return field + this._drawHammerFrame(g, u);
    if (stageIdx === 1) return field + this._drawWireFrame(g, u);
    return field + this._drawCircuitFrame(g, u);
  }

  paint(st) {
    const g = this.geo(st);
    this._bar?.classList.toggle('mp-bar--p', !!g.P);
    this._syncButton();
    if (this._anim) {
      // Keep stable Focus anchors in base layer while live layer animates smoothly
      const base = depthFieldSvg(g.W, g.H, { pad: 6, rx: 16 })
        + `<g${na('hammer')}></g><g${na('copper-sheet')}></g><g${na('copper-wire')}></g><g${na('bulb-circuit')}></g>`;
      return { svg: base, over: '', head: '' };
    }
    return { svg: this._frameSvg(g, this._stage, 1), over: '', head: '' };
  }

  animate(st, t) {
    const anim = this._anim;
    if (!anim) return;
    const g = this.geo(st);
    const u = this.live.skipping ? 1 : clamp01(t / anim.dur);
    const frame = this.live.shape('mp-live', 'g');
    frame.innerHTML = this._frameSvg(g, anim.stage, u);
    if (u < 1 && !this.live.skipping) this.live.more();
  }

  testState() {
    return {
      stage: this._stage,
      stepIndex: this.stepIndex,
      shape: ['sheet', 'wire', 'circuit'][this._stage],
      bulbLit: this._stage === 2 ? 1 : 0,
      animating: !!this._anim,
    };
  }

  css() {
    return BOND_CSS + (this._narrCss || '') + `
.mp-bar {
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 6px 4px 2px;
}
.mp-act {
  min-height: 44px;
  min-width: 148px;
  padding: 0 20px;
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
.mp-act:focus-visible {
  outline: 3px solid var(--sim-accent);
  outline-offset: 2px;
}
.mp-bar--p .mp-act {
  font-size: 18px;
}
`;
  }
}
