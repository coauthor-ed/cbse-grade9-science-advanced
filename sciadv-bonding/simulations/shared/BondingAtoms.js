/**
 * BondingAtoms.js - Reusable Quill-look SVG atoms, shells, Lewis dots, bonding pairs,
 * lone pairs, unpaired electrons, empty seats, BF3 gap-edge park, and count badges
 * for sciadv-bonding (L01-L03).
 *
 * Theme tokens only (zero hex, zero rgb/rgba). Atoms NEVER have faces.
 */
import { esc } from 'simulations/base/SimUi.js';
import { tone, inkVar, fill, stroke, shade, glossOf } from 'simulations/base/kit/SimSvg.js';
import { na } from 'simulations/base/kit/SimNarration.js';

const TAU = Math.PI * 2;
const f1 = (v) => Number(v).toFixed(1);
const clamp01 = (v) => (v <= 0 ? 0 : v >= 1 ? 1 : v);

export const ATOM_META = Object.freeze({
  H:  Object.freeze({ sym: 'H',  name: 'Hydrogen',  series: 1, valence: 1, period: 1, shells: [1] }),
  Li: Object.freeze({ sym: 'Li', name: 'Lithium',   series: 4, valence: 1, period: 2, shells: [2, 1] }),
  Be: Object.freeze({ sym: 'Be', name: 'Beryllium', series: 8, valence: 2, period: 2, shells: [2, 2] }),
  B:  Object.freeze({ sym: 'B',  name: 'Boron',     series: 2, valence: 3, period: 2, shells: [2, 3] }),
  C:  Object.freeze({ sym: 'C',  name: 'Carbon',    series: 7, valence: 4, period: 2, shells: [2, 4] }),
  N:  Object.freeze({ sym: 'N',  name: 'Nitrogen',  series: 1, valence: 5, period: 2, shells: [2, 5] }),
  O:  Object.freeze({ sym: 'O',  name: 'Oxygen',    series: 6, valence: 6, period: 2, shells: [2, 6] }),
  F:  Object.freeze({ sym: 'F',  name: 'Fluorine',  series: 3, valence: 7, period: 2, shells: [2, 7] }),
  P:  Object.freeze({ sym: 'P',  name: 'Phosphorus',series: 5, valence: 5, period: 3, shells: [2, 8, 5] }),
  S:  Object.freeze({ sym: 'S',  name: 'Sulfur',    series: 5, valence: 6, period: 3, shells: [2, 8, 6] }),
  Cl: Object.freeze({ sym: 'Cl', name: 'Chlorine',  series: 3, valence: 7, period: 3, shells: [2, 8, 7] }),
  Cu: Object.freeze({ sym: 'Cu', name: 'Copper',    series: 8, valence: 1, period: 4, shells: [2, 8, 18, 1] }),
  Na: Object.freeze({ sym: 'Na', name: 'Sodium',    series: 8, valence: 1, period: 3, shells: [2, 8, 1] }),
  M:  Object.freeze({ sym: 'M',  name: 'Metal',     series: 8, valence: 1, period: 3, shells: [1] }),
});

export const DOT_COLORS = Object.freeze({
  bond:     'var(--sim-electron)',
  lone:     'var(--sim-gold)',
  unpaired: 'var(--sim-annot)',
  sea:      'var(--sim-electron)',
  inner:    'var(--sim-label-muted)',
});

export const BOND_CSS = `
.ba-pulse {
  transform-box: fill-box;
  transform-origin: center;
  animation: ba-pulse 1.5s ease-in-out infinite;
}
@keyframes ba-pulse {
  0%, 100% { transform: scale(1); opacity: 0.92; }
  50% { transform: scale(1.24); opacity: 0.42; }
}
.ba-slot-hit {
  cursor: pointer;
  pointer-events: auto;
}
.ba-slot-hit:hover .ba-slot-ring {
  stroke: var(--sim-accent) !important;
  stroke-width: 3 !important;
}
.ba-badge-num {
  font-family: var(--sim-font-display, var(--sim-font));
  font-variant-numeric: tabular-nums;
}
@media (prefers-reduced-motion: reduce) {
  .ba-pulse { animation: none !important; }
}
`;

