/**
 * MetalLattice.js - Reusable Quill-look metal cation lattice (4x6 or 4x4, 1 valence e/atom),
 * drifting delocalised electron sea, directional covalent-pair overlay, hammer + sliding layer,
 * wire pull elongation, battery drift (- to +), hot-end flame + vibrating cations, and
 * 3-way bond contrast (covalent / ionic / metallic) for sciadv-bonding (L02 s07 & L03).
 *
 * Theme tokens only (zero hex, zero rgb/rgba). Cations NEVER have faces.
 */
import { esc } from 'simulations/base/SimUi.js';
import { fill, stroke, shade, glossOf } from 'simulations/base/kit/SimSvg.js';
import { mulberry32 } from 'simulations/base/kit/SimLook.js';
import { na } from 'simulations/base/kit/SimNarration.js';
import { cushionDiscSvg, electronDotSvg, bondingPairSvg } from './BondingAtoms.js';

const TAU = Math.PI * 2;
const f1 = (v) => Number(v).toFixed(1);
const clamp01 = (v) => (v <= 0 ? 0 : v >= 1 ? 1 : v);

export const METAL_CSS = `
.ml-vibe {
  transform-box: fill-box;
  transform-origin: center;
}
`;

/**
 * Pure lattice layout for rows x cols positive cations (default 4 x 6 = 24 cations).
 * Supports hammer layer slide (slideFrac), wire pull elongation (stretch),
 * directional crystal crack (crack), and thermal vibration from left hot end (heat, phase).
 */
export function latticeLayout(x, y, w, h, o = {}) {
  const rows = o.rows ?? 4;
  const cols = o.cols ?? 6;
  const padX = o.padX ?? 26;
  const padY = o.padY ?? 22;
  const slideRows = o.slideRows ?? Math.floor(rows / 2);
  const slideFrac = o.slideFrac ?? 0;
  const stretch = clamp01(o.stretch ?? 0);
  const crack = clamp01(o.crack ?? 0);
  const heat = clamp01(o.heat ?? 0);
  const phase = o.phase ?? 0;

  const baseW = w - padX * 2;
  const baseH = h - padY * 2;
  const effW = baseW * (1 + stretch * 0.24);
  const effH = baseH * (1 - stretch * 0.22);
  const dx = cols > 1 ? effW / (cols - 1) : 0;
  const dy = rows > 1 ? effH / (rows - 1) : 0;
  const originX = x + (w - effW) / 2;
  const originY = y + (h - effH) / 2;
  const cationR = o.cationR ?? Math.max(10, Math.min(18, Math.min(dx, dy) * 0.31));

  const cations = [];
  for (let ri = 0; ri < rows; ri++) {
    for (let ci = 0; ci < cols; ci++) {
      const topHalf = ri < slideRows;
      let px = originX + ci * dx + (topHalf ? slideFrac * dx : 0);
      let py = originY + ri * dy;
      if (crack > 0) {
        // Pinned crystal splits cleanly along the shear plane
        py += topHalf ? -crack * 11 : crack * 11;
        px += topHalf ? crack * 10 : -crack * 4;
      }
      let vibeAmp = 0;
      if (heat > 0) {
        const colFrac = cols > 1 ? 1 - ci / (cols - 1) : 1;
        vibeAmp = heat * (1.2 + colFrac * 4.2);
        const seedAng = (ri * 7 + ci * 13) * 1.1;
        px += Math.sin(phase * 9.5 + seedAng) * vibeAmp;
        py += Math.cos(phase * 11.2 + seedAng * 1.3) * vibeAmp * 0.75;
      }
      cations.push({
        id: `c-${ri}-${ci}`,
        r: ri,
        col: ci,
        x: px,
        y: py,
        topHalf,
        vibeAmp,
      });
    }
  }

  // Nearest-neighbour grid edges (for covalent pair overlay / shortage counting)
  const edges = [];
  for (let ri = 0; ri < rows; ri++) {
    for (let ci = 0; ci < cols; ci++) {
      const idx = ri * cols + ci;
      if (ci + 1 < cols) {
        edges.push({ a: idx, b: idx + 1, shear: false, orient: 'h' });
      }
      if (ri + 1 < rows) {
        edges.push({ a: idx, b: idx + cols, shear: ri === slideRows - 1, orient: 'v' });
      }
    }
  }

  const shearY = originY + (slideRows - 0.5) * dy;
  const slabPadX = Math.max(14, cationR + 9);
  const slabPadY = Math.max(12, cationR + 8);
  const box = {
    x: originX - slabPadX,
    y: originY - slabPadY - (crack > 0 ? crack * 10 : 0),
    w: effW + slabPadX * 2 + Math.max(0, slideFrac * dx),
    h: effH + slabPadY * 2 + (crack > 0 ? crack * 20 : 0),
  };
  return { rows, cols, cations, edges, dx, dy, cationR, shearY, box, slideRows, crack, stretch, heat };
}

