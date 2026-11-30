/**
 * QuillHost.js - Clean Quill corner badge, DOM mascot mount helper, and
 * data-narr Focus wiring helper for sciadv-bonding (L01-L03).
 *
 * Theme tokens only (zero hex, zero rgb/rgba). Never puts Quill inside microscopic
 * evidence; use only in a dedicated non-overlapping corner or game/prompt host.
 */
import { esc } from 'simulations/base/SimUi.js';
import { SimMascotDom } from 'simulations/base/SimMascotDom.js';
import { fill, stroke, shade } from 'simulations/base/kit/SimSvg.js';
import { na, narrOn, narrKeepColourCss, tagEl } from 'simulations/base/kit/SimNarration.js';

export { na as narrAttr, tagEl };

const f1 = (v) => Number(v).toFixed(1);

export const QUILL_HOST_CSS = `
.qh-badge-text {
  font-family: var(--sim-font);
  font-weight: 800;
  font-size: 14px;
  fill: var(--sim-label);
}
`;

/**
 * Non-overlapping SVG Quill penguin corner badge using official Quill proportions
 * and --quill-* CSS tokens (with --sim-* fallbacks; zero hex/rgb/rgba).
 * (x, y) = centre of the circular badge medallion.
 */
export function quillBadgeSvg(x, y, o = {}) {
  const r = o.r ?? 28;
  const flip = !!o.flip;
  const expr = o.expression ?? 'happy';
  const label = o.label ?? '';
  const side = o.side ?? 'right';
  const sc = (r * 1.48) / 240;

  const bodyCol = 'var(--quill-body-mid, var(--sim-series-5))';
  const bodyHi = 'var(--quill-body-hi, var(--sim-series-1))';
  const limbCol = 'var(--quill-limb, var(--sim-label))';
  const bellyCol = 'var(--quill-belly, var(--sim-bg-surface))';
  const footCol = 'var(--quill-foot, var(--sim-series-8))';
  const beakCol = 'var(--quill-beak, var(--sim-series-8))';
  const scarfCol = 'var(--quill-scarf, var(--sim-series-4))';
  const irisCol = 'var(--quill-iris, var(--sim-bg-deep))';

  const browDy = expr === 'surprised' ? -4 : expr === 'think' ? 2 : 0;
  const browTilt = expr === 'surprised' ? -10 : expr === 'think' ? 10 : 0;
  const parts = [];

  // Medallion cushion frame
  parts.push(`<circle cx="${f1(x)}" cy="${f1(y + 3)}" r="${f1(r)}" ${fill(shade('var(--sim-stroke)', 60), 'opacity:0.65')}/>`);
  parts.push(`<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r)}" ${fill('var(--sim-bg-surface)', 'stroke:var(--sim-accent);stroke-width:2.5')}/>`);

  // Official Quill silhouette scaled inside the medallion
  const sx = flip ? -sc : sc;
  const tx = x;
  const ty = y - r * 0.84;
  parts.push(
    `<g transform="translate(${f1(tx)} ${f1(ty)}) scale(${sx.toFixed(4)} ${sc.toFixed(4)}) translate(-120 0)">`
    + `<path d="M52 150Q18 168 28 222 54 218 68 188Z" ${fill(limbCol)}/>`
    + `<path d="M188 150Q222 168 212 222 186 218 172 188Z" ${fill(limbCol)}/>`
    + `<ellipse cx="92.5" cy="264" rx="20" ry="10" ${fill(footCol)}/>`
    + `<ellipse cx="147.5" cy="264" rx="20" ry="10" ${fill(footCol)}/>`
    + `<path d="M120 18C172 18 198 64 196 124 194 188 162 252 120 256 78 252 46 188 44 124 42 64 68 18 120 18Z" ${fill(bodyCol, `stroke:${limbCol};stroke-width:6`)}/>`
    + `<path d="M82 38C102 22 142 20 162 34 140 28 104 30 82 42Z" ${fill(bodyHi, 'opacity:0.75')}/>`
    + `<ellipse cx="120" cy="186" rx="48" ry="56" ${fill(bellyCol)}/>`
    + `<path d="M64 168Q120 200 176 168L184 192Q120 222 56 192Z" ${fill(scarfCol)}/>`
    + `<path d="M168 182l22 10q13 30-8 46-6-18-21-36z" ${fill(scarfCol)}/>`
    + `<ellipse cx="100" cy="104" rx="18" ry="20" ${fill(bellyCol)}/>`
    + `<ellipse cx="140" cy="104" rx="18" ry="20" ${fill(bellyCol)}/>`
    + `<circle cx="103" cy="108" r="8" ${fill(irisCol)}/>`
    + `<circle cx="137" cy="108" r="8" ${fill(irisCol)}/>`
    + `<circle cx="100" cy="103" r="3" ${fill(bellyCol)}/>`
    + `<circle cx="134" cy="103" r="3" ${fill(bellyCol)}/>`
    + `<path d="M82 ${80 + browDy} Q96 ${74 + browDy} 106 ${80 + browDy}" transform="rotate(${browTilt} 100 ${80 + browDy})" ${stroke(limbCol, 6)}/>`
    + `<path d="M134 ${80 + browDy} Q144 ${74 + browDy} 158 ${80 + browDy}" transform="rotate(${-browTilt} 140 ${80 + browDy})" ${stroke(limbCol, 6)}/>`
    + `<path d="M101 130Q120 148 139 130 134 154 120 154 106 154 101 130Z" ${fill(beakCol)}/>`
    + `</g>`
  );

  // Optional crisp speech pill beside Quill (never overlaps the stage hero)
  if (label) {
    const padX = 12;
    const tw = Math.max(68, label.length * 8.4 + padX * 2);
    const th = 30;
    const bx = side === 'left' ? x - r - 10 - tw : x + r + 10;
    const by = y - th / 2;
    parts.push(`<rect x="${f1(bx)}" y="${f1(by + 3)}" width="${f1(tw)}" height="${f1(th)}" rx="15" ${fill(shade('var(--sim-stroke)', 62), 'opacity:0.6')}/>`);
    parts.push(`<rect x="${f1(bx)}" y="${f1(by)}" width="${f1(tw)}" height="${f1(th)}" rx="15" ${fill('var(--sim-bg-surface)', 'stroke:var(--sim-stroke);stroke-width:2')}/>`);
    parts.push(`<text class="qh-badge-text" x="${f1(bx + tw / 2)}" y="${f1(y + 1)}" text-anchor="middle" dominant-baseline="central">${esc(label)}</text>`);
  }

  return `<g${na(o.narr ?? '')}>${parts.join('')}</g>`;
}