/** Element series fill token. */
export function atomTone(sym, customSeries) {
  if (typeof customSeries === 'string') return customSeries;
  const s = customSeries ?? ATOM_META[sym]?.series ?? 1;
  return tone(s);
}

/** High-contrast ink token for bold symbols painted on saturated element discs (white in light, deep indigo in dark). */
export function atomInk(sym, customSeries) {
  if (typeof customSeries === 'string') return 'var(--sim-bg-surface)';
  return 'var(--sim-bg-surface)';
}

/** Quiet Quill microscopic depth field behind atoms/molecules (day and night). */
export function depthFieldSvg(w, h, o = {}) {
  const pad = o.pad ?? 6;
  const rx = o.rx ?? 18;
  const x = o.x ?? pad;
  const y = o.y ?? pad;
  const rw = Math.max(40, (o.w ?? (w - pad * 2)));
  const rh = Math.max(40, (o.h ?? (h - pad * 2)));
  const rimCol = 'color-mix(in oklab, var(--sim-stroke) 55%, var(--sim-bg-surface))';
  const fieldFill = 'color-mix(in oklab, var(--sim-bg-surface) 88%, var(--sim-series-1))';
  const poolCol = 'color-mix(in oklab, var(--sim-series-1) 12%, transparent)';
  const poolAlt = 'color-mix(in oklab, var(--sim-series-5) 10%, transparent)';
  const arcCol = 'color-mix(in oklab, var(--sim-stroke) 22%, transparent)';
  return `<g${na(o.narr)}>`
    + `<rect x="${f1(x)}" y="${f1(y + 4)}" width="${f1(rw)}" height="${f1(rh)}" rx="${f1(rx)}" ${fill('color-mix(in oklab, var(--sim-stroke) 32%, var(--sim-bg-deep))')}/>`
    + `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(rw)}" height="${f1(rh)}" rx="${f1(rx)}" ${fill(fieldFill, `stroke:${rimCol};stroke-width:2`)}/>`
    + `<ellipse cx="${f1(x + rw * 0.28)}" cy="${f1(y + rh * 0.30)}" rx="${f1(rw * 0.22)}" ry="${f1(rh * 0.22)}" ${fill(poolCol)}/>`
    + `<ellipse cx="${f1(x + rw * 0.74)}" cy="${f1(y + rh * 0.72)}" rx="${f1(rw * 0.21)}" ry="${f1(rh * 0.20)}" ${fill(poolAlt)}/>`
    + `<circle cx="${f1(x + rw * 0.5)}" cy="${f1(y + rh * 0.5)}" r="${f1(Math.min(rw, rh) * 0.40)}" ${stroke(arcCol, 1.5, 'stroke-dasharray:6 8')}/>`
    + `</g>`;
}

/**
 * Chunky Quill cushion disc: drop lip, flat fill, lower-right cushion shade crescent,
 * top-left specular gloss, and darker rim. Never draws a face.
 */