/** Deterministic sea electron positions (1 valence e per cation by default). */
export function seaElectrons(layout, o = {}) {
  const count = o.count ?? layout.cations.length;
  const phase = o.phase ?? 0;
  const drift = o.drift ?? 0;
  const heat = clamp01(o.heat ?? layout.heat ?? 0);
  const trapped = !!o.trapped;
  const rand = mulberry32(o.seed ?? 4207);
  const { box, cations } = layout;
  const pad = 10;
  const innerW = Math.max(20, box.w - pad * 2);
  const innerH = Math.max(20, box.h - pad * 2);
  const list = [];

  for (let i = 0; i < count; i++) {
    const u0 = rand();
    const v0 = rand();
    const spd = 0.7 + rand() * 0.9;
    const ang = rand() * TAU;
    if (trapped && cations[i % cations.length]) {
      const host = cations[i % cations.length];
      const orbitR = layout.cationR + 6;
      const a = ang + phase * 1.4;
      list.push({
        id: `e-${i}`,
        x: host.x + Math.cos(a) * orbitR,
        y: host.y + Math.sin(a) * orbitR,
        fast: false,
      });
      continue;
    }
    const localHeat = heat > 0 ? 1 + heat * (1.8 - u0 * 1.3) : 1;
    const tEff = phase * spd * localHeat;
    const wanderX = Math.cos(ang + tEff * 1.4) * 14 * localHeat;
    const wanderY = Math.sin(ang * 1.3 + tEff * 1.7) * 12 * localHeat;
    const rawX = u0 * innerW + wanderX + drift * phase * 54;
    const wrappedX = ((rawX % innerW) + innerW) % innerW;
    const rawY = v0 * innerH + wanderY;
    const wrappedY = ((rawY % innerH) + innerH) % innerH;
    list.push({
      id: `e-${i}`,
      x: box.x + pad + wrappedX,
      y: box.y + pad + wrappedY,
      fast: heat > 0.25 && wrappedX < innerW * 0.45,
    });
  }
  return list;
}

/**
 * Render the complete Quill metal lattice (slab + optional pair overlay + cations + optional sea).
 * Options: { showSea = true, seaCount, phase = 0, drift = 0, trapped = false,
 *            showPairs = false, filledEdges, crack, showPlus = true, heat = 0,
 *            latticeNarr, cationsNarr, seaNarr, pairsNarr, crackNarr }
 */
