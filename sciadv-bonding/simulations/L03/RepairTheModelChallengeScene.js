/**
 * RepairTheModelChallengeScene - L03 mini-game (blk-l03-s09), hosted by mini-game@1.
 *
 * Tie level L2 (embodiment): tune three real metallic-bonding model settings
 *  - Electrons: Trapped | Fixed pairs | Free sea
 *  - Ions: Loose | Fixed lattice
 *  - Bond: Directional | Non-directional
 * and run four animated metal tests (Bulb, Heat, Hammer, Wire).
 *
 * TRUE CHEMISTRY physics:
 *  - Bulb (current) & Heat (thermal conduction) PASS whenever Electrons === 'sea',
 *    INCLUDING Free sea + Loose ions (like liquid mercury: conducts electricity & heat
 *    while loose ions cannot hold a solid sheet or drawn wire).
 *  - Hammer (malleability) & Wire (ductility) PASS ONLY when
 *    Electrons === 'sea' && Ions === 'lattice' && Bond === 'nondirectional'.
 *    (Directional bonds crack/snap under stress; loose ions puddle/break shape.)
 *
 * Pressing Run tests animates a ~650ms sweep across all 4 mini SVG test setups,
 * then settles cleanly at rest (CONTINUOUS = false).
 * Win condition: checkObjective() + finishGame() + single burst() when all 4 pass.
 */
import { GameBoard, mountGame, finishGame, onTap } from 'simulations/base/kit/GameFrame.js';
import { SIM_FIND_CSS, burst } from 'simulations/base/kit/SimFind.js';
import { fill, stroke, shade, glossOf } from 'simulations/base/kit/SimSvg.js';
import { clamp01 } from 'simulations/base/kit/SimLook.js';
import { esc } from 'simulations/base/SimUi.js';
import { BOND_CSS } from '../shared/BondingAtoms.js';
import { QUILL_HOST_CSS, narrAttr } from '../shared/QuillHost.js';

const SWEEP_MS = 650;
const CARD_W = 140;
const CARD_H = 74;

const COPPER = 'color-mix(in oklab, var(--sim-series-8) 76%, var(--sim-gold))';
const COPPER_RIM = shade(COPPER, 46);
const COPPER_HI = glossOf(COPPER, 40);
const STEEL = 'color-mix(in oklab, var(--sim-wire) 68%, var(--sim-bg-surface))';
const WOOD = 'color-mix(in oklab, var(--sim-series-8) 54%, var(--sim-gold))';

const SETTINGS = Object.freeze([
  Object.freeze({
    id: 'electrons',
    label: 'Electrons',
    options: Object.freeze([
      Object.freeze({ value: 'trapped', label: 'Trapped', testid: 'e-trapped' }),
      Object.freeze({ value: 'pairs', label: 'Fixed pairs', testid: 'e-pairs' }),
      Object.freeze({ value: 'sea', label: 'Free sea', testid: 'e-sea' }),
    ]),
  }),
  Object.freeze({
    id: 'ions',
    label: 'Ions',
    options: Object.freeze([
      Object.freeze({ value: 'loose', label: 'Loose', testid: 'i-loose' }),
      Object.freeze({ value: 'lattice', label: 'Fixed lattice', testid: 'i-lattice' }),
    ]),
  }),
  Object.freeze({
    id: 'bond',
    label: 'Bond',
    options: Object.freeze([
      Object.freeze({ value: 'directional', label: 'Directional', testid: 'b-dir' }),
      Object.freeze({ value: 'nondirectional', label: 'Non-directional', testid: 'b-nondir' }),
    ]),
  }),
]);

const TESTS = Object.freeze([
  Object.freeze({ id: 'bulb', title: 'Bulb' }),
  Object.freeze({ id: 'heat', title: 'Heat' }),
  Object.freeze({ id: 'hammer', title: 'Hammer' }),
  Object.freeze({ id: 'wire', title: 'Wire' }),
]);

const f1 = (v) => Number(v).toFixed(1);
const easeOut = (t) => 1 - (1 - clamp01(t)) ** 3;
const reducedMotion = () => !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

