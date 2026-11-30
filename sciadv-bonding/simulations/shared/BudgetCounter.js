/**
 * BudgetCounter.js - Reusable Quill-look valence electron budget pool widget
 * (11 for NO, 24 for BF3, 48 for SF6) draining smoothly as electrons fly out.
 *
 * Theme tokens only (zero hex, zero rgb/rgba).
 */
import { esc } from 'simulations/base/SimUi.js';
import { fill, stroke, shade, glossOf } from 'simulations/base/kit/SimSvg.js';
import { na } from 'simulations/base/kit/SimNarration.js';

const f1 = (v) => Number(v).toFixed(1);

export const BUDGET_CSS = `
.bc-card {
  display: flex;
  flex-direction: column;
  gap: var(--sim-space-2);
  padding: var(--sim-space-2) var(--sim-space-3);
  border: calc(2.5px * var(--look-rim, 1)) solid var(--sim-stroke);
  border-radius: var(--sim-radius-md, 12px);
  background: var(--sim-bg-surface);
  box-shadow: 0 calc(4px * var(--look-lip, 1)) 0 var(--sim-stroke);
}
.bc-card--empty {
  border-color: var(--sim-good);
  box-shadow: 0 calc(4px * var(--look-lip, 1)) 0 color-mix(in oklab, var(--sim-good) 60%, black);
}
.bc-card__top {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--sim-space-2);
}
.bc-card__title {
  font: 800 var(--sim-text-sm, 14px)/1.2 var(--sim-font);
  color: var(--sim-label-muted);
}
.bc-card__num {
  font: 800 var(--sim-text-2xl, 26px)/1 var(--sim-font-display, var(--sim-font));
  font-variant-numeric: tabular-nums;
  color: var(--sim-label);
}
.bc-card__total {
  font: 700 var(--sim-text-sm, 14px)/1 var(--sim-font);
  color: var(--sim-label-muted);
}
.bc-pips {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
  align-items: center;
}
.bc-pip {
  width: 11px;
  height: 11px;
  border-radius: 50%;
  background: var(--sim-electron);
  border: 1.8px solid color-mix(in oklab, var(--sim-electron) 52%, black);
  box-shadow: inset 2px 2px 0 color-mix(in oklab, var(--sim-electron) 38%, white);
}
.bc-pip--spent {
  background: transparent;
  border: 1.8px dashed var(--sim-stroke);
  box-shadow: none;
  opacity: 0.55;
}
.bc-pip--odd {
  background: var(--sim-annot);
  border-color: color-mix(in oklab, var(--sim-annot) 52%, black);
}
`;

/** Smooth integer tick helper while electrons fly out of the budget pool. */
export function budgetDrainValue(from, to, progress) {
  const p = progress <= 0 ? 0 : progress >= 1 ? 1 : progress;
  return Math.round(from + (to - from) * p);
}

/**
 * Render an SVG rimmed Quill valence-electron budget counter at top-left (x, y).
 * Supports total = 11 (NO), 24 (BF3), 48 (SF6) cleanly.
 * Returns { svg, box: { x, y, w, h }, launchPoint: { x, y } }.
 */