export function metalLatticeSvg(layout, o = {}) {
  const { cations, edges, box, cationR, shearY } = layout;
  const crack = clamp01(o.crack ?? layout.crack ?? 0);
  const heat = clamp01(o.heat ?? layout.heat ?? 0);
  const showSea = o.showSea !== false;
  const showPairs = !!o.showPairs;
  const showPlus = o.showPlus !== false;
  const parts = [];

  // Metal slab cushion frame (splits cleanly when pinned covalent crystal cracks)
  const slabFill = 'color-mix(in oklab, var(--sim-bg-surface) 80%, var(--sim-electron))';
  const slabRim = 'color-mix(in oklab, var(--sim-stroke) 85%, var(--sim-label))';
  const slabLip = shade('var(--sim-stroke)', 56);

  if (crack > 0.08) {
    const gap = crack * 10;
    const topH = Math.max(24, shearY - box.y - gap * 0.5);
    const botY = shearY + gap * 0.5;
    const botH = Math.max(24, box.y + box.h - botY);
    parts.push(`<rect x="${f1(box.x + crack * 8)}" y="${f1(box.y)}" width="${f1(box.w - crack * 8)}" height="${f1(topH)}" rx="12" ${fill(slabFill, `stroke:${slabRim};stroke-width:2.2`)}/>`);
    parts.push(`<rect x="${f1(box.x)}" y="${f1(botY + 3.5)}" width="${f1(box.w)}" height="${f1(botH)}" rx="12" ${fill(slabLip, 'opacity:0.6')}/>`);
    parts.push(`<rect x="${f1(box.x)}" y="${f1(botY)}" width="${f1(box.w)}" height="${f1(botH)}" rx="12" ${fill(slabFill, `stroke:${slabRim};stroke-width:2.2`)}/>`);
  } else {
    parts.push(`<rect x="${f1(box.x)}" y="${f1(box.y + 4.5)}" width="${f1(box.w)}" height="${f1(box.h)}" rx="14" ${fill(slabLip, 'opacity:0.62')}/>`);
    parts.push(`<rect x="${f1(box.x)}" y="${f1(box.y)}" width="${f1(box.w)}" height="${f1(box.h)}" rx="14" ${fill(slabFill, `stroke:${slabRim};stroke-width:2.4`)}/>`);
  }

  // Optional thermal wash on hot left end (layered translucent bands, zero hex)
  if (heat > 0.05) {
    const w1 = box.w * 0.34;
    const w2 = box.w * 0.56;
    parts.push(`<rect x="${f1(box.x + 2)}" y="${f1(box.y + 2)}" width="${f1(w2)}" height="${f1(box.h - 4)}" rx="11" ${fill('color-mix(in oklab, var(--sim-gold) 14%, transparent)')}/>`);
    parts.push(`<rect x="${f1(box.x + 2)}" y="${f1(box.y + 2)}" width="${f1(w1)}" height="${f1(box.h - 4)}" rx="11" ${fill(`color-mix(in oklab, var(--sim-flame) ${Math.round(heat * 22)}%, transparent)`)}/>`);
  }

  // Optional directional covalent-pair overlay (ManyAtomsScene, PairModelScene, LayerSlideScene crack world)
  if (showPairs) {
    const filled = o.filledEdges ?? edges.length;
    const pairParts = [];
    for (let ei = 0; ei < edges.length; ei++) {
      const ed = edges[ei];
      const ca = cations[ed.a];
      const cb = cations[ed.b];
      if (!ca || !cb) continue;
      if (ei < filled) {
        if (crack > 0.15 && ed.shear) {
          // Snapped directional bond along the crack line
          const mx = (ca.x + cb.x) / 2;
          const my = (ca.y + cb.y) / 2;
          pairParts.push(`<line x1="${f1(ca.x)}" y1="${f1(ca.y)}" x2="${f1(mx - 4)}" y2="${f1(my - 4)}" ${stroke('var(--sim-danger)', 3, 'stroke-dasharray:3 3')}/>`);
          pairParts.push(`<line x1="${f1(mx + 4)}" y1="${f1(my + 4)}" x2="${f1(cb.x)}" y2="${f1(cb.y)}" ${stroke('var(--sim-danger)', 3, 'stroke-dasharray:3 3')}/>`);
        } else {
          pairParts.push(bondingPairSvg(ca.x, ca.y, cb.x, cb.y, {
            dotR: Math.max(3.6, cationR * 0.25),
            spread: Math.max(7, cationR * 0.52),
            mode: o.pairMode ?? 'dots',
          }));
        }
      } else {
        // Shortage: empty dashed neighbour edge
        pairParts.push(`<line x1="${f1(ca.x)}" y1="${f1(ca.y)}" x2="${f1(cb.x)}" y2="${f1(cb.y)}" ${stroke('var(--sim-annot)', 2, 'stroke-dasharray:4 4;opacity:0.75')}/>`);
      }
    }
    parts.push(`<g${na(o.pairsNarr)}>${pairParts.join('')}</g>`);
  }

  // Positive cations (+) — chunky Quill discs, NEVER faces
  const cationCol = o.neutralAtoms ? 'var(--sim-series-2)' : 'var(--sim-series-8)';
  const cationInk = 'var(--sim-bg-surface)';
  const signSize = Math.max(14, Math.round(cationR * 1.15));
  const ionParts = [];
  for (const cat of cations) {
    if (cat.vibeAmp > 1.6) {
      ionParts.push(`<circle cx="${f1(cat.x)}" cy="${f1(cat.y)}" r="${f1(cationR + 4.5)}" ${stroke('var(--sim-flame)', 2, 'stroke-dasharray:4 4;opacity:0.75')}/>`);
    }
    ionParts.push(cushionDiscSvg(cat.x, cat.y, cationR, cationCol, { lift: 2, rimW: 2 }));
    if (showPlus) {
      const label = o.cationLabel ?? (o.neutralAtoms ? 'M' : '+');
      ionParts.push(
        `<text x="${f1(cat.x)}" y="${f1(cat.y + 0.5)}" text-anchor="middle" dominant-baseline="central" `
        + `style="font-family:var(--sim-font-display,var(--sim-font));font-weight:800;font-size:${signSize}px;fill:${cationInk}">${esc(label)}</text>`
      );
    }
  }
  parts.push(`<g${na(o.cationsNarr)}>${ionParts.join('')}</g>`);

  // Jagged crack fissure overlay when pinned directional bonds snap
  if (crack > 0.15) {
    const segs = 7;
    const segW = box.w / segs;
    let pathD = `M${f1(box.x - 4)} ${f1(shearY)}`;
    for (let si = 1; si <= segs; si++) {
      const jx = box.x + si * segW;
      const jy = shearY + (si % 2 === 0 ? -6 : 6) * crack;
      pathD += ` L${f1(jx)} ${f1(jy)}`;
    }
    parts.push(`<g${na(o.crackNarr)}><path d="${pathD}" ${stroke('var(--sim-danger)', 3.6)}/></g>`);
  }

  // Delocalised electron sea (static/stepped pass; omit if scene animates sea via updateLiveSea)
  if (showSea && !o.liveSea) {
    const sea = seaElectrons(layout, {
      count: o.seaCount,
      phase: o.phase ?? 0,
      drift: o.drift ?? 0,
      heat,
      trapped: o.trapped,
      seed: o.seed,
    });
    const dotR = o.dotR ?? Math.max(4.6, cationR * 0.34);
    const seaParts = sea.map((el) =>
      electronDotSvg(el.x, el.y, { kind: 'sea', r: dotR, halo: el.fast ? 'var(--sim-flame)' : false })
    ).join('');
    parts.push(`<g${na(o.seaNarr)}>${seaParts}</g>`);
  }

  return `<g${na(o.latticeNarr)}>${parts.join('')}</g>`;
}