/** Mount interactive DOM Quill in a safe corner of a DomSimulation / GameFrame scene. */
export function mountQuillCorner(root, o = {}) {
  return SimMascotDom.mount(root, {
    x: o.x ?? 62,
    y: o.y ?? 420,
    height: o.height ?? 112,
    flip: !!o.flip,
    bubbleSide: o.bubbleSide ?? 'right',
  });
}

/** Return SimMascotDom styles + QuillHost styles for DomSimulation scenes. */
export function quillHostStyles(includeMascot = false) {
  return QUILL_HOST_CSS + (includeMascot ? SimMascotDom.styles() : '');
}

/** Wrap SVG markup with a data-narr Focus id and optional dim / transform. */
export function focusGroup(id, inner, o = {}) {
  const op = o.dim ? (typeof o.dim === 'number' ? o.dim : 0.34) : 1;
  const tr = o.transform ? ` transform="${o.transform}"` : '';
  const st = op < 0.999 ? ` style="opacity:${op.toFixed(2)}"` : '';
  return `<g${na(id)}${tr}${st}>${inner}</g>`;
}

/**
 * Wire narrationFocus() cleanly on any SvgScene / DomSimulation, keeping chemistry
 * colour roles intact under narration highlight.
 */
export function wireNarrationFocus(scene, keepColourIds = [], selector = '[data-narr]') {
  scene.narrationFocus = (focusState) => narrOn(scene, focusState);
  return keepColourIds.length ? narrKeepColourCss(keepColourIds, selector) : '';
}