function evaluateModel(electrons, ions, bond) {
  const freeSea = electrons === 'sea';
  const fixedLattice = ions === 'lattice';
  const nonDir = bond === 'nondirectional';

  const bulbPass = freeSea;
  const heatPass = freeSea;
  const shapePass = freeSea && fixedLattice && nonDir;

  const shapeMode = shapePass
    ? 'pass'
    : !fixedLattice
      ? 'puddle'
      : 'crack';

  const cards = {
    bulb: {
      pass: bulbPass,
      mode: bulbPass ? 'pass' : electrons,
      label: bulbPass ? 'Glows' : 'Dark',
    },
    heat: {
      pass: heatPass,
      mode: heatPass ? 'pass' : electrons,
      label: heatPass ? 'Warms fast' : 'Stalls',
    },
    hammer: {
      pass: shapePass,
      mode: shapeMode,
      label: shapePass ? 'Flattens' : shapeMode === 'puddle' ? 'Puddles' : 'Cracks',
    },
    wire: {
      pass: shapePass,
      mode: shapeMode,
      label: shapePass ? 'Stretches' : shapeMode === 'puddle' ? 'Breaks up' : 'Snaps',
    },
  };

  const passCount = Number(bulbPass) + Number(heatPass) + Number(shapePass) * 2;
  let diagnostic = '';
  let tone = 'bad';

  if (passCount === 4) {
    tone = 'good';
    diagnostic = '4/4 passed! Free sea + fixed lattice + non-directional attraction explains every metal test.';
  } else if (freeSea && !fixedLattice) {
    tone = 'warn';
    diagnostic = 'Conducts like liquid mercury — free electrons drift and carry heat, but loose ions cannot hold a solid sheet or wire!';
  } else if (freeSea && fixedLattice && !nonDir) {
    tone = 'warn';
    diagnostic = '2/4 passed: free sea carries current and heat, but directional bonds crack and snap when layers shift.';
  } else if (electrons === 'pairs') {
    diagnostic = !fixedLattice
      ? '0/4 passed: fixed pairs cannot drift for current or heat, and loose ions cannot hold a sheet or wire.'
      : '0/4 passed: fixed pairs cannot drift for current or heat, and layers crack when hammered or drawn.';
  } else {
    diagnostic = !fixedLattice
      ? '0/4 passed: trapped electrons cannot drift for current or heat, and loose ions puddle under stress.'
      : '0/4 passed: trapped electrons cannot carry current or heat, and shifted layers lose contact and crack.';
  }

  return {
    bulbPass,
    heatPass,
    hammerPass: shapePass,
    wirePass: shapePass,
    passCount,
    ok: passCount === 4,
    cards,
    diagnostic,
    tone,
  };
}

function bulbCardSvg(card, ran, p) {
  const active = ran && p > 0.02;
  const lit = active && card.pass ? easeOut(p) : 0;
  const shake = active && !card.pass ? Math.sin(p * Math.PI * 4) * (1 - p) * 2.2 : 0;

  const wirePath = 'M32 34 H72 M110 34 H122 V58 H21 V48';
  const parts = [
    `<rect x="2" y="2" width="${CARD_W - 4}" height="${CARD_H - 4}" rx="10" ${fill('color-mix(in oklab, var(--sim-bg-surface) 88%, var(--sim-series-1))', 'stroke:var(--sim-stroke);stroke-width:1.6')}/>`,
    // Wire loop (electrons leave flat - right face, arrive at + cap on bottom)
    `<path d="${wirePath}" fill="none" stroke-linecap="round" stroke-linejoin="round" style="stroke:${COPPER_RIM};stroke-width:6.4"/>`,
    `<path d="${wirePath}" fill="none" stroke-linecap="round" stroke-linejoin="round" style="stroke:${COPPER};stroke-width:3.8"/>`,
    // Battery cell (+ cap on electron-arrival bottom side for true - to + drift)
    `<rect x="10" y="24" width="22" height="20" rx="5" ${fill('var(--sim-series-3)', `stroke:${shade('var(--sim-series-3)', 48)};stroke-width:1.8`)}/>`,
    `<rect x="16" y="44" width="10" height="4" rx="1.5" ${fill('var(--sim-label)')}/>`,
  ];

  // Drifting sea dots when passing, or stuck dots when failing
  if (lit > 0.08) {
    const shift = p * 44;
    for (let i = 0; i < 4; i++) {
      const dx = 38 + ((i * 11 + shift) % 36);
      parts.push(`<circle cx="${f1(dx)}" cy="34" r="3.2" ${fill('var(--sim-electron)', `stroke:${shade('var(--sim-electron)', 48)};stroke-width:1.2`)}/>`);
    }
    for (let i = 0; i < 4; i++) {
      const bx = 114 - ((i * 22 + shift) % 86);
      parts.push(`<circle cx="${f1(bx)}" cy="58" r="3.2" ${fill('var(--sim-electron)', `stroke:${shade('var(--sim-electron)', 48)};stroke-width:1.2`)}/>`);
    }
  } else {
    for (let i = 0; i < 3; i++) {
      const dx = 42 + i * 12 + shake;
      parts.push(`<circle cx="${f1(dx)}" cy="34" r="2.7" ${fill('var(--sim-label-muted)', 'opacity:0.75')}/>`);
    }
  }

  // Bulb halo + glass + filament
  const bx = 91;
  const by = 29;
  if (lit > 0.05) {
    parts.push(`<circle cx="${bx}" cy="${by}" r="${f1(16 + lit * 11)}" ${fill(`color-mix(in oklab, var(--sim-gold) ${Math.round(lit * 34)}%, transparent)`)}/>`);
  }
  const glassFill = lit > 0.05
    ? `color-mix(in oklab, var(--sim-gold) ${Math.round(28 + lit * 56)}%, var(--sim-bg-surface))`
    : 'color-mix(in oklab, var(--sim-bg-surface) 85%, var(--sim-stroke))';
  parts.push(
    `<rect x="${bx - 7}" y="${by + 11}" width="14" height="9" rx="3" ${fill(STEEL, `stroke:${shade(STEEL, 48)};stroke-width:1.5`)}/>`,
    `<circle cx="${bx}" cy="${by}" r="14" ${fill(glassFill, 'stroke:var(--sim-stroke);stroke-width:2')}/>`,
    `<path d="M${bx - 5} ${by + 5} L${bx - 2} ${by - 3} L${bx} ${by + 2} L${bx + 2} ${by - 3} L${bx + 5} ${by + 5}" ${stroke(lit > 0.3 ? 'var(--sim-flame)' : 'var(--sim-stroke)', 2)}/>`
  );
  return parts.join('');
}