/**
 * 60fps liveLayer updater for the drifting delocalised electron sea inside SvgScene.animate(st, t).
 */
export function updateLiveSea(live, key, layout, o = {}) {
  const sea = seaElectrons(layout, {
    count: o.count,
    phase: o.t ?? live.t ?? 0,
    drift: o.drift ?? 0,
    heat: o.heat ?? layout.heat ?? 0,
    trapped: o.trapped,
    seed: o.seed,
  });
  const dotR = o.dotR ?? Math.max(4.6, layout.cationR * 0.34);
  const grp = live.shape(key, 'g', { parent: o.parent });
  if (o.narr) live.attrs(grp, { 'data-narr': o.narr });
  for (let i = 0; i < sea.length; i++) {
    const el = sea[i];
    const dot = live.shape(`${key}|${i}`, 'circle', { parent: grp });
    live.attrs(dot, { cx: f1(el.x), cy: f1(el.y), r: f1(dotR) });
    const col = el.fast ? 'var(--sim-gold)' : 'var(--sim-electron)';
    live.css(dot, {
      fill: col,
      stroke: shade(col, 50),
      'stroke-width': '1.6',
    });
  }
  return sea;
}

/**
 * Chunky Quill hammer/mallet poised or striking a metal layer.
 * (x, y) = contact point of the hammer face.
 */