export function cushionDiscSvg(x, y, r, col, o = {}) {
  const rimW = o.rimW ?? Math.max(2, Math.min(3.4, r * 0.095));
  const lift = o.lift ?? Math.max(2, Math.min(5, r * 0.14));
  const op = o.dim ? (typeof o.dim === 'number' ? o.dim : 0.34) : (o.alpha ?? 1);
  const rimCol = o.rim ?? shade(col, 52);
  const shadeCol = shade(col, 74);
  const glossCol = glossOf(col, 34);
  const parts = [];
  if (o.glow) {
    const gCol = typeof o.glow === 'string' ? o.glow : col;
    parts.push(`<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r * 1.38)}" ${fill(`color-mix(in oklab, ${gCol} 26%, transparent)`)}/>`);
  }
  if (lift > 0) {
    parts.push(`<circle cx="${f1(x)}" cy="${f1(y + lift)}" r="${f1(r)}" ${fill(shade(col, 48), 'opacity:0.65')}/>`);
  }
  parts.push(`<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r)}" ${fill(col)}/>`);
  // Lower-right cushion shade arc inside the rim
  const sr = r * 0.88;
  const a0 = -0.15;
  const a1 = Math.PI * 0.72;
  const sx0 = x + Math.cos(a0) * sr;
  const sy0 = y + Math.sin(a0) * sr;
  const sx1 = x + Math.cos(a1) * sr;
  const sy1 = y + Math.sin(a1) * sr;
  parts.push(`<path d="M${f1(sx0)} ${f1(sy0)} A${f1(sr)} ${f1(sr)} 0 0 1 ${f1(sx1)} ${f1(sy1)}" ${stroke(shadeCol, Math.max(2, r * 0.22), 'opacity:0.7')}/>`);
  // Top-left specular highlight oval
  if (o.gloss !== false && r >= 5) {
    const gx = x - r * 0.32;
    const gy = y - r * 0.34;
    const grx = Math.max(1.8, r * 0.28);
    const gry = Math.max(1.3, r * 0.17);
    parts.push(`<ellipse cx="${f1(gx)}" cy="${f1(gy)}" rx="${f1(grx)}" ry="${f1(gry)}" transform="rotate(-32 ${f1(gx)} ${f1(gy)})" ${fill(glossCol, 'opacity:0.8')}/>`);
  }
  parts.push(`<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r)}" ${stroke(rimCol, rimW)}/>`);
  return `<g${na(o.narr)}${op < 0.999 ? ` style="opacity:${op.toFixed(2)}"` : ''}>${parts.join('')}</g>`;
}

/**
 * Chunky Quill atom disc with Fredoka element symbol (never a face).
 * Options: { r = 28, series, charge, sub, dim, focus, narr }
 */
export function atomDiscSvg(x, y, sym, o = {}) {
  const r = o.r ?? 28;
  const col = atomTone(sym, o.series);
  const ink = atomInk(sym, o.series);
  const op = o.dim ? (typeof o.dim === 'number' ? o.dim : 0.34) : 1;
  const fSize = o.fontSize ?? Math.max(15, Math.round(r * (sym.length > 1 ? 0.84 : 1.02)));
  const parts = [];
  if (o.focus) {
    parts.push(`<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r + 7)}" ${stroke('var(--sim-accent)', 3.2, 'stroke-dasharray:8 5')}/>`);
  }
  parts.push(cushionDiscSvg(x, y, r, col, { glow: o.glow ?? (o.focus ? 'var(--sim-accent)' : false) }));
  parts.push(
    `<text x="${f1(x)}" y="${f1(y + fSize * 0.06)}" text-anchor="middle" dominant-baseline="central" `
    + `style="font-family:var(--sim-font-display,var(--sim-font));font-weight:800;font-size:${fSize}px;fill:${ink}">${esc(sym)}</text>`
  );
  if (o.charge) {
    const cx = x + r * 0.76;
    const cy = y - r * 0.72;
    const cr = Math.max(10, r * 0.36);
    const cCol = String(o.charge).includes('-') ? 'var(--sim-electron)' : 'var(--sim-series-8)';
    const cInk = String(o.charge).includes('-') ? 'var(--sim-ink-on-accent, var(--sim-bg-deep))' : 'var(--sim-ink-on-8, var(--sim-bg-deep))';
    parts.push(cushionDiscSvg(cx, cy, cr, cCol, { lift: 1.5, rimW: 1.8, gloss: false }));
    parts.push(
      `<text x="${f1(cx)}" y="${f1(cy + 0.5)}" text-anchor="middle" dominant-baseline="central" `
      + `style="font-family:var(--sim-font-display,var(--sim-font));font-weight:800;font-size:${Math.max(13, Math.round(cr * 1.25))}px;fill:${cInk}">${esc(String(o.charge))}</text>`
    );
  }
  if (o.sub) {
    const subSize = Math.max(14, o.subSize ?? 14);
    parts.push(
      `<text x="${f1(x)}" y="${f1(y + r + subSize + 6)}" text-anchor="middle" `
      + `style="font-family:var(--sim-font);font-weight:800;font-size:${subSize}px;fill:var(--sim-label-muted)">${esc(o.sub)}</text>`
    );
  }
  return `<g${na(o.narr)}${op < 0.999 ? ` style="opacity:${op.toFixed(2)}"` : ''}>${parts.join('')}</g>`;
}