function heatCardSvg(card, ran, p) {
  const active = ran && p > 0.02;
  const u = active ? easeOut(p) : 0;
  const rodX = 16;
  const rodY = 21;
  const rodW = 108;
  const rodH = 14;
  const warmW = active ? (card.pass ? rodW * u : 26 * u) : 14;
  const flameH = active ? 20 + Math.sin(p * Math.PI * 5) * 2.5 : 15;

  const parts = [
    `<rect x="2" y="2" width="${CARD_W - 4}" height="${CARD_H - 4}" rx="10" ${fill('color-mix(in oklab, var(--sim-bg-surface) 88%, var(--sim-series-1))', 'stroke:var(--sim-stroke);stroke-width:1.6')}/>`,
    // Metal rod base
    `<rect x="${rodX}" y="${rodY + 2}" width="${rodW}" height="${rodH}" rx="7" ${fill(COPPER_RIM, 'opacity:0.55')}/>`,
    `<rect x="${rodX}" y="${rodY}" width="${rodW}" height="${rodH}" rx="7" ${fill('color-mix(in oklab, var(--sim-bg-surface) 74%, var(--sim-stroke))', 'stroke:var(--sim-stroke);stroke-width:1.8')}/>`,
    // Heat sweep bar inside rod
    `<rect x="${rodX + 1.5}" y="${rodY + 1.5}" width="${f1(Math.max(8, warmW - 3))}" height="${rodH - 3}" rx="5.5" ${fill(card.pass && active ? 'var(--sim-flame)' : 'var(--sim-warning)', 'opacity:0.86')}/>`,
  ];

  // Fast electrons darting along rod on pass, or stalled on left on fail
  if (active && card.pass) {
    for (let i = 0; i < 4; i++) {
      const ex = rodX + 10 + ((i * 22 + p * 74) % (rodW - 18));
      parts.push(`<circle cx="${f1(ex)}" cy="${rodY + rodH / 2}" r="2.8" ${fill('var(--sim-bg-surface)', 'stroke:var(--sim-electron);stroke-width:1.6')}/>`);
    }
  } else if (active) {
    parts.push(`<line x1="${rodX + 34}" y1="${rodY - 3}" x2="${rodX + 34}" y2="${rodY + rodH + 3}" ${stroke('var(--sim-danger)', 2.4, 'stroke-dasharray:3 2')}/>`);
  }

  // Far-end thermometer dot
  const tipCol = active && card.pass && u > 0.72 ? 'var(--sim-flame)' : 'var(--sim-electron)';
  parts.push(`<circle cx="${rodX + rodW - 7}" cy="${rodY + rodH / 2}" r="4.5" ${fill(tipCol, 'stroke:var(--sim-bg-surface);stroke-width:1.6')}/>`);

  // Flame under left end
  const fx = 28;
  const fy = 62;
  parts.push(
    `<path d="M${fx} ${fy} C${fx - 10} ${fy - 6} ${fx - 7} ${fy - flameH * 0.7} ${fx} ${f1(fy - flameH)} C${fx + 7} ${fy - flameH * 0.7} ${fx + 10} ${fy - 6} ${fx} ${fy} Z" ${fill('var(--sim-flame)', `stroke:${shade('var(--sim-flame)', 46)};stroke-width:1.5`)}/>`,
    `<path d="M${fx} ${fy - 2} C${fx - 4} ${fy - 5} ${fx - 3} ${fy - flameH * 0.45} ${fx} ${f1(fy - flameH * 0.6)} C${fx + 3} ${fy - flameH * 0.45} ${fx + 4} ${fy - 5} ${fx} ${fy - 2} Z" ${fill('var(--sim-gold)')}/>`
  );
  return parts.join('');
}