export function budgetCounterSvg(x, y, o = {}) {
  const total = Math.max(1, Math.round(o.total ?? 11));
  const remaining = Math.max(0, Math.min(total, Math.round(o.remaining ?? total)));
  const title = o.title ?? 'Electron pool';
  const formula = o.formula ?? '';
  const w = o.width ?? 192;
  const isEmpty = remaining === 0;
  const pairMode = total > 24;
  const pipCount = pairMode ? Math.ceil(total / 2) : total;
  const cols = o.cols ?? (pipCount <= 12 ? pipCount : 12);
  const rows = Math.ceil(pipCount / cols);
  const pipR = pairMode ? 4.4 : (pipCount > 12 ? 4.8 : 5.4);
  const gapX = Math.min(14, (w - 28) / Math.max(1, cols));
  const gapY = pipR * 2 + 5;
  const trayTop = formula ? 56 : 44;
  const h = o.height ?? Math.max(74, trayTop + rows * gapY + 10);

  const borderCol = isEmpty ? 'var(--sim-good)' : (o.accent ? 'var(--sim-accent)' : 'var(--sim-stroke)');
  const lipCol = shade(borderCol, 65);
  const numCol = isEmpty ? 'var(--sim-good)' : 'var(--sim-label)';
  const parts = [];

  // Rimmed panel with Quill bottom lip
  parts.push(`<rect x="${f1(x)}" y="${f1(y + 4.5)}" width="${f1(w)}" height="${f1(h)}" rx="14" ${fill(lipCol, 'opacity:0.7')}/>`);
  parts.push(`<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" rx="14" ${fill('var(--sim-bg-surface)', `stroke:${borderCol};stroke-width:2.4`)}/>`);

  // Header title + big Fredoka live counter
  parts.push(
    `<text x="${f1(x + 12)}" y="${f1(y + 22)}" `
    + `style="font-family:var(--sim-font);font-weight:800;font-size:14px;fill:var(--sim-label-muted)">${esc(title)}</text>`
  );
  parts.push(
    `<text x="${f1(x + w - 12)}" y="${f1(y + 28)}" text-anchor="end" `
    + `style="font-family:var(--sim-font-display,var(--sim-font));font-weight:800;font-size:24px;font-variant-numeric:tabular-nums;fill:${numCol}">`
    + `${remaining}<tspan style="font-family:var(--sim-font);font-size:14px;font-weight:700;fill:var(--sim-label-muted)"> / ${total}</tspan></text>`
  );

  if (formula) {
    parts.push(
      `<text x="${f1(x + 12)}" y="${f1(y + 42)}" `
      + `style="font-family:var(--sim-font);font-weight:700;font-size:14px;fill:var(--sim-label-muted)">${esc(formula)}</text>`
    );
  }

  // Pip tray (individual electrons for <=24, electron pairs for 48)
  const startX = x + 14 + pipR;
  let lastLiveX = x + w / 2;
  let lastLiveY = y + trayTop;

  for (let i = 0; i < pipCount; i++) {
    const rowIdx = Math.floor(i / cols);
    const colIdx = i % cols;
    const px = startX + colIdx * gapX;
    const py = y + trayTop + rowIdx * gapY;
    const unitsForPip = pairMode ? (i * 2 + 2 <= remaining ? 2 : (i * 2 + 1 <= remaining ? 1 : 0)) : (i < remaining ? 1 : 0);
    const isLastOdd = !pairMode && total % 2 === 1 && i === total - 1 && unitsForPip > 0;

    if (unitsForPip > 0) {
      lastLiveX = px;
      lastLiveY = py;
      const dotCol = isLastOdd ? 'var(--sim-annot)' : 'var(--sim-electron)';
      if (pairMode) {
        // Pair capsule pip representing 2 valence electrons
        parts.push(`<rect x="${f1(px - pipR - 1)}" y="${f1(py - pipR * 0.72)}" width="${f1(pipR * 2 + 2)}" height="${f1(pipR * 1.44)}" rx="${f1(pipR * 0.72)}" ${fill(dotCol, `stroke:${shade(dotCol, 54)};stroke-width:1.4`)}/>`);
      } else {
        parts.push(`<circle cx="${f1(px)}" cy="${f1(py)}" r="${f1(pipR)}" ${fill(dotCol, `stroke:${shade(dotCol, 52)};stroke-width:1.5`)}/>`);
        parts.push(`<circle cx="${f1(px - pipR * 0.3)}" cy="${f1(py - pipR * 0.3)}" r="${f1(pipR * 0.28)}" ${fill(glossOf(dotCol, 36), 'opacity:0.8')}/>`);
      }
    } else {
      parts.push(`<circle cx="${f1(px)}" cy="${f1(py)}" r="${f1(pipR - 0.5)}" ${stroke('var(--sim-stroke)', 1.5, 'stroke-dasharray:2.5 2.5;opacity:0.55')}/>`);
    }
  }

  return {
    svg: `<g${na(o.narr ?? 'budget')}>${parts.join('')}</g>`,
    box: { x, y, w, h },
    launchPoint: { x: lastLiveX, y: lastLiveY },
  };
}

/** DOM twin for GameFrame / DomSimulation mini-game headers. */
export function budgetCounterHtml(o = {}) {
  const total = Math.max(1, Math.round(o.total ?? 11));
  const remaining = Math.max(0, Math.min(total, Math.round(o.remaining ?? total)));
  const title = o.title ?? 'Electron pool';
  const pairMode = total > 24;
  const pipCount = pairMode ? Math.ceil(total / 2) : total;
  const pips = [];
  for (let i = 0; i < pipCount; i++) {
    const alive = pairMode ? (i * 2 < remaining) : (i < remaining);
    const odd = !pairMode && total % 2 === 1 && i === total - 1 && alive;
    const cls = alive ? (odd ? 'bc-pip bc-pip--odd' : 'bc-pip') : 'bc-pip bc-pip--spent';
    pips.push(`<span class="${cls}" aria-hidden="true"></span>`);
  }
  return `<div class="bc-card${remaining === 0 ? ' bc-card--empty' : ''}"${na(o.narr ?? 'budget')}>`
    + `<div class="bc-card__top"><span class="bc-card__title">${esc(title)}</span>`
    + `<span class="bc-card__num">${remaining} <span class="bc-card__total">/ ${total}</span></span></div>`
    + `<div class="bc-pips">${pips.join('')}</div>`
    + `</div>`;
}
