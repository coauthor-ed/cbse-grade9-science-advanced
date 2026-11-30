// FiveReasonsBoardScene.js - L02 blk-l02-s05 (3 beats):
// Compact SVG+DOM mini-factory (bioreactor tank + insulin yield/time/cost/space
// meters + zoomed dividing-cells window) wired to 5 tactile switches (3 growth +
// 2 DNA). Flipping any switch OFF animates the factory breaking in its specific
// way, including uncopied-DNA dilution (1 glowing daughter diluted among blank
// daughters). Zero empty consequence box; 1:1 data-narr cues (tank, switches,
// growth, dna_switches).
import { DomSimulation } from 'simulations/base/DomSimulation.js';
import { withBeats } from 'simulations/base/DomBeats.js';
import { esc } from 'simulations/base/SimUi.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }], // B0: Tank + all 5 switches ON (1 kg/wk target)
  [{ idx: 1, dwellMs: null }], // B1: Focus on 3 growth switches
  [{ idx: 2, dwellMs: null }], // B2: Focus on 2 DNA switches (dilution + editability)
];

const GROWTH_SWITCHES = [
  {
    id: 'doubling',
    label: 'Doubles every 20 min',
    chipFail: 'Too slow (weeks)',
    shortFail: 'Too slow: weeks instead of days.',
  },
  {
    id: 'nutrients',
    label: 'Sugar + nitrogen feed',
    chipFail: 'Cost spike',
    shortFail: 'Too costly: special broth breaks the budget.',
  },
  {
    id: 'space',
    label: 'Needs tiny space',
    chipFail: 'Warehouse floor',
    shortFail: 'Oversized: demands a huge warehouse floor.',
  },
];

const DNA_SWITCHES = [
  {
    id: 'manipulate',
    label: 'Editable DNA',
    chipFail: 'Zero insulin',
    shortFail: 'Zero insulin: cells grow fast with no insulin instruction.',
  },
  {
    id: 'replicate',
    label: 'Self-copying DNA',
    chipFail: 'Diluted (1 working)',
    shortFail: 'Diluted out: 1 daughter keeps the gene while blank daughters multiply.',
  },
];

const ALL_SWITCHES = [...GROWTH_SWITCHES, ...DNA_SWITCHES];