function hammerCardSvg(card, ran, p) {
  const active = ran && p > 0.02;
  const strikeU = active ? Math.sin(Math.min(1, p * 1.35) * Math.PI) : 0;
  const defU = active ? easeOut(clamp01((p - 0.25) / 0.75)) : 0;
  const benchY = 60;
  const cx = 70;

  const parts = [
    `<rect x="2" y="2" width="${CARD_W - 4}" height="${CARD_H - 4}" rx="10" ${fill('color-mix(in oklab, var(--sim-bg-surface) 88%, var(--sim-series-1))', 'stroke:var(--sim-stroke);stroke-width:1.6')}/>`,
    // Workbench line
    `<rect x="12" y="${benchY}" width="116" height="6" rx="3" ${fill('color-mix(in oklab, var(--sim-stroke) 45%, var(--sim-bg-surface))')}/>`,
  ];

  // Copper block transforming: flatten | crack | puddle
  if (!active || card.mode === 'pass') {
    const w = 54 + defU * 48;
    const h = 20 - defU * 10;
    const x = cx - w / 2;
    const y = benchY - h;
    parts.push(
      `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" rx="${f1(Math.min(6, h * 0.4))}" ${fill(COPPER, `stroke:${COPPER_RIM};stroke-width:2`)}/>`,
      `<rect x="${f1(x + 5)}" y="${f1(y + 2.5)}" width="${f1(w - 10)}" height="${f1(Math.max(2.5, h * 0.22))}" rx="2" ${fill(COPPER_HI, 'opacity:0.75')}/>`
    );
  } else if (card.mode === 'puddle') {
    // Loose ions slump and scatter into disconnected puddle blobs
    const sep = defU * 15;
    const h = 18 - defU * 8;
    const blobs = [
      { x: cx - 18 - sep, y: benchY - h * 0.7, rx: 12 + defU * 3, ry: h * 0.55 },
      { x: cx, y: benchY - h * 0.6, rx: 14 + defU * 4, ry: h * 0.5 },
      { x: cx + 18 + sep, y: benchY - h * 0.7, rx: 12 + defU * 3, ry: h * 0.55 },
    ];
    for (const b of blobs) {
      parts.push(`<ellipse cx="${f1(b.x)}" cy="${f1(b.y)}" rx="${f1(b.rx)}" ry="${f1(b.ry)}" ${fill(COPPER, `stroke:${COPPER_RIM};stroke-width:1.8`)}/>`);
    }
  } else {
    // Directional / pinned crystal cracks cleanly into two shifted halves
    const gap = defU * 9;
    const w = 27;
    const h = 20;
    const y = benchY - h;
    parts.push(
      `<rect x="${f1(cx - w - gap * 0.6)}" y="${y}" width="${w}" height="${h}" rx="4" ${fill(COPPER, `stroke:${COPPER_RIM};stroke-width:2`)}/>`,
      `<rect x="${f1(cx + gap * 0.6)}" y="${f1(y + defU * 1.5)}" width="${w}" height="${h}" rx="4" transform="rotate(${f1(defU * 7)} ${f1(cx + gap * 0.6 + w / 2)} ${y + h / 2})" ${fill(COPPER, `stroke:${COPPER_RIM};stroke-width:2`)}/>`
    );
    if (defU > 0.15) {
      parts.push(`<path d="M${cx - 2} ${y - 2} L${cx + 3} ${y + 7} L${cx - 3} ${y + 14} L${cx + 2} ${benchY}" ${stroke('var(--sim-danger)', 2.4)}/>`);
    }
  }

  // Mallet overhead striking down
  const headY = 17 + strikeU * 16;
  const tilt = -18 + strikeU * 18;
  parts.push(
    `<g transform="rotate(${f1(tilt)} ${cx + 28} ${headY + 4})">`,
    `<rect x="${cx + 12}" y="${f1(headY + 1)}" width="34" height="6" rx="3" ${fill(WOOD, `stroke:${shade(WOOD, 48)};stroke-width:1.4`)}/>`,
    `<rect x="${cx - 14}" y="${f1(headY - 4)}" width="28" height="15" rx="4" ${fill(STEEL, `stroke:${shade(STEEL, 48)};stroke-width:1.8`)}/>`,
    `</g>`
  );
  return parts.join('');
}