/**
 * Single chunky Quill electron bead.
 * kind: 'bond' (cyan/blue) | 'lone' (warm gold) | 'unpaired' (rose + pulse ring) | 'sea' | 'inner'
 */
export function electronDotSvg(x, y, o = {}) {
  const kind = o.kind ?? 'bond';
  const r = o.r ?? (kind === 'inner' ? 5 : kind === 'sea' ? 5.5 : 6.8);
  const col = o.color ?? DOT_COLORS[kind] ?? DOT_COLORS.bond;
  const op = o.dim ? (typeof o.dim === 'number' ? o.dim : 0.32) : (o.alpha ?? 1);
  const parts = [];
  if (kind === 'unpaired' && o.pulse !== false) {
    parts.push(
      `<circle class="ba-pulse" cx="${f1(x)}" cy="${f1(y)}" r="${f1(r + 6)}" `
      + `${fill('color-mix(in oklab, var(--sim-annot) 22%, transparent)', 'stroke:var(--sim-annot);stroke-width:2.4')}/>`
    );
  } else if (o.halo) {
    const hCol = typeof o.halo === 'string' ? o.halo : col;
    parts.push(`<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r + 4.5)}" ${fill(`color-mix(in oklab, ${hCol} 24%, transparent)`)}/>`);
  }
  parts.push(cushionDiscSvg(x, y, r, col, { lift: Math.max(1, r * 0.22), rimW: Math.max(1.6, r * 0.26) }));
  return `<g${na(o.narr)}${op < 0.999 ? ` style="opacity:${op.toFixed(2)}"` : ''}>${parts.join('')}</g>`;
}

/** Dashed empty valence seat(s) showing missing electron spots (e.g. H, F, or B's 2 empty seats). */
export function emptySeatSvg(x, y, o = {}) {
  const count = o.count ?? 1;
  const r = o.r ?? 7.4;
  const spread = o.spread ?? 16;
  const ang = o.ang ?? 0;
  const col = o.color ?? 'var(--sim-annot)';
  const dx = Math.cos(ang) * (spread / 2);
  const dy = Math.sin(ang) * (spread / 2);
  const pts = count === 2 ? [{ x: x - dx, y: y - dy }, { x: x + dx, y: y + dy }] : [{ x, y }];
  const pillFill = 'color-mix(in oklab, var(--sim-bg-surface) 75%, transparent)';
  const rings = pts.map((p) =>
    `<circle class="ba-slot-ring" cx="${f1(p.x)}" cy="${f1(p.y)}" r="${f1(r)}" `
    + `${fill(pillFill, `stroke:${col};stroke-width:2.2;stroke-dasharray:4 3`)}/>`
  ).join('');
  return `<g${na(o.narr)}>${rings}</g>`;
}

/**
 * Shell atom diagram (for L01 ValenceShellScene): nucleus disc + concentric shell rings
 * + occupied electrons + clearly marked dashed empty seat(s) on the outer shell.
 * Returns { svg, outerR, seats }.
 */