export function hammerSvg(x, y, o = {}) {
  const strike = clamp01(o.strike ?? 0);
  const scale = o.scale ?? 1;
  const angle = (o.angle ?? -28) + strike * 26;
  const wood = 'color-mix(in oklab, var(--sim-series-8) 55%, var(--sim-gold))';
  const steel = 'color-mix(in oklab, var(--sim-wire) 65%, var(--sim-bg-surface))';
  const parts = [];
  if (strike > 0.65) {
    // Crisp impact spark lines (not confetti)
    parts.push(
      `<path d="M${f1(x + 2)} ${f1(y - 16)} L${f1(x + 12)} ${f1(y - 24)} M${f1(x + 6)} ${f1(y)} L${f1(x + 18)} ${f1(y)} M${f1(x + 2)} ${f1(y + 16)} L${f1(x + 12)} ${f1(y + 24)}" `
      + `${stroke('var(--sim-gold)', 3)}/>`
    );
  }
  const pivotX = x - 52 * scale;
  const pivotY = y + 32 * scale;
  parts.push(
    `<g transform="translate(${f1(pivotX)} ${f1(pivotY)}) rotate(${f1(angle)}) scale(${scale.toFixed(2)})">`
    // Wooden handle cleanly joined into the back centre of the steel head
    + `<rect x="-8" y="-36" width="52" height="14" rx="7" transform="rotate(-14 36 -29)" ${fill(wood, `stroke:${shade(wood, 50)};stroke-width:2.2`)}/>`
    // Steel hammer head with top highlight & rim
    + `<rect x="30" y="-48" width="26" height="42" rx="7" ${fill(shade(steel, 72))}/>`
    + `<rect x="30" y="-51" width="26" height="40" rx="7" ${fill(steel, `stroke:${shade(steel, 48)};stroke-width:2.4`)}/>`
    + `<rect x="34" y="-46" width="6" height="30" rx="3" ${fill(glossOf(steel, 36), 'opacity:0.75')}/>`
    + `</g>`
  );
  return `<g${na(o.narr ?? 'hammer')}>${parts.join('')}</g>`;
}

/** Chunky opposing pull clamps + arrows drawing a metal strip into a wire. */
export function wirePullSvg(box, o = {}) {
  const pull = clamp01(o.pull ?? 0.5);
  const cy = box.y + box.h / 2;
  const shift = pull * 10;
  const lx = box.x - 10 - shift;
  const rx = box.x + box.w + 10 + shift;
  const col = 'var(--sim-accent)';
  const rim = shade(col, 54);
  const leftArrow = `<path d="M${f1(lx)} ${f1(cy - 8)} L${f1(lx - 18)} ${f1(cy - 8)} L${f1(lx - 18)} ${f1(cy - 16)} L${f1(lx - 34)} ${f1(cy)} L${f1(lx - 18)} ${f1(cy + 16)} L${f1(lx - 18)} ${f1(cy + 8)} L${f1(lx)} ${f1(cy + 8)} Z" ${fill(col, `stroke:${rim};stroke-width:2.2`)}/>`;
  const rightArrow = `<path d="M${f1(rx)} ${f1(cy - 8)} L${f1(rx + 18)} ${f1(cy - 8)} L${f1(rx + 18)} ${f1(cy - 16)} L${f1(rx + 34)} ${f1(cy)} L${f1(rx + 18)} ${f1(cy + 16)} L${f1(rx + 18)} ${f1(cy + 8)} L${f1(rx)} ${f1(cy + 8)} Z" ${fill(col, `stroke:${rim};stroke-width:2.2`)}/>`;
  return `<g${na(o.narr ?? 'pull')}>${leftArrow}${rightArrow}</g>`;
}