function wireCardSvg(card, ran, p) {
  const active = ran && p > 0.02;
  const u = active ? easeOut(p) : 0;
  const cy = 38;
  const cx = 70;

  const parts = [
    `<rect x="2" y="2" width="${CARD_W - 4}" height="${CARD_H - 4}" rx="10" ${fill('color-mix(in oklab, var(--sim-bg-surface) 88%, var(--sim-series-1))', 'stroke:var(--sim-stroke);stroke-width:1.6')}/>`,
  ];

  if (!active || card.mode === 'pass') {
    const w = 52 + u * 50;
    const h = 15 - u * 8;
    const x = cx - w / 2;
    const y = cy - h / 2;
    parts.push(
      `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" rx="${f1(h / 2)}" ${fill(COPPER, `stroke:${COPPER_RIM};stroke-width:1.9`)}/>`,
      `<rect x="${f1(x + 6)}" y="${f1(y + 1.8)}" width="${f1(w - 12)}" height="${f1(Math.max(2, h * 0.25))}" rx="1.5" ${fill(COPPER_HI, 'opacity:0.75')}/>`
    );
  } else if (card.mode === 'puddle') {
    // Loose ions separate into droplets when pulled
    const spread = 12 + u * 24;
    for (const off of [-spread, -spread * 0.34, spread * 0.34, spread]) {
      parts.push(`<circle cx="${f1(cx + off)}" cy="${f1(cy + (off > 0 ? u * 3 : -u * 2))}" r="${f1(6.5 - u * 1.4)}" ${fill(COPPER, `stroke:${COPPER_RIM};stroke-width:1.7`)}/>`);
    }
  } else {
    // Directional / pinned wire snaps in the middle
    const gap = u * 14;
    const segW = 28;
    const h = 11;
    parts.push(
      `<rect x="${f1(cx - segW - gap * 0.5)}" y="${f1(cy - h / 2)}" width="${segW}" height="${h}" rx="4" ${fill(COPPER, `stroke:${COPPER_RIM};stroke-width:1.8`)}/>`,
      `<rect x="${f1(cx + gap * 0.5)}" y="${f1(cy - h / 2)}" width="${segW}" height="${h}" rx="4" ${fill(COPPER, `stroke:${COPPER_RIM};stroke-width:1.8`)}/>`
    );
    if (u > 0.2) {
      parts.push(
        `<path d="M${cx - 4} ${cy - 11} L${cx + 2} ${cy - 4} M${cx + 4} ${cy + 11} L${cx - 2} ${cy + 4}" ${stroke('var(--sim-danger)', 2.4)}/>`
      );
    }
  }

  // Outward pull arrows
  const shift = u * 5;
  parts.push(
    `<polygon points="${f1(12 - shift)},${cy} ${f1(24 - shift)},${cy - 7} ${f1(24 - shift)},${cy + 7}" ${fill('var(--sim-accent)')}/>`,
    `<polygon points="${f1(128 + shift)},${cy} ${f1(116 + shift)},${cy - 7} ${f1(116 + shift)},${cy + 7}" ${fill('var(--sim-accent)')}/>`
  );
  return parts.join('');
}