export function shellAtomSvg(x, y, sym, o = {}) {
  const meta = ATOM_META[sym] ?? ATOM_META.H;
  const shells = o.shells ?? meta.shells;
  const nucleusR = o.nucleusR ?? 22;
  const shellGap = o.shellGap ?? 28;
  const outerIdx = shells.length - 1;
  const outerR = nucleusR + shellGap * shells.length;
  const emptySeats = o.emptySeats ?? 0;
  const outerCap = o.outerCap ?? (shells[outerIdx] + emptySeats);
  const startAng = o.startAng ?? 0;
  const parts = [];
  const seats = [];

  for (let si = 0; si < shells.length; si++) {
    const sr = nucleusR + shellGap * (si + 1);
    const isOuter = si === outerIdx;
    const ringCol = isOuter
      ? (o.focusOuter ? 'var(--sim-accent)' : 'var(--sim-stroke)')
      : 'color-mix(in oklab, var(--sim-stroke) 55%, transparent)';
    const ringW = isOuter ? (o.focusOuter ? 3.2 : 2.4) : 1.8;
    parts.push(
      `<circle${isOuter ? na(o.shellNarr) : ''} cx="${f1(x)}" cy="${f1(y)}" r="${f1(sr)}" `
      + `${stroke(ringCol, ringW, isOuter ? '' : 'stroke-dasharray:5 5')}/>`
    );

    const nDots = shells[si];
    const totalSlots = isOuter ? Math.max(nDots, outerCap) : nDots;
    for (let di = 0; di < totalSlots; di++) {
      const ang = startAng + (di / Math.max(1, totalSlots)) * TAU;
      const ex = x + Math.cos(ang) * sr;
      const ey = y + Math.sin(ang) * sr;
      const isEmpty = isOuter && di >= nDots;
      if (isOuter) seats.push({ x: ex, y: ey, ang, occupied: !isEmpty });
      if (isEmpty) {
        parts.push(emptySeatSvg(ex, ey, { r: 7.5, color: 'var(--sim-annot)', narr: di === nDots ? o.emptyNarr : '' }));
      } else {
        const kind = isOuter ? (o.outerKind ?? 'lone') : 'inner';
        parts.push(electronDotSvg(ex, ey, { kind, r: isOuter ? 6.6 : 4.8, halo: isOuter && o.focusOuter }));
      }
    }
  }

  parts.push(atomDiscSvg(x, y, sym, { r: nucleusR, series: o.series, fontSize: o.fontSize }));
  const op = o.dim ? (typeof o.dim === 'number' ? o.dim : 0.34) : 1;
  return {
    svg: `<g${na(o.narr)}${op < 0.999 ? ` style="opacity:${op.toFixed(2)}"` : ''}>${parts.join('')}</g>`,
    outerR,
    seats,
  };
}

/**
 * Pure geometry for Lewis valence slots around an atom.
 * sides: 4 (cardinal top/right/bottom/left), 3 (BF3 trigonal), or 6 (SF6 octahedral).
 */
export function valenceSlots(x, y, r = 28, o = {}) {
  const sides = o.sides ?? 4;
  const dist = o.dist ?? (r + 16);
  const spread = o.spread ?? 13;
  const startAng = o.startAng ?? -Math.PI / 2;
  const names4 = ['top', 'right', 'bottom', 'left'];
  const list = [];
  for (let i = 0; i < sides; i++) {
    const ang = startAng + (i / sides) * TAU;
    const cx = x + Math.cos(ang) * dist;
    const cy = y + Math.sin(ang) * dist;
    const tx = -Math.sin(ang) * (spread / 2);
    const ty = Math.cos(ang) * (spread / 2);
    list.push({
      id: sides === 4 ? names4[i] : `s${i}`,
      ang,
      cx,
      cy,
      dots: [
        { x: cx - tx, y: cy - ty },
        { x: cx + tx, y: cy + ty },
      ],
    });
  }
  if (sides === 4) {
    return Object.assign(list, {
      top: list[0], right: list[1], bottom: list[2], left: list[3],
    });
  }
  return list;
}

/**
 * Shared bonding pair(s) between two atoms at (x0, y0) and (x1, y1).
 * Distinct from lone pairs in colour (--sim-electron), shared capsule halo, AND between-atom position.
 * Options: { order = 1 | 2, mode = 'dots' | 'line' | 'both', dotR = 6.6, spread = 14,
 *            pairGap = 20, progress = 1, highlight = false, dim = false, narr }
 */