/**
 * Battery overlay (- on left pushing electrons right toward +) for L03 electrical conduction.
 */
export function batteryOverlaySvg(box, o = {}) {
  const connected = o.connected !== false;
  const cy = box.y + box.h / 2;
  const leftX = box.x - 22;
  const rightX = box.x + box.w + 22;
  const topY = box.y - 26;
  const wireCol = connected ? 'var(--sim-accent)' : 'var(--sim-stroke)';
  const parts = [];

  // Connecting leads + cell block at top centre
  const midX = box.x + box.w / 2;
  parts.push(
    `<path d="M${f1(box.x)} ${f1(cy)} L${f1(leftX)} ${f1(cy)} L${f1(leftX)} ${f1(topY)} L${f1(midX - 24)} ${f1(topY)}" `
    + `${stroke(wireCol, 3.2, connected ? '' : 'stroke-dasharray:6 5')}/>`
  );
  parts.push(
    `<path d="M${f1(midX + 24)} ${f1(topY)} L${f1(rightX)} ${f1(topY)} L${f1(rightX)} ${f1(cy)} L${f1(box.x + box.w)} ${f1(cy)}" `
    + `${stroke(wireCol, 3.2, connected ? '' : 'stroke-dasharray:6 5')}/>`
  );

  // Chunky battery body
  parts.push(`<rect x="${f1(midX - 24)}" y="${f1(topY - 13)}" width="48" height="26" rx="7" ${fill('var(--sim-bg-surface)', `stroke:${wireCol};stroke-width:2.4`)}/>`);
  parts.push(`<rect x="${f1(midX + 24)}" y="${f1(topY - 6)}" width="6" height="12" rx="2" ${fill('var(--sim-series-6)')}/>`);
  parts.push(`<text x="${f1(midX - 11)}" y="${f1(topY + 1)}" text-anchor="middle" dominant-baseline="central" style="font-family:var(--sim-font-display,var(--sim-font));font-weight:800;font-size:18px;fill:var(--sim-electron)">-</text>`);
  parts.push(`<text x="${f1(midX + 11)}" y="${f1(topY + 1)}" text-anchor="middle" dominant-baseline="central" style="font-family:var(--sim-font-display,var(--sim-font));font-weight:800;font-size:18px;fill:var(--sim-series-6)">+</text>`);

  // Bold (-) left and (+) right terminal badges beside the metal ends
  parts.push(cushionDiscSvg(leftX, cy, 14, 'var(--sim-electron)', { lift: 2, rimW: 2 }));
  parts.push(`<text x="${f1(leftX)}" y="${f1(cy + 0.5)}" text-anchor="middle" dominant-baseline="central" style="font-family:var(--sim-font-display,var(--sim-font));font-weight:800;font-size:18px;fill:var(--sim-bg-surface)">-</text>`);
  parts.push(cushionDiscSvg(rightX, cy, 14, 'var(--sim-series-6)', { lift: 2, rimW: 2 }));
  parts.push(`<text x="${f1(rightX)}" y="${f1(cy + 0.5)}" text-anchor="middle" dominant-baseline="central" style="font-family:var(--sim-font-display,var(--sim-font));font-weight:800;font-size:18px;fill:var(--sim-bg-surface)">+</text>`);

  // Directional drift chevrons (- to +) along the bottom edge when connected
  if (connected) {
    const arrowY = box.y + box.h + 18;
    const x0 = box.x + 28;
    const x1 = box.x + box.w - 28;
    parts.push(`<line x1="${f1(x0)}" y1="${f1(arrowY)}" x2="${f1(x1)}" y2="${f1(arrowY)}" ${stroke('var(--sim-electron)', 3)}/>`);
    parts.push(`<path d="M${f1(x1 - 9)} ${f1(arrowY - 6)} L${f1(x1 + 2)} ${f1(arrowY)} L${f1(x1 - 9)} ${f1(arrowY + 6)}" ${stroke('var(--sim-electron)', 3)}/>`);
    parts.push(`<text x="${f1(midX)}" y="${f1(arrowY + 18)}" text-anchor="middle" style="font-family:var(--sim-font);font-weight:800;font-size:14px;fill:var(--sim-label)">Electron drift (- to +)</text>`);
  }
  return `<g${na(o.narr ?? 'battery')}>${parts.join('')}</g>`;
}