const CSS = `
.rm { gap: 5px; padding: 6px 9px; background: var(--sim-bg-deep); border-radius: var(--sim-radius-lg, 16px); }
.rm .gm-head { max-width: 540px; min-height: 22px; display: flex; flex-direction: column; justify-content: center; }
.rm .gm-head h2 { font-size: 17px; line-height: 1.15; margin: 0; }
.rm .rm-controls {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.rm .rm-ctrl-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 7px;
}
.rm .rm-group {
  display: flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
}
.rm .rm-group--wide {
  flex: 1 1 auto;
}
.rm .rm-lbl {
  font-size: 14px;
  font-weight: 800;
  color: var(--sim-label);
  white-space: nowrap;
}
.rm .rm-seg {
  display: inline-flex;
  gap: 4px;
  flex-wrap: nowrap;
}
.rm .rm-opt {
  min-height: 44px;
  padding: 3px 9px;
  font-size: 14px;
  font-weight: 800;
  line-height: 1.1;
  white-space: nowrap;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
.rm .rm-opt[aria-pressed="true"] {
  border-color: var(--sim-accent);
  outline: 2.5px solid var(--sim-accent);
  outline-offset: 0;
  background: color-mix(in oklab, var(--sim-accent) 18%, var(--sim-bg-surface));
  color: var(--sim-label);
}
.rm .rm-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 6px;
}
.rm .rm-card {
  display: flex;
  flex-direction: column;
  gap: 3px;
  padding: 4px 6px;
  border-radius: var(--sim-radius-sm, 10px);
  border: 2px solid var(--sim-stroke);
  background: var(--sim-bg-surface);
  min-width: 0;
}
.rm .rm-card[data-state="pass"] {
  border-color: var(--sim-good);
  background: color-mix(in oklab, var(--sim-good) 10%, var(--sim-bg-surface));
}
.rm .rm-card[data-state="fail"] {
  border-color: color-mix(in oklab, var(--sim-bad) 75%, var(--sim-stroke));
  background: color-mix(in oklab, var(--sim-bad) 8%, var(--sim-bg-surface));
}
.rm .rm-card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 4px;
}
.rm .rm-card-title {
  font-size: 14px;
  font-weight: 800;
  color: var(--sim-label);
  line-height: 1.1;
}
.rm .rm-pill {
  font-size: 14px;
  font-weight: 800;
  line-height: 1;
  padding: 2px 5px;
  border-radius: 999px;
  border: 1.5px solid var(--sim-stroke);
  background: var(--sim-bg-deep);
  color: var(--sim-label);
  white-space: nowrap;
}
.rm .rm-card[data-state="pass"] .rm-pill {
  border-color: var(--sim-good);
  background: color-mix(in oklab, var(--sim-good) 20%, var(--sim-bg-surface));
  color: var(--sim-label);
}
.rm .rm-card[data-state="fail"] .rm-pill {
  border-color: var(--sim-bad);
  background: color-mix(in oklab, var(--sim-bad) 18%, var(--sim-bg-surface));
  color: var(--sim-label);
}
.rm .rm-svg {
  width: 100%;
  height: auto;
  max-height: 58px;
  display: block;
}
.rm .rm-card-out {
  font-size: 14px;
  font-weight: 700;
  color: var(--sim-label);
  line-height: 1.1;
  text-align: center;
}
.rm .rm-diag {
  min-height: 32px;
  padding: 4px 9px;
  border-radius: var(--sim-radius-sm, 10px);
  border: 1.5px solid var(--sim-stroke);
  background: var(--sim-bg-surface);
  font-size: 14px;
  font-weight: 700;
  line-height: 1.18;
  color: var(--sim-label);
  display: flex;
  align-items: center;
}
.rm .rm-diag[data-tone="good"] {
  border-color: var(--sim-good);
  background: color-mix(in oklab, var(--sim-good) 14%, var(--sim-bg-surface));
}
.rm .rm-diag[data-tone="warn"] {
  border-color: var(--sim-warning);
  background: color-mix(in oklab, var(--sim-warning) 14%, var(--sim-bg-surface));
}
.rm .rm-diag[data-tone="bad"] {
  border-color: var(--sim-bad);
  background: color-mix(in oklab, var(--sim-bad) 12%, var(--sim-bg-surface));
}
.rm .rm-foot {
  margin-top: auto;
  display: flex;
  align-items: center;
  gap: 8px;
}
.rm .rm-run {
  flex: 1 1 auto;
  min-height: 44px;
  padding: 5px 14px;
  font-size: 15px;
  font-weight: 800;
  background: var(--sim-accent);
  color: var(--sim-ink-on-accent, var(--sim-bg-surface));
  border-color: color-mix(in oklab, var(--sim-accent) 65%, var(--sim-label));
}
.rm .rm-run[data-done="1"] {
  background: var(--sim-good);
  color: var(--sim-bg-surface);
  border-color: color-mix(in oklab, var(--sim-good) 65%, var(--sim-label));
}
.rm .rm-reset {
  min-height: 44px;
  padding: 5px 14px;
  font-size: 14px;
  font-weight: 800;
}
.rm .rm-score {
  font-size: 15px;
  font-weight: 800;
  color: var(--sim-label);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  padding: 4px 10px;
  border-radius: 999px;
  border: 1.5px solid var(--sim-stroke);
  background: var(--sim-bg-surface);
}
.rm .rm-score[data-done="1"] {
  border-color: var(--sim-good);
  background: color-mix(in oklab, var(--sim-good) 18%, var(--sim-bg-surface));
}

.sim-dom-root--portrait .rm { padding: 4px 5px 5px; gap: 3px; }
.sim-dom-root--portrait .rm .gm-head { max-width: none; min-height: 40px; padding-right: 52px; }
.sim-dom-root--portrait .rm .gm-head h2 { font-size: 16px; }
.sim-dom-root--portrait .rm .rm-controls { gap: 3px; }
.sim-dom-root--portrait .rm .rm-ctrl-row { flex-direction: column; align-items: stretch; gap: 3px; }
.sim-dom-root--portrait .rm .rm-group { flex-direction: row; align-items: center; gap: 4px; }
.sim-dom-root--portrait .rm .rm-lbl { flex: 0 0 64px; font-size: 14px; line-height: 1.05; }
.sim-dom-root--portrait .rm .rm-seg { flex: 1 1 auto; display: grid; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); gap: 3px; }
.sim-dom-root--portrait .rm .rm-opt { min-height: 44px; padding: 2px 3px; font-size: 14px; white-space: normal; text-align: center; line-height: 1.06; }
.sim-dom-root--portrait .rm .rm-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 4px; }
.sim-dom-root--portrait .rm .rm-card { padding: 3px 4px; gap: 1px; }
.sim-dom-root--portrait .rm .rm-svg { max-height: 36px; }
.sim-dom-root--portrait .rm .rm-card-title,
.sim-dom-root--portrait .rm .rm-pill,
.sim-dom-root--portrait .rm .rm-card-out { font-size: 14px; }
.sim-dom-root--portrait .rm .rm-diag { min-height: 32px; padding: 3px 6px; font-size: 14px; line-height: 1.14; }
.sim-dom-root--portrait .rm .rm-foot { gap: 4px; }
.sim-dom-root--portrait .rm .rm-run { min-height: 44px; padding: 4px 8px; font-size: 14px; }
.sim-dom-root--portrait .rm .rm-reset { min-height: 44px; padding: 4px 8px; font-size: 14px; }
.sim-dom-root--portrait .rm .rm-score { font-size: 14px; padding: 3px 6px; }
`;

export class RepairTheModelChallengeScene extends GameBoard {
  static simId = 'repair-the-model-challenge';
  static label = { en: 'Repair the Metal Model' };
  static category = 'science.chemistry';
  static WIDTH = 656;
  static HEIGHT = 364;
  static PORTRAIT_WIDTH = 320;
  static PORTRAIT_HEIGHT = 516;
  static CONTINUOUS = false;
  static ARIA_LABEL = 'Metal model repair bench with three settings (Electrons: Trapped, Fixed pairs, or Free sea; Ions: Loose or Fixed lattice; Bond: Directional or Non-directional) and four animated metal tests (Bulb, Heat, Hammer, Wire). Run the tests to check which model passes all four.';
  static OBJECTIVE = {
    prompt: {
      en: 'Set Electrons, Ions, and Bond so all four metal tests pass.',
    },
  };