const CSS = `
.fr-wrap {
  display: flex;
  flex-direction: column;
  gap: 6px;
  color: var(--sim-label);
  font-family: var(--sim-font);
}
.fr-top {
  display: grid;
  grid-template-columns: minmax(0, 1.06fr) minmax(0, 0.94fr);
  gap: 8px;
  align-items: stretch;
}
.fr-card {
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding: 6px;
  border-radius: var(--sim-radius-md);
  background: var(--sim-bg-surface);
  border: 2px solid color-mix(in oklab, var(--sim-stroke) 70%, transparent);
  min-width: 0;
}
.fr-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 4px;
  flex-wrap: wrap;
}
.fr-title {
  margin: 0;
  font-family: var(--sim-font-display, var(--sim-font));
  font-size: var(--sim-text-sm);
  font-weight: 800;
  color: var(--sim-label);
  line-height: 1.15;
}
.fr-badge {
  display: inline-flex;
  align-items: center;
  padding: 2px 8px;
  border-radius: var(--sim-radius-pill);
  font-size: var(--sim-text-sm);
  font-weight: 800;
  letter-spacing: 0.03em;
  background: var(--sim-good);
  color: var(--sim-bg-surface);
}
.fr-badge--fail {
  background: var(--sim-error);
  color: var(--sim-bg-surface);
}
.fr-svg-box {
  width: 100%;
  border-radius: var(--sim-radius-sm);
  background: color-mix(in oklab, var(--sim-bg-cell) 55%, var(--sim-bg-surface));
  border: 2px solid color-mix(in oklab, var(--sim-stroke) 45%, transparent);
  overflow: hidden;
}
.fr-svg {
  display: block;
  width: 100%;
  height: auto;
}
.fr-metrics {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 5px;
}
.fr-metric {
  display: flex;
  flex-direction: column;
  gap: 3px;
  padding: 4px 6px;
  border-radius: var(--sim-radius-sm);
  background: color-mix(in oklab, var(--sim-bg-cell) 50%, var(--sim-bg-surface));
  border: 2px solid color-mix(in oklab, var(--sim-stroke) 35%, transparent);
  min-width: 0;
}
.fr-metric--bad {
  border-color: var(--sim-error);
  background: color-mix(in oklab, var(--sim-error) 14%, var(--sim-bg-surface));
}
.fr-metric__row {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 4px;
  font-size: var(--sim-text-sm);
  line-height: 1.15;
}
.fr-metric__k {
  color: var(--sim-label-muted);
  font-weight: 700;
}
.fr-metric__v {
  color: var(--sim-label);
  font-weight: 800;
  white-space: nowrap;
}
.fr-bar {
  height: 6px;
  border-radius: 99px;
  background: color-mix(in oklab, var(--sim-stroke) 25%, var(--sim-bg-surface));
  overflow: hidden;
}
.fr-bar__fill {
  height: 100%;
  border-radius: 99px;
  background: var(--sim-good);
  transition: width 0.35s ease;
}
.fr-metric--bad .fr-bar__fill {
  background: var(--sim-error);
}
.fr-groups {
  display: flex;
  flex-direction: column;
  gap: 5px;
}
.fr-group {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 5px;
  border-radius: var(--sim-radius-sm);
  border: 2px solid color-mix(in oklab, var(--sim-stroke) 40%, transparent);
  background: color-mix(in oklab, var(--sim-bg-cell) 35%, var(--sim-bg-surface));
}
.fr-group--hi {
  border-color: var(--sim-accent);
  background: color-mix(in oklab, var(--sim-accent) 10%, var(--sim-bg-surface));
}
.fr-group--dim {
  opacity: 0.84;
}
.fr-group__head {
  margin: 0;
  font-size: var(--sim-text-sm);
  font-weight: 800;
  color: var(--sim-label);
  letter-spacing: 0.02em;
}
.fr-sw-grid {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.fr-sw {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 5px;
  width: 100%;
  min-height: 44px;
  padding: 2px 6px;
  border-radius: var(--sim-radius-sm);
  border: 2px solid var(--sim-stroke);
  background: var(--sim-bg-surface);
  color: var(--sim-label);
  font: inherit;
  text-align: left;
  cursor: pointer;
}
.fr-sw[aria-pressed="true"] {
  border-color: var(--sim-good);
  background: color-mix(in oklab, var(--sim-good) 12%, var(--sim-bg-surface));
}
.fr-sw[aria-pressed="false"] {
  border-color: var(--sim-error);
  background: color-mix(in oklab, var(--sim-error) 12%, var(--sim-bg-surface));
}
.fr-sw:focus-visible {
  outline: 3px solid var(--sim-accent);
  outline-offset: 2px;
}
.fr-sw__name {
  font-size: var(--sim-text-sm);
  font-weight: 700;
  color: var(--sim-label);
  line-height: 1.15;
}
.fr-sw__pill {
  flex: 0 0 auto;
  min-width: 40px;
  text-align: center;
  padding: 2px 7px;
  border-radius: var(--sim-radius-pill);
  font-size: var(--sim-text-sm);
  font-weight: 800;
  background: var(--sim-good);
  color: var(--sim-bg-surface);
}
.fr-sw[aria-pressed="false"] .fr-sw__pill {
  background: var(--sim-error);
  color: var(--sim-bg-surface);
}
.fr-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 7px 9px;
  border-radius: var(--sim-radius-md);
  border: 2px solid var(--sim-good);
  background: color-mix(in oklab, var(--sim-good) 14%, var(--sim-bg-surface));
  color: var(--sim-label);
}
.fr-banner--fail {
  border-color: var(--sim-error);
  background: color-mix(in oklab, var(--sim-error) 14%, var(--sim-bg-surface));
}
.fr-banner__body {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
  font-size: var(--sim-text-sm);
  line-height: 1.25;
}
.fr-banner__lead {
  font-weight: 800;
  color: var(--sim-label);
}
.fr-banner__list {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}
.fr-chip {
  padding: 2px 7px;
  border-radius: var(--sim-radius-sm);
  background: var(--sim-bg-surface);
  border: 1.5px solid var(--sim-error);
  color: var(--sim-label);
  font-size: var(--sim-text-sm);
  font-weight: 700;
}
.fr-reset {
  flex: 0 0 auto;
  min-height: 44px;
  padding: 4px 12px;
  border-radius: var(--sim-radius-pill);
  border: 2px solid var(--sim-accent);
  background: var(--sim-accent);
  color: var(--sim-bg-surface);
  font: inherit;
  font-size: var(--sim-text-sm);
  font-weight: 800;
  cursor: pointer;
}
.fr-reset:disabled {
  background: var(--sim-bg-surface);
  color: var(--sim-label-muted);
  border-color: color-mix(in oklab, var(--sim-stroke) 60%, transparent);
  cursor: default;
}
.sim-dom-root--portrait .fr-wrap { gap: 4px; }
.sim-dom-root--portrait .fr-top { grid-template-columns: minmax(0, 1fr); gap: 4px; }
.sim-dom-root--portrait .fr-card { padding: 5px 6px; gap: 4px; }
.sim-dom-root--portrait .fr-svg-box { max-height: 146px; display: flex; justify-content: center; }
.sim-dom-root--portrait .fr-svg { height: 142px; width: auto; max-width: 100%; }
.sim-dom-root--portrait .fr-metrics { gap: 4px; }
.sim-dom-root--portrait .fr-metric { padding: 3px 5px; }
.sim-dom-root--portrait .fr-groups { gap: 4px; }
.sim-dom-root--portrait .fr-group { padding: 4px 5px; gap: 3px; }
.sim-dom-root--portrait .fr-sw-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 4px; }
.sim-dom-root--portrait #fr-grp-growth .fr-sw:last-child { grid-column: span 2; }
.sim-dom-root--portrait .fr-sw { min-height: 44px; padding: 2px 5px; gap: 4px; }
.sim-dom-root--portrait .fr-sw__pill { min-width: 34px; padding: 2px 5px; }
.sim-dom-root--portrait .fr-banner { padding: 5px 7px; gap: 6px; }
`;