/** Chunky Quill burner flame at hot end (x, y) = base of flame. */
export function flameHeatSvg(x, y, o = {}) {
  const intensity = clamp01(o.intensity ?? 1);
  if (intensity <= 0.02) return '';
  const phase = o.phase ?? 0;
  const sway = Math.sin(phase * 8) * 3;
  const sc = (0.65 + 0.35 * intensity) * (o.scale ?? 1);
  const outer = `M0 0 C-18 -8 -18 -30 ${f1(sway)} -48 C18 -30 18 -8 0 0 Z`;
  const inner = `M0 -3 C-9 -10 -9 -22 ${f1(sway * 0.6)} -32 C9 -22 9 -10 0 -3 Z`;
  return `<g${na(o.narr ?? 'flame')} transform="translate(${f1(x)} ${f1(y)}) scale(${sc.toFixed(2)})">`
    + `<rect x="-14" y="0" width="28" height="10" rx="4" ${fill('var(--sim-wire)', `stroke:${shade('var(--sim-wire)', 52)};stroke-width:2`)}/>`
    + `<path d="${outer}" ${fill('var(--sim-flame)', `stroke:${shade('var(--sim-flame)', 56)};stroke-width:2.2`)}/>`
    + `<path d="${inner}" ${fill('var(--sim-gold)')}/>`
    + `</g>`;
}

/**
 * Compact 3-way bond contrast panel: Covalent (shared pair) vs Ionic (full transfer) vs Metallic (shared sea).
 * Adapts cleanly between landscape (3 side-by-side cards) and portrait (3 stacked compact rows).
 */