export function bondingPairSvg(x0, y0, x1, y1, o = {}) {
  const order = o.order ?? 1;
  const mode = o.mode ?? 'dots';
  const dotR = o.dotR ?? 6.6;
  const spread = o.spread ?? 14;
  const pairGap = o.pairGap ?? 20;
  const p = clamp01(o.progress ?? 1);
  if (p <= 0.01) return '';

  const mx = (x0 + x1) / 2;
  const my = (y0 + y1) / 2;
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = Math.max(1, Math.hypot(dx, dy));
  const ux = dx / len;
  const uy = dy / len;
  const px = -uy;
  const py = ux;
  const deg = (Math.atan2(dy, dx) * 180) / Math.PI;
  const op = (o.dim ? 0.34 : 1) * Math.min(1, p * 1.4);
  const parts = [];

  const capFill = o.highlight
    ? 'color-mix(in oklab, var(--sim-accent) 30%, transparent)'
    : 'color-mix(in oklab, var(--sim-electron) 20%, transparent)';
  const capRim = o.highlight ? 'var(--sim-accent)' : 'color-mix(in oklab, var(--sim-electron) 72%, var(--sim-stroke))';

  // Soft shared-pair capsule bridging the gap
  const capW = (order === 2 ? pairGap + dotR * 3.2 : dotR * 3.4) * (0.4 + 0.6 * p);
  const capH = spread + dotR * 3.2;
  if (mode !== 'line') {
    parts.push(
      `<rect x="${f1(-capW / 2)}" y="${f1(-capH / 2)}" width="${f1(capW)}" height="${f1(capH)}" rx="${f1(Math.min(capW, capH) / 2)}" `
      + `transform="translate(${f1(mx)} ${f1(my)}) rotate(${f1(deg)})" `
      + `${fill(capFill, `stroke:${capRim};stroke-width:${o.highlight ? 2.4 : 1.8}`)}/>`
    );
  }

  // Optional covalent bond line(s)
  if (mode === 'line' || mode === 'both') {
    const lineHalf = Math.max(10, Math.min(len * 0.24, 24)) * p;
    const offsets = order === 2 ? [-5.5, 5.5] : [0];
    for (const off of offsets) {
      const lx0 = mx - ux * lineHalf + px * off;
      const ly0 = my - uy * lineHalf + py * off;
      const lx1 = mx + ux * lineHalf + px * off;
      const ly1 = my + uy * lineHalf + py * off;
      parts.push(`<line x1="${f1(lx0)}" y1="${f1(ly0)}" x2="${f1(lx1)}" y2="${f1(ly1)}" ${stroke(shade('var(--sim-electron)', 55), 6.5)}/>`);
      parts.push(`<line x1="${f1(lx0)}" y1="${f1(ly0)}" x2="${f1(lx1)}" y2="${f1(ly1)}" ${stroke('var(--sim-electron)', 3.8)}/>`);
    }
  }

  // Crisp shared-pair electron beads (sliding inward from each atom as progress 0 -> 1)
  if (mode === 'dots' || mode === 'both') {
    const axialOffsets = order === 2 ? [-pairGap / 2, pairGap / 2] : [0];
    const pull = (1 - p) * Math.min(26, len * 0.22);
    for (const ax of axialOffsets) {
      const cx = mx + ux * ax;
      const cy = my + uy * ax;
      const d1x = cx + px * (spread / 2) - ux * pull;
      const d1y = cy + py * (spread / 2) - uy * pull;
      const d2x = cx - px * (spread / 2) + ux * pull;
      const d2y = cy - py * (spread / 2) + uy * pull;
      parts.push(electronDotSvg(d1x, d1y, { kind: 'bond', r: dotR }));
      parts.push(electronDotSvg(d2x, d2y, { kind: 'bond', r: dotR }));
    }
  }

  return `<g${na(o.narr)}${op < 0.999 ? ` style="opacity:${op.toFixed(2)}"` : ''}>${parts.join('')}</g>`;
}

function resolveAngle(ang) {
  if (typeof ang === 'number') return ang;
  if (ang === 'top' || ang === 'up') return -Math.PI / 2;
  if (ang === 'right') return 0;
  if (ang === 'bottom' || ang === 'down') return Math.PI / 2;
  if (ang === 'left') return Math.PI;
  return -Math.PI / 2;
}

/**
 * Lone pair hugging ONE atom's outer side. Distinct in colour (--sim-gold) AND outer hug position.
 * ang: radians or 'top'|'right'|'bottom'|'left'.
 */