function rodSvg(cx, cy, rot, hasGene, scale = 1) {
  const fill = hasGene ? 'var(--sim-good)' : 'var(--sim-bg-cell)';
  const ring = hasGene
    ? `<circle cx="-3" cy="0" r="4.5" fill="none" stroke="var(--sim-warning)" stroke-width="2.6" />`
      + `<circle cx="7" cy="-3" r="2.2" fill="var(--sim-warning)" />`
    : `<path d="M-8 0h16" stroke="var(--sim-label-muted)" stroke-width="1.6" stroke-dasharray="3 2" opacity="0.65" />`;
  return `<g transform="translate(${cx} ${cy}) rotate(${rot}) scale(${scale})">`
    + `<rect x="-15" y="-8" width="30" height="16" rx="8" fill="${fill}" stroke="var(--sim-stroke)" stroke-width="2" />`
    + `<rect x="-11" y="-5" width="22" height="3.5" rx="1.8" fill="var(--sim-bg-surface)" opacity="0.35" />`
    + ring
    + `</g>`;
}

function buildFactorySvg(offSet, spinDeg, bubbleShift, splitShift) {
  const slow = offSet.has('doubling');
  const costly = offSet.has('nutrients');
  const huge = offSet.has('space');
  const noEdit = offSet.has('manipulate');
  const noCopy = offSet.has('replicate');

  const noInsulin = noEdit || noCopy;
  const brothFill = noEdit
    ? 'color-mix(in oklab, var(--sim-series-2) 45%, var(--sim-bg-surface))'
    : (noCopy ? 'color-mix(in oklab, var(--sim-warning) 35%, var(--sim-bg-surface))'
      : (slow ? 'color-mix(in oklab, var(--sim-series-1) 28%, var(--sim-bg-surface))' : 'color-mix(in oklab, var(--sim-good) 52%, var(--sim-bg-surface))'));
  const brothY = slow ? 132 : 84;
  const brothH = 186 - brothY;

  // Warehouse floor outline when space switch is OFF
  const spaceSvg = huge
    ? `<rect x="6" y="8" width="146" height="190" rx="10" fill="color-mix(in oklab, var(--sim-error) 10%, transparent)" stroke="var(--sim-error)" stroke-width="2.2" stroke-dasharray="7 5" />`
      + `<text x="79" y="31" text-anchor="middle" font-size="21" font-weight="800" fill="var(--sim-label)">Warehouse</text>`
    : `<line x1="16" y1="192" x2="144" y2="192" stroke="var(--sim-stroke)" stroke-width="3" stroke-linecap="round" />`;

  const tankScale = huge ? 0.62 : 0.96;
  const tankTx = huge ? 30 : -4;
  const tankTy = huge ? 54 : -2;

  // Impeller blade width oscillates with spinDeg to show rotation cleanly in SVG
  const bladeW = 14 + Math.abs(Math.cos((spinDeg * Math.PI) / 180)) * 22;
  const b1Y = 172 - ((bubbleShift * 82) % 82);
  const b2Y = 172 - (((bubbleShift + 0.37) * 82) % 82);
  const b3Y = 172 - (((bubbleShift + 0.71) * 82) % 82);

  // Feed pipe warning when nutrients OFF
  const pipeColor = costly ? 'var(--sim-error)' : 'var(--sim-series-1)';
  const feedTag = costly
    ? `<rect x="8" y="34" width="118" height="30" rx="15" fill="var(--sim-error)" />`
      + `<text x="67" y="55" text-anchor="middle" font-size="20" font-weight="800" fill="var(--sim-bg-surface)">Cost spike!</text>`
    : '';

  // Insulin output droplets inside broth when working
  const drops = !noInsulin && !slow
    ? `<circle cx="62" cy="112" r="4" fill="var(--sim-warning)" />`
      + `<circle cx="110" cy="126" r="4.5" fill="var(--sim-warning)" />`
      + `<circle cx="72" cy="152" r="3.8" fill="var(--sim-warning)" />`
      + `<circle cx="106" cy="162" r="4" fill="var(--sim-warning)" />`
    : '';

  // Zoomed dividing-cells window on right (x: 158..314, y: 8..198)
  const sep = splitShift * 6;
  let cellsHtml = '';
  let cellCaption = 'All have gene';
  if (noEdit) {
    cellCaption = '0 insulin gene';
    cellsHtml = rodSvg(208 - sep * 0.4, 82, -12, false, 0.92)
      + rodSvg(264 + sep * 0.4, 84, 10, false, 0.92)
      + rodSvg(212 - sep * 0.4, 132, 8, false, 0.92)
      + rodSvg(262 + sep * 0.4, 136, -10, false, 0.92);
  } else if (noCopy) {
    cellCaption = '1 on, 5 blank';
    // 1 daughter keeps the glowing gene while 5 blank daughters crowd around (dilution!)
    cellsHtml = rodSvg(204, 74, -10, true, 0.88)
      + rodSvg(264 + sep * 0.5, 74, 14, false, 0.84)
      + rodSvg(200 - sep * 0.4, 112, 12, false, 0.84)
      + rodSvg(238, 110, -6, false, 0.84)
      + rodSvg(276 + sep * 0.4, 118, 18, false, 0.84)
      + rodSvg(236, 146 + sep * 0.3, -14, false, 0.84);
  } else if (slow) {
    cellCaption = '1 slow cell';
    cellsHtml = rodSvg(236, 110, -8, true, 1.15);
  } else {
    cellCaption = 'All have gene';
    cellsHtml = rodSvg(208 - sep * 0.5, 82, -12, true, 0.94)
      + rodSvg(264 + sep * 0.5, 84, 12, true, 0.94)
      + rodSvg(212 - sep * 0.5, 134, 10, true, 0.94)
      + rodSvg(262 + sep * 0.5, 136, -10, true, 0.94);
  }

  return `<svg class="fr-svg" viewBox="0 0 320 204" role="img" aria-label="Mini-factory bioreactor tank and zoomed dividing cells">`
    + `<defs>`
    + `<linearGradient id="fr-steel" x1="0" y1="0" x2="1" y2="0">`
    + `<stop offset="0%" stop-color="color-mix(in oklab, var(--sim-stroke) 22%, var(--sim-bg-surface))" />`
    + `<stop offset="28%" stop-color="var(--sim-bg-surface)" />`
    + `<stop offset="72%" stop-color="color-mix(in oklab, var(--sim-bg-cell) 65%, var(--sim-bg-surface))" />`
    + `<stop offset="100%" stop-color="color-mix(in oklab, var(--sim-stroke) 28%, var(--sim-bg-surface))" />`
    + `</linearGradient>`
    + `<linearGradient id="fr-cap" x1="0" y1="0" x2="1" y2="0">`
    + `<stop offset="0%" stop-color="color-mix(in oklab, var(--sim-stroke) 85%, var(--sim-bg-surface))" />`
    + `<stop offset="40%" stop-color="color-mix(in oklab, var(--sim-stroke) 55%, var(--sim-bg-surface))" />`
    + `<stop offset="100%" stop-color="var(--sim-stroke)" />`
    + `</linearGradient>`
    + `</defs>`
    + spaceSvg
    + `<g transform="translate(${tankTx} ${tankTy}) scale(${tankScale})">`
    + `<ellipse cx="87" cy="197" rx="46" ry="6" fill="color-mix(in oklab, var(--sim-stroke) 24%, transparent)" />`
    + `<rect x="56" y="188" width="12" height="10" rx="3" fill="url(#fr-cap)" />`
    + `<rect x="106" y="188" width="12" height="10" rx="3" fill="url(#fr-cap)" />`
    + `<path d="M22 60h22" stroke="${pipeColor}" stroke-width="7" stroke-linecap="round" />`
    + `<path d="M24 58.5h18" stroke="var(--sim-bg-surface)" stroke-width="2" stroke-linecap="round" opacity="0.55" />`
    + `<rect x="38" y="52" width="8" height="16" rx="3" fill="url(#fr-cap)" />`
    + `<rect x="74" y="18" width="26" height="18" rx="5" fill="url(#fr-cap)" stroke="var(--sim-label)" stroke-width="2" />`
    + `<rect x="78" y="21" width="18" height="4" rx="2" fill="var(--sim-bg-surface)" opacity="0.35" />`
    + `<rect x="44" y="42" width="86" height="150" rx="22" fill="url(#fr-steel)" stroke="var(--sim-label)" stroke-width="3.2" />`
    + `<rect x="49" y="${brothY}" width="76" height="${brothH}" rx="15" fill="${brothFill}" />`
    + `<ellipse cx="87" cy="${brothY + 4}" rx="37" ry="5" fill="color-mix(in oklab, var(--sim-bg-surface) 38%, ${brothFill})" />`
    + `<rect x="49" y="${Math.min(176, brothY + brothH - 22)}" width="76" height="22" rx="12" fill="color-mix(in oklab, var(--sim-stroke) 22%, transparent)" />`
    + `<line x1="87" y1="36" x2="87" y2="174" stroke="var(--sim-label)" stroke-width="3.2" />`
    + `<rect x="${87 - bladeW / 2}" y="111" width="${bladeW}" height="8" rx="4" fill="url(#fr-cap)" stroke="var(--sim-label)" stroke-width="1.4" />`
    + `<rect x="${87 - bladeW / 2}" y="147" width="${bladeW}" height="8" rx="4" fill="url(#fr-cap)" stroke="var(--sim-label)" stroke-width="1.4" />`
    + `<circle cx="64" cy="${b1Y}" r="3.8" fill="var(--sim-bg-surface)" stroke="var(--sim-series-1)" stroke-width="1.6" />`
    + `<circle cx="102" cy="${b2Y}" r="4.2" fill="var(--sim-bg-surface)" stroke="var(--sim-series-1)" stroke-width="1.6" />`
    + `<circle cx="80" cy="${b3Y}" r="3.2" fill="var(--sim-bg-surface)" stroke="var(--sim-series-1)" stroke-width="1.6" />`
    + drops
    + `<rect x="52" y="52" width="9" height="126" rx="4.5" fill="var(--sim-bg-surface)" opacity="0.48" />`
    + `<rect x="44" y="42" width="86" height="150" rx="22" fill="none" stroke="var(--sim-label)" stroke-width="3.2" />`
    + `<rect x="64" y="37" width="46" height="8" rx="4" fill="url(#fr-cap)" stroke="var(--sim-label)" stroke-width="1.8" />`
    + `</g>`
    + feedTag
    // Zoomed dividing-cells panel
    + `<rect x="158" y="8" width="156" height="190" rx="12" fill="var(--sim-bg-surface)" stroke="${(noEdit || noCopy) ? 'var(--sim-error)' : 'var(--sim-stroke)'}" stroke-width="2.4" />`
    + `<rect x="166" y="14" width="140" height="30" rx="14" fill="color-mix(in oklab, var(--sim-accent) 16%, var(--sim-bg-surface))" stroke="var(--sim-accent)" stroke-width="1.6" />`
    + `<text x="236" y="36" text-anchor="middle" font-size="21" font-weight="800" fill="var(--sim-label)">Cells</text>`
    + cellsHtml
    + `<rect x="164" y="162" width="144" height="30" rx="8" fill="color-mix(in oklab, ${(noEdit || noCopy || slow) ? 'var(--sim-error)' : 'var(--sim-good)'} 16%, var(--sim-bg-surface))" />`
    + `<text x="236" y="184" text-anchor="middle" font-size="21" font-weight="800" fill="var(--sim-label)">${esc(cellCaption)}</text>`
    + `</svg>`;
}