export function bondContrastSvg(x, y, w, h, o = {}) {
  const portrait = !!o.portrait || w < 380;
  const highlight = o.highlight ?? null;
  const pref = o.narrPrefix ?? 'contrast';
  const gap = 10;
  const cards = [
    { id: 'covalent', title: 'Covalent', sub: 'Shared pair', tone: 'var(--sim-series-1)' },
    { id: 'ionic',    title: 'Ionic',    sub: 'Full transfer', tone: 'var(--sim-series-4)' },
    { id: 'metallic', title: 'Metallic', sub: 'Shared sea', tone: 'var(--sim-series-8)' },
  ];
  const cw = portrait ? w : (w - gap * 2) / 3;
  const ch = portrait ? (h - gap * 2) / 3 : h;
  const parts = [];

  for (let i = 0; i < cards.length; i++) {
    const card = cards[i];
    const cx = portrait ? x : x + i * (cw + gap);
    const cy = portrait ? y + i * (ch + gap) : y;
    const isLit = !highlight || highlight === card.id;
    const isFocus = highlight === card.id;
    const rimCol = isFocus ? 'var(--sim-accent)' : 'var(--sim-stroke)';
    const op = isLit ? 1 : 0.64;

    const picX = portrait ? cx + cw * 0.68 : cx + cw / 2;
    const picY = portrait ? cy + ch / 2 : cy + ch * 0.52;
    let art = '';

    if (card.id === 'covalent') {
      art = bondingPairSvg(picX - 28, picY, picX + 28, picY, { dotR: 4.4, spread: 10 })
        + cushionDiscSvg(picX - 30, picY, 14, 'var(--sim-series-1)', { lift: 1.5, rimW: 1.8 })
        + cushionDiscSvg(picX + 30, picY, 14, 'var(--sim-series-3)', { lift: 1.5, rimW: 1.8 });
    } else if (card.id === 'ionic') {
      art = `<path d="M${f1(picX - 16)} ${f1(picY - 12)} Q${f1(picX)} ${f1(picY - 26)} ${f1(picX + 14)} ${f1(picY - 12)}" ${stroke('var(--sim-annot)', 2.4)}/>`
        + `<path d="M${f1(picX + 9)} ${f1(picY - 16)} L${f1(picX + 16)} ${f1(picY - 11)} L${f1(picX + 9)} ${f1(picY - 7)}" ${stroke('var(--sim-annot)', 2.2)}/>`
        + cushionDiscSvg(picX - 28, picY + 4, 14, 'var(--sim-series-8)', { lift: 1.5, rimW: 1.8 })
        + `<text x="${f1(picX - 28)}" y="${f1(picY + 4.5)}" text-anchor="middle" dominant-baseline="central" style="font-family:var(--sim-font-display,var(--sim-font));font-weight:800;font-size:17px;fill:var(--sim-bg-surface)">+</text>`
        + cushionDiscSvg(picX + 28, picY + 4, 14, 'var(--sim-series-1)', { lift: 1.5, rimW: 1.8 })
        + `<text x="${f1(picX + 28)}" y="${f1(picY + 4.5)}" text-anchor="middle" dominant-baseline="central" style="font-family:var(--sim-font-display,var(--sim-font));font-weight:800;font-size:19px;fill:var(--sim-bg-surface)">-</text>`;
    } else {
      const mini = [];
      for (let mr = 0; mr < 2; mr++) {
        for (let mc = 0; mc < 3; mc++) {
          const ix = picX + (mc - 1) * 24;
          const iy = picY + (mr - 0.5) * 22;
          mini.push(cushionDiscSvg(ix, iy, 9, 'var(--sim-series-8)', { lift: 1.2, rimW: 1.6 }));
          mini.push(`<text x="${f1(ix)}" y="${f1(iy + 0.5)}" text-anchor="middle" dominant-baseline="central" style="font-family:var(--sim-font-display,var(--sim-font));font-weight:800;font-size:14px;fill:var(--sim-bg-surface)">+</text>`);
        }
      }
      const dots = [[-13, -17], [14, -16], [-11, -1], [13, 2], [-15, 17], [11, 16]];
      for (const [dx, dy] of dots) mini.push(electronDotSvg(picX + dx, picY + dy, { kind: 'sea', r: 3.6 }));
      art = `<rect x="${f1(picX - 42)}" y="${f1(picY - 24)}" width="84" height="48" rx="9" ${fill('color-mix(in oklab, var(--sim-electron) 14%, transparent)', 'stroke:var(--sim-stroke);stroke-width:1.4')}/>` + mini.join('');
    }

    const titleX = portrait ? cx + 14 : cx + cw / 2;
    const titleY = portrait ? cy + ch * 0.38 : cy + 22;
    const subY = portrait ? cy + ch * 0.72 : cy + ch - 12;
    const anchor = portrait ? 'start' : 'middle';

    parts.push(
      `<g${na(`${pref}-${card.id}`)}${op < 1 ? ` style="opacity:${op.toFixed(2)}"` : ''}>`
      + `<rect x="${f1(cx)}" y="${f1(cy + 3.5)}" width="${f1(cw)}" height="${f1(ch)}" rx="12" ${fill(shade(rimCol, 65), 'opacity:0.65')}/>`
      + `<rect x="${f1(cx)}" y="${f1(cy)}" width="${f1(cw)}" height="${f1(ch)}" rx="12" ${fill('var(--sim-bg-surface)', `stroke:${rimCol};stroke-width:${isFocus ? 2.8 : 2}`)}/>`
      + `<text x="${f1(titleX)}" y="${f1(titleY)}" text-anchor="${anchor}" style="font-family:var(--sim-font-display,var(--sim-font));font-weight:800;font-size:16px;fill:var(--sim-label)">${esc(card.title)}</text>`
      + art
      + `<text x="${f1(titleX)}" y="${f1(subY)}" text-anchor="${anchor}" style="font-family:var(--sim-font);font-weight:700;font-size:14px;fill:var(--sim-label-muted)">${esc(card.sub)}</text>`
      + `</g>`
    );
  }
  return `<g${na(o.narr ?? pref)}>${parts.join('')}</g>`;
}