export function lonePairSvg(cx, cy, ang, dist = 42, o = {}) {
  const p = clamp01(o.progress ?? 1);
  if (p <= 0.01) return '';
  const a = resolveAngle(ang);
  const spread = o.spread ?? 13;
  const dotR = o.r ?? 6.2;
  const bx = cx + Math.cos(a) * dist;
  const by = cy + Math.sin(a) * dist;
  const tx = -Math.sin(a) * (spread / 2);
  const ty = Math.cos(a) * (spread / 2);
  const deg = (a * 180) / Math.PI;
  const op = (o.dim ? 0.34 : 1) * Math.min(1, p * 1.4);
  const hugFill = 'color-mix(in oklab, var(--sim-gold) 20%, transparent)';
  const hugRim = 'color-mix(in oklab, var(--sim-gold) 65%, var(--sim-stroke))';
  const parts = [];
  if (o.capsule !== false) {
    parts.push(
      `<rect x="${f1(-dotR * 1.45)}" y="${f1(-(spread / 2 + dotR * 1.45))}" `
      + `width="${f1(dotR * 2.9)}" height="${f1(spread + dotR * 2.9)}" rx="${f1(dotR * 1.45)}" `
      + `transform="translate(${f1(bx)} ${f1(by)}) rotate(${f1(deg)})" `
      + `${fill(hugFill, `stroke:${hugRim};stroke-width:1.6`)}/>`
    );
  }
  const slide = (1 - p) * 14;
  const ox = Math.cos(a) * slide;
  const oy = Math.sin(a) * slide;
  parts.push(electronDotSvg(bx - tx + ox, by - ty + oy, { kind: 'lone', r: dotR }));
  parts.push(electronDotSvg(bx + tx + ox, by + ty + oy, { kind: 'lone', r: dotR }));
  return `<g${na(o.narr)}${op < 0.999 ? ` style="opacity:${op.toFixed(2)}"` : ''}>${parts.join('')}</g>`;
}

/** Single unpaired electron on one atom's outer side (e.g. N's 7th dot in NO). */
export function unpairedDotSvg(cx, cy, ang, dist = 42, o = {}) {
  const a = resolveAngle(ang);
  const bx = cx + Math.cos(a) * dist;
  const by = cy + Math.sin(a) * dist;
  return electronDotSvg(bx, by, { kind: 'unpaired', r: o.r ?? 6.8, pulse: o.pulse ?? true, dim: o.dim, narr: o.narr });
}

/**
 * BF3 PM Q-63b gap-edge park marker:
 * Slides a fluorine lone pair to the edge of boron's gap and parks it there with a clear
 * stop-bar dock while fluorine stays at 8 (no counter drops).
 */
export function gapParkSvg(from, park, o = {}) {
  const p = clamp01(o.progress ?? 1);
  const spread = o.spread ?? 13;
  const dotR = o.r ?? 6.2;
  const dx = park.x - from.x;
  const dy = park.y - from.y;
  const len = Math.max(1, Math.hypot(dx, dy));
  const ux = dx / len;
  const uy = dy / len;
  const px = -uy;
  const py = ux;
  const cx = from.x + dx * p;
  const cy = from.y + dy * p;
  const deg = (Math.atan2(dy, dx) * 180) / Math.PI;
  const dockCol = 'var(--sim-warning)';
  const parts = [];

  // Dotted travel guide from fluorine's side to boron's gap edge
  parts.push(
    `<line x1="${f1(from.x)}" y1="${f1(from.y)}" x2="${f1(park.x)}" y2="${f1(park.y)}" `
    + `${stroke(dockCol, 2.2, 'stroke-dasharray:4 4;opacity:0.85')}/>`
  );
  // Stop-bar dock at the gap edge (shows the pair parks here, not inside B's shell)
  const barX = park.x + ux * (dotR + 5);
  const barY = park.y + uy * (dotR + 5);
  parts.push(
    `<line x1="${f1(barX - px * 14)}" y1="${f1(barY - py * 14)}" x2="${f1(barX + px * 14)}" y2="${f1(barY + py * 14)}" `
    + `${stroke(dockCol, 3.6)}/>`
  );
  // Dashed park bracket around the parked position
  parts.push(
    `<rect x="${f1(-dotR * 1.7)}" y="${f1(-(spread / 2 + dotR * 1.6))}" `
    + `width="${f1(dotR * 3.4)}" height="${f1(spread + dotR * 3.2)}" rx="${f1(dotR * 1.7)}" `
    + `transform="translate(${f1(park.x)} ${f1(park.y)}) rotate(${f1(deg)})" `
    + `${fill('color-mix(in oklab, var(--sim-warning) 16%, transparent)', `stroke:${dockCol};stroke-width:2;stroke-dasharray:4 3`)}/>`
  );
  // The lone pair itself (keeps its warm gold lone-pair identity!)
  parts.push(electronDotSvg(cx - px * (spread / 2), cy - py * (spread / 2), { kind: 'lone', r: dotR }));
  parts.push(electronDotSvg(cx + px * (spread / 2), cy + py * (spread / 2), { kind: 'lone', r: dotR }));

  if (o.label) {
    const lx = park.x + (o.labelDx ?? 0);
    const ly = park.y + (o.labelDy ?? -24);
    parts.push(
      `<text x="${f1(lx)}" y="${f1(ly)}" text-anchor="middle" `
      + `style="font-family:var(--sim-font);font-weight:800;font-size:14px;fill:var(--sim-warning)">${esc(o.label)}</text>`
    );
  }
  return `<g${na(o.narr)}>${parts.join('')}</g>`;
}