export class FiveReasonsBoardScene extends withBeats(DomSimulation) {
  static WIDTH = 520;
  static HEIGHT = 456;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 620;
  static FIT = true;
  static CONTINUOUS = false;
  static SETTING = 'none';
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static CONTROLS = [];
  static ARIA_LABEL = 'A live 1 kg per week insulin mini-factory beside five toggle switches (three growth switches and two DNA switches). Turn any switch off to watch the tank, meters, and dividing cells fail.';

  constructor(container, config) {
    super(container, config);
    this._off = new Set();
    this._stepIdx = 0;
    this._spinDeg = 0;
    this._bubblePhase = 0;
    this._splitProg = 1;
    this._frameHandle = null;
    this._animElapsed = 0;
    this._animDuration = 0;
    this._pulsePrevTs = null;
    this._els = null;
  }

  async setup() {
    await super.setup();
    this.render({
      css: CSS,
      html: `<div class="fr-wrap">
        <div class="fr-top">
          <section class="fr-card" data-narr="tank">
            <div class="fr-head">
              <h2 class="fr-title">Target: 1 kg / wk</h2>
              <span class="fr-badge" id="fr-badge">RUNNING</span>
            </div>
            <div class="fr-svg-box" id="fr-svg-box"></div>
            <div class="fr-metrics" id="fr-metrics"></div>
          </section>
          <section class="fr-card fr-groups" data-narr="switches">
            <div class="fr-group" id="fr-grp-growth" data-narr="growth">
              <p class="fr-group__head">Growth switches (3)</p>
              <div class="fr-sw-grid">
                ${GROWTH_SWITCHES.map((sw) => `<button type="button" class="fr-sw" data-id="${sw.id}" aria-pressed="true"><span class="fr-sw__name">${esc(sw.label)}</span><span class="fr-sw__pill">ON</span></button>`).join('')}
              </div>
            </div>
            <div class="fr-group" id="fr-grp-dna" data-narr="dna_switches">
              <p class="fr-group__head">DNA switches (2)</p>
              <div class="fr-sw-grid">
                ${DNA_SWITCHES.map((sw) => `<button type="button" class="fr-sw" data-id="${sw.id}" aria-pressed="true"><span class="fr-sw__name">${esc(sw.label)}</span><span class="fr-sw__pill">ON</span></button>`).join('')}
              </div>
            </div>
          </section>
        </div>
        <div class="fr-banner" id="fr-banner" aria-live="polite">
          <div class="fr-banner__body" id="fr-banner-body"></div>
          <button type="button" class="fr-reset" id="fr-reset" disabled>All ON</button>
        </div>
      </div>`,
    });

    this._els = {
      badge: this.root.querySelector('#fr-badge'),
      svgBox: this.root.querySelector('#fr-svg-box'),
      metrics: this.root.querySelector('#fr-metrics'),
      grpGrowth: this.root.querySelector('#fr-grp-growth'),
      grpDna: this.root.querySelector('#fr-grp-dna'),
      banner: this.root.querySelector('#fr-banner'),
      bannerBody: this.root.querySelector('#fr-banner-body'),
      reset: this.root.querySelector('#fr-reset'),
    };

    this.root.querySelector('.fr-wrap')?.addEventListener('click', (ev) => {
      const btn = ev.target.closest?.('.fr-sw');
      if (btn) return this._flip(btn.dataset.id);
      if (ev.target.closest?.('#fr-reset')) return this._allOn();
      return undefined;
    });

    this._paint();
    this.onStep(this.stepIndex);
  }