  constructor(container, config) {
    super(container, config);
    this._electrons = 'trapped';
    this._ions = 'loose';
    this._bond = 'directional';
    this._ran = false;
    this._dirty = false;
    this._result = evaluateModel(this._electrons, this._ions, this._bond);
    this._celebrated = false;
    this._celebrations = 0;
    this._sweepFrame = 0;
    this._sweep = null;
  }

  async setup() {
    await super.setup();
    const row1 = SETTINGS[0];
    const row2 = [SETTINGS[1], SETTINGS[2]];
    const groupHtml = (s, wide = false) => `
      <div class="rm-group${wide ? ' rm-group--wide' : ''}" role="group" aria-label="${esc(s.label)}">
        <span class="rm-lbl">${esc(s.label)}</span>
        <div class="rm-seg">
          ${s.options.map((o) => `
            <button type="button" class="tap btn rm-opt" data-setting="${s.id}" data-value="${o.value}" data-testid="${o.testid}" aria-pressed="false">${esc(o.label)}</button>
          `).join('')}
        </div>
      </div>`;

    const cardsHtml = TESTS.map((t) => `
      <div class="rm-card" id="rm-card-${t.id}" data-test="${t.id}" data-state="idle">
        <div class="rm-card-head">
          <span class="rm-card-title">${esc(t.title)}</span>
          <span class="rm-pill" id="rm-pill-${t.id}">Ready</span>
        </div>
        <svg class="rm-svg" id="rm-svg-${t.id}" viewBox="0 0 ${CARD_W} ${CARD_H}" role="img" aria-label="${esc(t.title)} test"></svg>
        <div class="rm-card-out" id="rm-out-${t.id}">Not run</div>
      </div>`).join('');

    mountGame(this, {
      check: false,
      css: SIM_FIND_CSS + BOND_CSS + QUILL_HOST_CSS + CSS,
      html: `
        <div class="gm rm"${narrAttr('repair-model-board')}>
          <div class="gm-head">
            <h2>Repair the <b>metal bond model</b></h2>
          </div>
          <div class="rm-controls">
            <div class="rm-ctrl-row">${groupHtml(row1, true)}</div>
            <div class="rm-ctrl-row">${row2.map((s) => groupHtml(s)).join('')}</div>
          </div>
          <div class="rm-grid" id="rm-grid">${cardsHtml}</div>
          <div class="rm-diag" id="rm-diag" data-tone="neutral" aria-live="polite"></div>
          <div class="rm-foot">
            <button type="button" class="tap btn rm-run" id="rm-run" data-testid="run-tests">Run tests</button>
            <button type="button" class="tap btn rm-reset" id="rm-reset" data-testid="reset">Reset</button>
            <span class="rm-score" id="rm-score" data-done="0">0 / 4</span>
          </div>
        </div>`,
    });

    this._elGrid = this.root?.querySelector?.('#rm-grid') ?? null;
    this._elDiag = this.root?.querySelector?.('#rm-diag') ?? null;
    this._elRun = this.root?.querySelector?.('#rm-run') ?? null;
    this._elReset = this.root?.querySelector?.('#rm-reset') ?? null;
    this._elScore = this.root?.querySelector?.('#rm-score') ?? null;

    this.root?.querySelectorAll?.('.rm-opt')?.forEach((btn) => {
      onTap(btn, () => this._setOption(btn.dataset.setting, btn.dataset.value));
    });
    if (this._elRun) onTap(this._elRun, () => this._onCheckModel());
    if (this._elReset) onTap(this._elReset, () => this.resetChallenge());

    this._renderAll(1);
  }

  _setOption(setting, value) {
    if (setting === 'electrons' && (value === 'trapped' || value === 'pairs' || value === 'sea')) {
      this._electrons = value;
    } else if (setting === 'ions' && (value === 'loose' || value === 'lattice')) {
      this._ions = value;
    } else if (setting === 'bond' && (value === 'directional' || value === 'nondirectional')) {
      this._bond = value;
    } else {
      return;
    }
    this._cancelSweep();
    this._dirty = true;
    this._renderControls();
    this._renderFooter();
    if (this._elDiag) {
      this._elDiag.textContent = 'Model changed — press Run tests to test all four metal setups.';
      this._elDiag.dataset.tone = 'neutral';
    }
  }

  _cancelSweep() {
    if (this._sweepFrame) {
      cancelAnimationFrame(this._sweepFrame);
      this._sweepFrame = 0;
    }
    this._sweep = null;
  }