/**
 * Chunky Quill Fredoka count-up badge (2, 6, 7, 8, 12) with status tone and guaranteed inkOn contrast.
 * status: 'ok' | 'short' | 'expanded' | 'odd' | 'neutral'
 */
export function countBadgeSvg(x, y, value, o = {}) {
  const status = o.status ?? 'neutral';
  const map = {
    ok:       { bg: 'var(--sim-good)',     ink: 'var(--sim-bg-surface)' },
    short:    { bg: 'var(--sim-warning)',  ink: 'var(--sim-bg-surface)' },
    expanded: { bg: 'var(--sim-series-5)', ink: 'var(--sim-bg-surface)' },
    odd:      { bg: 'var(--sim-series-4)', ink: 'var(--sim-bg-surface)' },
    neutral:  { bg: 'var(--sim-bg-surface)', ink: 'var(--sim-label)' },
  };
  const pal = map[status] ?? map.neutral;
  const text = `${o.prefix ?? ''}${value}${o.suffix ?? ''}`;
  const fontSize = o.fontSize ?? 18;
  const padX = o.padX ?? 12;
  const h = o.height ?? Math.max(30, Math.round(fontSize * 1.65));
  const w = o.width ?? Math.max(h + 6, Math.round(text.length * fontSize * 0.62 + padX * 2));
  const rx = h / 2;
  const rimCol = status === 'neutral' ? 'var(--sim-stroke)' : shade(pal.bg, 56);
  const lipCol = status === 'neutral' ? 'var(--sim-stroke)' : shade(pal.bg, 48);
  return `<g${na(o.narr)}>`
    + `<rect x="${f1(x - w / 2)}" y="${f1(y - h / 2 + 3.5)}" width="${f1(w)}" height="${f1(h)}" rx="${f1(rx)}" ${fill(lipCol, 'opacity:0.75')}/>`
    + `<rect x="${f1(x - w / 2)}" y="${f1(y - h / 2)}" width="${f1(w)}" height="${f1(h)}" rx="${f1(rx)}" ${fill(pal.bg, `stroke:${rimCol};stroke-width:2.2`)}/>`
    + `<text class="ba-badge-num" x="${f1(x)}" y="${f1(y + 1)}" text-anchor="middle" dominant-baseline="central" `
    + `style="font-weight:800;font-size:${fontSize}px;fill:${pal.ink}">${esc(text)}</text>`
    + `</g>`;
}

/**
 * Update a flying electron dot on SvgScene's live layer (pairs cleanly with flyTo / flyMany).
 */
export function liveElectron(live, key, x, y, o = {}) {
  const kind = o.kind ?? 'bond';
  const r = o.r ?? 6.6;
  const col = o.color ?? DOT_COLORS[kind] ?? DOT_COLORS.bond;
  const grp = live.shape(key, 'g', { parent: o.parent });
  live.attrs(grp, { transform: `translate(${f1(x)} ${f1(y)})` });
  if (o.alpha != null) live.css(grp, { opacity: o.alpha.toFixed(3) });
  if (!grp.dataset.built || grp.dataset.kind !== kind) {
    grp.dataset.built = '1';
    grp.dataset.kind = kind;
    grp.innerHTML = cushionDiscSvg(0, 0, r, col, { lift: Math.max(1, r * 0.2), rimW: 1.8 });
  }
  return grp;
}