  _startPulse(durationSec = 1.4) {
    this._stopPulse();
    const reduced = typeof window !== 'undefined'
      && window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    if (reduced || typeof requestAnimationFrame !== 'function') {
      this._splitProg = 1;
      this._paintSvg();
      return;
    }
    this._animElapsed = 0;
    this._animDuration = durationSec;
    this._pulsePrevTs = null;
    this._splitProg = 0;
    const tick = (ts) => {
      if (this._pulsePrevTs === null) this._pulsePrevTs = ts;
      const dt = Math.min(0.05, Math.max(0, (ts - this._pulsePrevTs) / 1000));
      this._pulsePrevTs = ts;
      this._animElapsed += dt;
      const speed = this._off.has('doubling') ? 0.25 : 1;
      this._spinDeg = (this._spinDeg + dt * 260 * speed) % 360;
      this._bubblePhase = (this._bubblePhase + dt * 0.9 * speed) % 1;
      this._splitProg = Math.min(1, this._animElapsed / Math.max(0.05, this._animDuration));
      this._paintSvg();
      if (this._animElapsed < this._animDuration) {
        this._frameHandle = requestAnimationFrame(tick);
      } else {
        this._frameHandle = null;
        this._splitProg = 1;
        this._paintSvg();
      }
    };
    this._frameHandle = requestAnimationFrame(tick);
  }