  _onCheckModel() {
    this._cancelSweep();
    this._ran = true;
    this._dirty = false;
    this._result = evaluateModel(this._electrons, this._ions, this._bond);

    const verdict = this.checkObjective();
    if (verdict?.ok) {
      if (!this._celebrated) {
        this._celebrated = true;
        this._celebrations += 1;
        const burstTarget = this.root?.querySelector?.('#rm-card-heat') ?? this._elScore ?? null;
        if (this.root && burstTarget) burst(this.root, 20, { el: burstTarget });
      }
      finishGame(this);
    }

    if (reducedMotion() || typeof requestAnimationFrame !== 'function') {
      this._renderAll(1);
      return;
    }

    this._sweep = { t0: null, dur: SWEEP_MS };
    this._renderAll(0.04);

    const frame = (ts) => {
      if (!this.root || !this._sweep) {
        this._sweepFrame = 0;
        return;
      }
      if (this._sweep.t0 === null) this._sweep.t0 = ts;
      const raw = clamp01((ts - this._sweep.t0) / Math.max(1, this._sweep.dur));
      this._renderCards(raw);
      if (raw < 1) {
        this._sweepFrame = requestAnimationFrame(frame);
      } else {
        this._sweepFrame = 0;
        this._sweep = null;
        this._renderAll(1);
      }
    };
    this._sweepFrame = requestAnimationFrame(frame);
  }

  _renderControls() {
    this.root?.querySelectorAll?.('.rm-opt')?.forEach((btn) => {
      const s = btn.dataset.setting;
      const cur = s === 'electrons' ? this._electrons : s === 'ions' ? this._ions : this._bond;
      btn.setAttribute('aria-pressed', btn.dataset.value === cur ? 'true' : 'false');
    });
  }

  _renderCards(sweepU = 1) {
    const res = this._result;
    const windows = {
      bulb: [0.0, 0.72],
      heat: [0.1, 0.82],
      hammer: [0.2, 0.92],
      wire: [0.28, 1.0],
    };

    for (const t of TESTS) {
      const card = res.cards[t.id];
      const [a, b] = windows[t.id];
      const localU = this._ran ? clamp01((sweepU - a) / Math.max(0.01, b - a)) : 0;
      const cardEl = this.root?.querySelector?.(`#rm-card-${t.id}`);
      const pillEl = this.root?.querySelector?.(`#rm-pill-${t.id}`);
      const outEl = this.root?.querySelector?.(`#rm-out-${t.id}`);
      const svgEl = this.root?.querySelector?.(`#rm-svg-${t.id}`);

      if (cardEl) {
        cardEl.dataset.state = !this._ran ? 'idle' : card.pass ? 'pass' : 'fail';
      }
      if (pillEl) {
        pillEl.textContent = !this._ran ? 'Ready' : card.pass ? 'PASS' : 'FAIL';
      }
      if (outEl) {
        outEl.textContent = !this._ran ? 'Not run' : card.label;
      }
      if (svgEl) {
        if (t.id === 'bulb') svgEl.innerHTML = bulbCardSvg(card, this._ran, localU);
        else if (t.id === 'heat') svgEl.innerHTML = heatCardSvg(card, this._ran, localU);
        else if (t.id === 'hammer') svgEl.innerHTML = hammerCardSvg(card, this._ran, localU);
        else svgEl.innerHTML = wireCardSvg(card, this._ran, localU);
      }
    }
  }

  _renderFooter() {
    const res = this._result;
    if (this._elDiag) {
      if (!this._ran) {
        this._elDiag.textContent = 'Tune Electrons, Ions, and Bond, then press Run tests.';
        this._elDiag.dataset.tone = 'neutral';
      } else {
        this._elDiag.textContent = res.diagnostic;
        this._elDiag.dataset.tone = res.tone;
      }
    }
    if (this._elScore) {
      const count = this._ran ? res.passCount : 0;
      this._elScore.textContent = `${count} / 4`;
      this._elScore.dataset.done = this._ran && res.ok ? '1' : '0';
    }
    if (this._elRun) {
      const done = this._ran && res.ok && !this._dirty;
      this._elRun.dataset.done = done ? '1' : '0';
      this._elRun.textContent = done ? 'All 4 passed \u2713' : 'Run tests';
    }
  }

  _renderAll(sweepU = 1) {
    this._renderControls();
    this._renderCards(sweepU);
    this._renderFooter();
  }

  checkObjective() {
    if (!this._ran) return null;
    if (this._result.ok) return { ok: true };
    const failing = TESTS.filter((t) => !this._result.cards[t.id].pass)
      .map((t) => `${t.title}: ${this._result.cards[t.id].label}`);
    return { ok: false, value: failing };
  }

  resetChallenge() {
    this._cancelSweep();
    this._electrons = 'trapped';
    this._ions = 'loose';
    this._bond = 'directional';
    this._ran = false;
    this._dirty = false;
    this._result = evaluateModel(this._electrons, this._ions, this._bond);
    this._renderAll(1);
  }

  testState() {
    const res = this._result;
    return {
      electrons: this._electrons,
      ions: this._ions,
      bond: this._bond,
      ran: this._ran,
      ok: this._ran && res.ok,
      passCount: this._ran ? res.passCount : 0,
      passes: {
        bulb: this._ran && res.bulbPass,
        heat: this._ran && res.heatPass,
        hammer: this._ran && res.hammerPass,
        wire: this._ran && res.wirePass,
      },
      diagnostic: this._elDiag?.textContent ?? '',
      animating: !!this._sweep,
      celebrations: this._celebrations,
    };
  }

  destroy() {
    this._cancelSweep();
    super.destroy();
  }
}