  _stopPulse() {
    if (this._frameHandle !== null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(this._frameHandle);
    }
    this._frameHandle = null;
  }

  _flip(id) {
    if (this._off.has(id)) this._off.delete(id);
    else this._off.add(id);
    this._paint();
    this._startPulse(1.2);
  }

  _allOn() {
    this._off.clear();
    this._paint();
    this._startPulse(1.2);
  }

  onStep(step) {
    this._stepIdx = Number.isFinite(step) ? step : 0;
    this._off.clear();
    this._paint();
    this._startPulse(1.3);
  }

  _paintSvg() {
    if (this._els?.svgBox) {
      this._els.svgBox.innerHTML = buildFactorySvg(
        this._off,
        this._spinDeg,
        this._bubblePhase,
        this._splitProg,
      );
    }
  }

  _paint() {
    const els = this._els;
    if (!els || !this.root) return;

    const failed = this._off.size > 0;
    const slow = this._off.has('doubling');
    const costly = this._off.has('nutrients');
    const huge = this._off.has('space');
    const noEdit = this._off.has('manipulate');
    const noCopy = this._off.has('replicate');

    // Update switches
    this.root.querySelectorAll('.fr-sw').forEach((btn) => {
      const isOn = !this._off.has(btn.dataset.id);
      btn.setAttribute('aria-pressed', isOn ? 'true' : 'false');
      const pill = btn.querySelector('.fr-sw__pill');
      if (pill) pill.textContent = isOn ? 'ON' : 'OFF';
    });

    // Beat focus styling on switch groups
    if (els.grpGrowth && els.grpDna) {
      els.grpGrowth.classList.toggle('fr-group--hi', this._stepIdx === 1);
      els.grpGrowth.classList.toggle('fr-group--dim', this._stepIdx === 2);
      els.grpDna.classList.toggle('fr-group--hi', this._stepIdx === 2);
      els.grpDna.classList.toggle('fr-group--dim', this._stepIdx === 1);
    }

    // Status pill
    if (els.badge) {
      els.badge.textContent = failed ? 'FAILED' : 'RUNNING';
      els.badge.classList.toggle('fr-badge--fail', failed);
    }

    // Factory SVG
    this._paintSvg();

    // 4 live metrics
    let yieldVal = '1 kg/wk';
    let yieldPct = 100;
    let yieldBad = false;
    if (noEdit) {
      yieldVal = '0 kg/wk';
      yieldPct = 4;
      yieldBad = true;
    } else if (noCopy) {
      yieldVal = 'Trace (~0)';
      yieldPct = 5;
      yieldBad = true;
    } else if (slow) {
      yieldVal = '0.02 kg';
      yieldPct = 14;
      yieldBad = true;
    }

    const metrics = [
      { k: 'Yield', v: yieldVal, pct: yieldPct, bad: yieldBad },
      { k: 'Time', v: slow ? '6+ wks' : '1 wk', pct: slow ? 95 : 22, bad: slow },
      { k: 'Feed', v: costly ? 'Spike!' : 'Low', pct: costly ? 96 : 20, bad: costly },
      { k: 'Space', v: huge ? 'Huge' : '1 bench', pct: huge ? 96 : 18, bad: huge },
    ];
    if (els.metrics) {
      els.metrics.innerHTML = metrics.map((m) => `<div class="fr-metric${m.bad ? ' fr-metric--bad' : ''}">`
        + `<div class="fr-metric__row"><span class="fr-metric__k">${esc(m.k)}</span><span class="fr-metric__v">${esc(m.v)}</span></div>`
        + `<div class="fr-bar"><div class="fr-bar__fill" style="width:${m.pct}%"></div></div>`
        + `</div>`).join('');
    }

    // Single non-empty status banner
    if (els.banner && els.bannerBody) {
      els.banner.classList.toggle('fr-banner--fail', failed);
      if (!failed) {
        const beatHint = this._stepIdx === 1
          ? 'Flip any growth switch OFF to test speed, feed cost, or space.'
          : (this._stepIdx === 2
            ? 'Flip either DNA switch OFF to see why editability and self-copying both matter.'
            : 'All 5 properties ON — tap any switch OFF to break the factory.');
        els.bannerBody.innerHTML = `<span class="fr-banner__lead">Factory running at 1 kg insulin / week</span>`
          + `<span>${esc(beatHint)}</span>`;
      } else {
        const offList = ALL_SWITCHES.filter((sw) => this._off.has(sw.id));
        const chips = offList
          .map((sw) => `<span class="fr-chip">${esc(offList.length === 1 ? sw.shortFail : sw.chipFail)}</span>`)
          .join('');
        els.bannerBody.innerHTML = `<span class="fr-banner__lead">Factory failed (${offList.length} switch${offList.length === 1 ? '' : 'es'} OFF)</span>`
          + `<div class="fr-banner__list">${chips}</div>`;
      }
    }

    if (els.reset) els.reset.disabled = !failed;
  }

  testState() {
    return {
      stepIdx: this._stepIdx,
      off: this._off.size,
      ids: ALL_SWITCHES.filter((sw) => this._off.has(sw.id)).map((sw) => sw.id),
      running: this._off.size === 0,
    };
  }

  destroy() {
    this._stopPulse();
    this._els = null;
    super.destroy();
  }
}
