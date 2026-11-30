// ResultantGameScene.js - Arrow Builder (blk-l02-s07, mini-game@1).
// Clean DOM/SVG board (withChallenge(DomSimulation), SETTING = 'none'): build two non-zero
// compass legs (1-10 km each, 0 km impossible) head-to-tail so their dashed resultant lands
// within 0.20 km of each round's target pin across 3 rounds:
//   Round 1: (3, 4) -> 5 km (53 deg north of east) — ONLY 3 E + 4 N and 4 N + 3 E win
//   Round 2: (0, 0) -> 0 km (back to start)        — any equal-and-opposite pair (1-10 km) wins
//   Round 3: (10, 0) -> 10 km east                 — e.g. 6 E + 4 E or 7 NE + 7 SE (9.90 km E)
// Pure rAF leg-by-leg vector build (~0.35 s, single rAF timestamp clock), compact desktop
// (HEIGHT <= 460) and phone 2-tab leg switcher (PORTRAIT_HEIGHT <= 610), .gm .tap + .gm .btn.
import { DomSimulation } from 'simulations/base/DomSimulation.js';
import { withChallenge } from 'simulations/base/ChallengeMode.js';
import { SIM_LOOK_DOM_CSS, applyToneInks, burst } from 'simulations/base/kit/SimLookDom.js';
import { clamp } from 'simulations/base/kit/SimLook.js';

const DIRS = ['E', 'NE', 'N', 'NW', 'W', 'SW', 'S', 'SE'];
const ANGLE_DEG = { E: 0, NE: 45, N: 90, NW: 135, W: 180, SW: -135, S: -90, SE: -45 };
const LEN_MIN = 1;
const LEN_MAX = 10;
const LEN_DEFAULT = 3;
const TOL_KM = 0.2;
const ANIM_MS = 350;

const ROUNDS = [
  {
    id: 'r1',
    tx: 3,
    ty: 4,
    label: '5 km \u00b7 53\u00b0 N of E',
    shortLabel: '5 km \u00b7 53\u00b0 N of E',
    view: { xMin: -2, xMax: 8, yMin: -2, yMax: 7 },
  },
  {
    id: 'r2',
    tx: 0,
    ty: 0,
    label: '0 km (back to O)',
    shortLabel: '0 km \u00b7 back to O',
    view: { xMin: -6, xMax: 6, yMin: -5, yMax: 5 },
  },
  {
    id: 'r3',
    tx: 10,
    ty: 0,
    label: '10 km east',
    shortLabel: '10 km east',
    view: { xMin: -2, xMax: 12, yMin: -5, yMax: 5 },
  },
];

const LAND_SVG = { w: 344, h: 244, pad: 22 };
const PORT_SVG = { w: 344, h: 118, pad: 12 };

const easeOutCubic = (u) => 1 - (1 - u) ** 3;

function vecKm(len, dir) {
  if (!dir || ANGLE_DEG[dir] == null) return null;
  const r = (ANGLE_DEG[dir] * Math.PI) / 180;
  return { x: len * Math.cos(r), y: len * Math.sin(r) };
}

function fmtHeading(vx, vy) {
  const deg = (Math.atan2(vy, vx) * 180) / Math.PI;
  const a = ((deg % 360) + 360) % 360;
  if (a < 1.5 || a > 358.5) return 'east';
  if (Math.abs(a - 90) < 1.5) return 'north';
  if (Math.abs(a - 180) < 1.5) return 'west';
  if (Math.abs(a - 270) < 1.5) return 'south';
  if (a > 0 && a < 90) return `${Math.round(a)}\u00b0 N of E`;
  if (a > 90 && a < 180) return `${Math.round(180 - a)}\u00b0 N of W`;
  if (a > 180 && a < 270) return `${Math.round(a - 180)}\u00b0 S of W`;
  return `${Math.round(360 - a)}\u00b0 S of E`;
}

/** Crisp SVG arrow from (x1,y1) to (x2,y2) with guaranteed arrowhead. */
function arrowSvg(x1, y1, x2, y2, cls, o = {}) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (len < 2.5) {
    return `<circle class="${cls}-dot" cx="${x1.toFixed(1)}" cy="${y1.toFixed(1)}" r="5"/>`;
  }
  const ux = dx / len;
  const uy = dy / len;
  const nx = -uy;
  const ny = ux;
  const hl = Math.min(o.hl ?? 11, Math.max(6, len * 0.42));
  const hw = Math.min(o.hw ?? 5.5, Math.max(3.5, len * 0.25));
  const bx = x2 - ux * hl;
  const by = y2 - uy * hl;
  const sx = x2 - ux * (hl * 0.8);
  const sy = y2 - uy * (hl * 0.8);
  const p1 = `${x2.toFixed(1)},${y2.toFixed(1)}`;
  const p2 = `${(bx + nx * hw).toFixed(1)},${(by + ny * hw).toFixed(1)}`;
  const p3 = `${(bx - nx * hw).toFixed(1)},${(by - ny * hw).toFixed(1)}`;
  return `<line class="${cls}-line" x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${sx.toFixed(1)}" y2="${sy.toFixed(1)}"/>`
    + `<polygon class="${cls}-head" points="${p1} ${p2} ${p3}"/>`;
}

/** Compute uniform 1:1 km grid transform covering round base view + any active leg endpoints. */
function buildFrame(rnd, vecA, vecB, box) {
  let { xMin, xMax, yMin, yMax } = rnd.view;
  const pts = [[0, 0], [rnd.tx, rnd.ty]];
  if (vecA) pts.push([vecA.x, vecA.y]);
  if (vecA && vecB) pts.push([vecA.x + vecB.x, vecA.y + vecB.y]);
  else if (vecB) pts.push([vecB.x, vecB.y]);
  for (const [px, py] of pts) {
    if (px < xMin + 0.6) xMin = Math.floor(px) - 1;
    if (px > xMax - 0.6) xMax = Math.ceil(px) + 1;
    if (py < yMin + 0.6) yMin = Math.floor(py) - 1;
    if (py > yMax - 0.6) yMax = Math.ceil(py) + 1;
  }
  const spanX = Math.max(4, xMax - xMin);
  const spanY = Math.max(4, yMax - yMin);
  const innerW = box.w - box.pad * 2;
  const innerH = box.h - box.pad * 2;
  const scale = Math.min(innerW / spanX, innerH / spanY);
  const cxKm = (xMin + xMax) / 2;
  const cyKm = (yMin + yMax) / 2;
  const ox = box.w / 2 - cxKm * scale;
  const oy = box.h / 2 + cyKm * scale;
  const X = (km) => ox + km * scale;
  const Y = (km) => oy - km * scale;
  const gxMin = Math.floor(-ox / scale);
  const gxMax = Math.ceil((box.w - ox) / scale);
  const gyMin = Math.floor((oy - box.h) / scale);
  const gyMax = Math.ceil(oy / scale);
  return { scale, X, Y, gxMin, gxMax, gyMin, gyMax };
}

function renderBoardSvg(rnd, drawA, drawB, drawRes, met, box) {
  const { w, h } = box;
  const fr = buildFrame(rnd, drawA, drawB, box);
  const { X, Y, scale, gxMin, gxMax, gyMin, gyMax } = fr;
  const tickStep = scale < 30 ? 2 : 1;

  let out = '';
  // 1-km grid lines
  for (let gx = gxMin; gx <= gxMax; gx += 1) {
    const px = X(gx);
    if (px < 1 || px > w - 1) continue;
    const cls = gx === 0 ? 'rg-axis' : gx % 5 === 0 ? 'rg-grid-5' : 'rg-grid-1';
    out += `<line class="${cls}" x1="${px.toFixed(1)}" y1="0" x2="${px.toFixed(1)}" y2="${h}"/>`;
  }
  for (let gy = gyMin; gy <= gyMax; gy += 1) {
    const py = Y(gy);
    if (py < 1 || py > h - 1) continue;
    const cls = gy === 0 ? 'rg-axis' : gy % 5 === 0 ? 'rg-grid-5' : 'rg-grid-1';
    out += `<line class="${cls}" x1="0" y1="${py.toFixed(1)}" x2="${w}" y2="${py.toFixed(1)}"/>`;
  }

  // Axis numbers (keep clear of edges, compass letters, and origin O, >= 15px in SVG viewBox)
  const oxPx = X(0);
  const oyPx = Y(0);
  const oLblX = clamp(oxPx - 12, 18, w - 20);
  const oLblY = clamp(oyPx + 17, 24, h - 8);
  const xNumY = clamp(oyPx + 17, 24, h - 7);
  const yNumX = clamp(oxPx - 8, 24, w - 20);
  for (let gx = gxMin; gx <= gxMax; gx += 1) {
    if (gx === 0 || gx % tickStep !== 0) continue;
    if (scale < 15 && (gx < -6 || gx > 10)) continue;
    const px = X(gx);
    if (px < 26 || px > w - 26) continue;
    if (Math.hypot(px - oLblX, xNumY - oLblY) < 24) continue;
    out += `<text class="rg-tick" x="${px.toFixed(1)}" y="${xNumY.toFixed(1)}" text-anchor="middle">${gx}</text>`;
  }
  for (let gy = gyMin; gy <= gyMax; gy += 1) {
    if (gy === 0 || gy % tickStep !== 0) continue;
    const py = Y(gy);
    if (py < 24 || py > h - 22) continue;
    if (Math.hypot(yNumX - oLblX, (py + 5) - oLblY) < 24) continue;
    out += `<text class="rg-tick" x="${yNumX.toFixed(1)}" y="${(py + 5).toFixed(1)}" text-anchor="end">${gy}</text>`;
  }

  // Compass letters cleanly offset off the axis lines (never sliced by x=0 or y=0 axes)
  const nsX = clamp(oxPx + 11, 26, w - 22);
  const sLeft = h < 160;
  const sX = sLeft ? clamp(oxPx - 8, 18, w - 22) : nsX;
  const sAnchor = sLeft ? 'end' : 'start';
  const ewY = clamp(oyPx - 8, 24, h - 22);
  out += `<text class="rg-comp" x="${nsX.toFixed(1)}" y="15" text-anchor="start">N</text>`
    + `<text class="rg-comp" x="${w - 6}" y="${ewY.toFixed(1)}" text-anchor="end">E</text>`
    + `<text class="rg-comp" x="${sX.toFixed(1)}" y="${h - 4}" text-anchor="${sAnchor}">S</text>`
    + `<text class="rg-comp" x="6" y="${ewY.toFixed(1)}" text-anchor="start">W</text>`;

  // Target ghost arrow & target pin ring
  const txPx = X(rnd.tx);
  const tyPx = Y(rnd.ty);
  if (rnd.tx === 0 && rnd.ty === 0) {
    out += `<circle class="rg-target-ring${met ? ' is-met' : ''}" cx="${oxPx.toFixed(1)}" cy="${oyPx.toFixed(1)}" r="13"/>`;
  } else {
    out += arrowSvg(oxPx, oyPx, txPx, tyPx, 'rg-ghost', { hl: 11, hw: 5.5 });
    out += `<circle class="rg-target-ring${met ? ' is-met' : ''}" cx="${txPx.toFixed(1)}" cy="${tyPx.toFixed(1)}" r="8.5"/>`;
  }

  // Origin O marker
  out += `<circle class="rg-origin" cx="${oxPx.toFixed(1)}" cy="${oyPx.toFixed(1)}" r="4"/>`;
  out += `<text class="rg-olab" x="${oLblX.toFixed(1)}" y="${oLblY.toFixed(1)}" text-anchor="middle">O</text>`;

  // Leg A from O
  let tipAx = oxPx;
  let tipAy = oyPx;
  if (drawA && Math.hypot(drawA.x, drawA.y) > 0.02) {
    tipAx = X(drawA.x);
    tipAy = Y(drawA.y);
    out += arrowSvg(oxPx, oyPx, tipAx, tipAy, 'rg-leg-a');
    out += `<circle class="rg-joint-a" cx="${tipAx.toFixed(1)}" cy="${tipAy.toFixed(1)}" r="3.5"/>`;
  }

  // Leg B from Leg A's tip (or O if A not picked yet)
  if (drawB && Math.hypot(drawB.x, drawB.y) > 0.02) {
    const startBx = drawA ? drawA.x : 0;
    const startBy = drawA ? drawA.y : 0;
    const bx1 = X(startBx);
    const by1 = Y(startBy);
    const bx2 = X(startBx + drawB.x);
    const by2 = Y(startBy + drawB.y);
    out += arrowSvg(bx1, by1, bx2, by2, 'rg-leg-b');
    out += `<circle class="rg-joint-b" cx="${bx2.toFixed(1)}" cy="${by2.toFixed(1)}" r="3.5"/>`;
  }

  // Dashed Resultant from O to Leg B's tip (arrowheaded, or dashed ring if zero resultant)
  if (drawRes) {
    const rLen = Math.hypot(drawRes.x, drawRes.y);
    const resCls = met ? 'rg-res-ok' : 'rg-res';
    if (rLen < 0.08) {
      out += `<circle class="${resCls}-zero" cx="${oxPx.toFixed(1)}" cy="${oyPx.toFixed(1)}" r="8"/>`;
    } else {
      out += arrowSvg(oxPx, oyPx, X(drawRes.x), Y(drawRes.y), resCls, { hl: 11, hw: 5.5 });
    }
  }

  return `<svg class="rg-svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="1 km coordinate grid showing origin O, target pin, Leg A, Leg B, and dashed resultant arrow">${out}</svg>`;
}

function legCardHtml(key, title, seriesIdx) {
  const tag = key.toUpperCase();
  return `<section class="sim-card rg-leg" data-leg-card="${key}" data-active="${key === 'a' ? '1' : '0'}">
    <div class="rg-leg-head">
      <span class="rg-leg-title"><span class="rg-swatch rg-sw-${seriesIdx}" aria-hidden="true"></span>${title}</span>
      <span class="rg-leg-val" data-leg-sum="${key}">${LEN_DEFAULT} km</span>
    </div>
    <div class="rg-compass" role="group" aria-label="Direction of Leg ${tag}">
      ${DIRS.map((d) =>
        `<button id="rg-${key}-${d.toLowerCase()}" class="tap btn rg-chip" type="button" data-dir-btn="${key}:${d}" aria-pressed="false">${d}</button>`
      ).join('')}
    </div>
    <div class="rg-slider-row">
      <label class="rg-slabel" for="rg-len-${key}">Length</label>
      <input id="rg-len-${key}" class="rg-range" type="range" min="${LEN_MIN}" max="${LEN_MAX}" step="1" value="${LEN_DEFAULT}" aria-label="Length of Leg ${tag} in kilometres">
      <span class="rg-km-pill" data-km="${key}">${LEN_DEFAULT} km</span>
    </div>
  </section>`;
}

const CSS = SIM_LOOK_DOM_CSS + `
.gm.rg-wrap {
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding: 5px 8px;
  background: var(--sim-bg-surface);
  border-radius: var(--sim-radius-md);
  font-family: var(--sim-font);
  color: var(--sim-label);
  box-sizing: border-box;
}
.gm.rg-wrap * { box-sizing: border-box; }

/* GameFrame button tokens: every button carries BOTH .gm .tap and .gm .btn */
.gm .tap {
  min-height: 44px;
  cursor: pointer;
  user-select: none;
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
  font-family: var(--sim-font);
  color: var(--sim-label);
  box-shadow: 0 var(--sim-lift) 0 color-mix(in oklab, var(--sim-stroke) 72%, var(--sim-bg-deep));
  transition: border-color 140ms ease, background 140ms ease, transform 80ms ease;
}
.gm .tap:active { transform: translateY(calc(1.5px * var(--look-lip, 1))); }
.gm .tap:focus-visible { outline: 3px solid var(--sim-accent); outline-offset: 2px; }
.gm .btn {
  background: var(--sim-surface-raised, var(--sim-bg-surface));
  border: var(--sim-border);
  border-radius: var(--sim-radius-md);
  font-size: var(--sim-text-md);
  font-weight: 800;
  padding: 4px 8px;
}
.gm .tap:disabled {
  background: var(--sim-bg-cell);
  color: var(--sim-label-muted);
  border-color: var(--sim-stroke);
  box-shadow: none;
  cursor: default;
}

.rg-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.04fr) minmax(0, 0.96fr);
  gap: 7px;
  align-items: start;
}
.rg-left,
.rg-right {
  display: flex;
  flex-direction: column;
  gap: 5px;
  min-width: 0;
}

.rg-topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 5px;
  padding: 4px 7px;
  border-radius: var(--sim-radius-sm);
  background: var(--sim-bg-cell);
  border: 2px solid color-mix(in oklab, var(--sim-stroke) 68%, var(--sim-bg-surface));
}
.rg-topbar.is-met {
  border-color: var(--sim-good);
  background: color-mix(in oklab, var(--sim-good) 14%, var(--sim-bg-surface));
}
.rg-ttext {
  margin: 0;
  font-size: var(--sim-text-sm);
  font-weight: 800;
  color: var(--sim-label);
  line-height: 1.2;
  white-space: nowrap;
}
.rg-ttext .rg-tkick {
  color: var(--sim-label-muted);
  font-weight: 700;
  margin-right: 4px;
}
.rg-rpills {
  display: flex;
  align-items: center;
  gap: 3px;
  flex: 0 0 auto;
}
.rg-rpill {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 1px 5px;
  border-radius: var(--sim-radius-pill);
  border: 2px solid var(--sim-stroke);
  background: var(--sim-bg-surface);
  color: var(--sim-label);
  font-size: var(--sim-text-sm);
  font-weight: 800;
  white-space: nowrap;
}
.rg-rpill[data-cur="1"] {
  border-color: var(--sim-accent);
  background: color-mix(in oklab, var(--sim-accent) 18%, var(--sim-bg-surface));
}
.rg-rpill[data-done="1"] {
  border-color: var(--sim-good);
  background: color-mix(in oklab, var(--sim-good) 16%, var(--sim-bg-surface));
}
.rg-rdot {
  width: 7px;
  height: 7px;
  border-radius: var(--sim-radius-pill);
  background: var(--sim-stroke);
}
.rg-rpill[data-done="1"] .rg-rdot { background: var(--sim-good); }
.rg-rpill[data-cur="1"]:not([data-done="1"]) .rg-rdot { background: var(--sim-accent); }

.rg-board {
  border: 2px solid color-mix(in oklab, var(--sim-stroke) 70%, var(--sim-bg-surface));
  border-radius: var(--sim-radius-md);
  background: var(--sim-bg-cell);
  overflow: hidden;
}
.rg-svg {
  display: block;
  width: 100%;
  height: auto;
}

/* SVG coordinate board tokens (light & dark safe) */
.rg-grid-1 { stroke: color-mix(in oklab, var(--sim-stroke) 32%, var(--sim-bg-cell)); stroke-width: 1; }
.rg-grid-5 { stroke: color-mix(in oklab, var(--sim-stroke) 62%, var(--sim-bg-cell)); stroke-width: 1.2; }
.rg-axis { stroke: var(--sim-label-muted); stroke-width: 1.6; }
.rg-tick {
  fill: var(--sim-label);
  font-size: 15px;
  font-weight: 700;
  font-family: var(--sim-font-numeral, var(--sim-font));
  paint-order: stroke;
  stroke: var(--sim-bg-cell);
  stroke-width: 3px;
  stroke-linejoin: round;
}
.rg-comp {
  fill: var(--sim-label);
  font-size: 16px;
  font-weight: 800;
  font-family: var(--sim-font-display, var(--sim-font));
  paint-order: stroke;
  stroke: var(--sim-bg-cell);
  stroke-width: 4px;
  stroke-linejoin: round;
}
.rg-olab {
  fill: var(--sim-label);
  font-size: 15px;
  font-weight: 800;
  font-family: var(--sim-font-display, var(--sim-font));
  paint-order: stroke;
  stroke: var(--sim-bg-cell);
  stroke-width: 3px;
  stroke-linejoin: round;
}
.rg-origin { fill: var(--sim-bg-surface); stroke: var(--sim-label); stroke-width: 2; }

.rg-ghost-line { stroke: var(--sim-label-muted); stroke-width: 3.5; stroke-linecap: round; stroke-dasharray: 5 4; }
.rg-ghost-head { fill: var(--sim-label-muted); }
.rg-target-ring { fill: color-mix(in oklab, var(--sim-accent) 16%, transparent); stroke: var(--sim-label-muted); stroke-width: 2.5; stroke-dasharray: 4 3; }
.rg-target-ring.is-met { fill: color-mix(in oklab, var(--sim-good) 24%, transparent); stroke: var(--sim-good); stroke-dasharray: none; }

.rg-leg-a-line { stroke: var(--sim-series-1); stroke-width: 4; stroke-linecap: round; }
.rg-leg-a-head, .rg-leg-a-dot, .rg-joint-a { fill: var(--sim-series-1); }
.rg-leg-b-line { stroke: var(--sim-series-2); stroke-width: 4; stroke-linecap: round; }
.rg-leg-b-head, .rg-leg-b-dot, .rg-joint-b { fill: var(--sim-series-2); }

.rg-res-line { stroke: var(--sim-accent); stroke-width: 3.6; stroke-linecap: round; stroke-dasharray: 7 5; }
.rg-res-head, .rg-res-dot { fill: var(--sim-accent); }
.rg-res-zero { fill: none; stroke: var(--sim-accent); stroke-width: 3; stroke-dasharray: 4 3; }

.rg-res-ok-line { stroke: var(--sim-good); stroke-width: 4; stroke-linecap: round; stroke-dasharray: 7 4; }
.rg-res-ok-head, .rg-res-ok-dot { fill: var(--sim-good); }
.rg-res-ok-zero { fill: none; stroke: var(--sim-good); stroke-width: 3.5; }

.rg-readout {
  margin: 0;
  padding: 4px 8px;
  border-radius: var(--sim-radius-sm);
  background: var(--sim-bg-cell);
  border: 2px solid color-mix(in oklab, var(--sim-stroke) 60%, var(--sim-bg-surface));
  font-size: var(--sim-text-md);
  font-weight: 800;
  color: var(--sim-label);
  line-height: 1.2;
}
.rg-readout[data-tone="ok"] {
  border-color: var(--sim-good);
  background: color-mix(in oklab, var(--sim-good) 14%, var(--sim-bg-surface));
  color: var(--sim-label);
}

/* Phone 2-tab leg switcher (hidden on desktop, shown on portrait) */
.rg-ltabs {
  display: none;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 6px;
}
.rg-ltab {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  white-space: nowrap;
  padding: 4px 6px;
  font-size: var(--sim-text-sm);
}
.rg-ltab[aria-selected="true"] {
  border-color: var(--sim-accent);
  background: color-mix(in oklab, var(--sim-accent) 22%, var(--sim-bg-surface));
}

.rg-leg {
  display: flex;
  flex-direction: column;
  gap: 3px;
  padding: 4px 7px;
}
.rg-leg-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}
.rg-leg-title {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: var(--sim-text-md);
  font-weight: 800;
  color: var(--sim-label);
}
.rg-leg-val {
  font-size: var(--sim-text-md);
  font-weight: 800;
  color: var(--sim-label-muted);
  white-space: nowrap;
}
.rg-swatch {
  display: inline-block;
  width: 11px;
  height: 11px;
  border-radius: 3px;
  flex: 0 0 auto;
}
.rg-sw-1 { background: var(--sim-series-1); }
.rg-sw-2 { background: var(--sim-series-2); }

.rg-compass {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 3px;
}
.rg-chip {
  width: 100%;
  padding: 4px 2px;
  text-align: center;
  white-space: nowrap;
  font-size: var(--sim-text-md);
}
.rg-chip[aria-pressed="true"] {
  border-color: var(--sim-accent);
  background: color-mix(in oklab, var(--sim-accent) 24%, var(--sim-bg-surface));
}

.rg-slider-row {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: 7px;
}
.rg-slabel {
  font-size: var(--sim-text-md);
  font-weight: 800;
  color: var(--sim-label);
  white-space: nowrap;
}
.rg-range {
  width: 100%;
  min-width: 0;
  min-height: 28px;
  accent-color: var(--sim-accent);
}
.rg-km-pill {
  min-width: 56px;
  text-align: center;
  padding: 2px 7px;
  border-radius: var(--sim-radius-pill);
  background: var(--sim-bg-cell);
  border: 2px solid var(--sim-stroke);
  color: var(--sim-label);
  font-family: var(--sim-font-numeral, var(--sim-font));
  font-size: var(--sim-text-md);
  font-weight: 800;
  font-variant-numeric: tabular-nums;
}

.rg-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}
.rg-next {
  flex: 1 1 auto;
}
.rg-next[data-ready="1"] {
  border-color: var(--sim-accent);
  background: var(--sim-accent);
  color: var(--sim-ink-on-accent, var(--sim-bg-deep));
  box-shadow: 0 var(--sim-lift) 0 color-mix(in oklab, var(--sim-accent) 55%, var(--sim-bg-deep));
}
.rg-reset {
  flex: 0 0 auto;
  min-width: 88px;
}

/* Portrait phone layout: single column with 2-tab leg switcher (PORTRAIT_HEIGHT <= 456) */
.sim-dom-root--portrait .gm.rg-wrap {
  padding: 4px 5px;
  gap: 3px;
}
.sim-dom-root--portrait .rg-grid {
  grid-template-columns: minmax(0, 1fr);
  gap: 3px;
}
.sim-dom-root--portrait .rg-left,
.sim-dom-root--portrait .rg-right {
  gap: 3px;
}
.sim-dom-root--portrait .rg-topbar {
  padding: 3px 6px;
  gap: 4px;
}
.sim-dom-root--portrait .rg-tkick {
  display: none;
}
.sim-dom-root--portrait .rg-rpills {
  gap: 3px;
}
.sim-dom-root--portrait .rg-ttext,
.sim-dom-root--portrait .rg-rpill {
  font-size: var(--sim-text-sm);
}
.sim-dom-root--portrait .rg-rpill {
  padding: 1px 5px;
}
.sim-dom-root--portrait .rg-tick {
  font-size: 17px;
}
.sim-dom-root--portrait .rg-comp,
.sim-dom-root--portrait .rg-olab {
  font-size: 17px;
}
.sim-dom-root--portrait .rg-readout {
  padding: 3px 6px;
  font-size: var(--sim-text-sm);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.sim-dom-root--portrait .rg-ltabs {
  display: grid;
  gap: 4px;
}
.sim-dom-root--portrait .rg-leg[data-active="0"] {
  display: none;
}
.sim-dom-root--portrait .rg-leg-head {
  display: none;
}
.sim-dom-root--portrait .rg-leg {
  padding: 4px 5px;
  gap: 3px;
}
.sim-dom-root--portrait .rg-chip,
.sim-dom-root--portrait .rg-slabel,
.sim-dom-root--portrait .rg-km-pill {
  font-size: var(--sim-text-sm);
}
`;

export class ResultantGameScene extends withChallenge(DomSimulation) {
  static WIDTH = 690;
  static HEIGHT = 406;
  static PORTRAIT_WIDTH = 360;
  static PORTRAIT_HEIGHT = 452;
  static FIT = true;
  static SETTING = 'none';
  static SELF_CHECKING = true;
  static BEAT_STEP_MAP = [[{ idx: 0, dwellMs: null }]];
  static CONTROLS = [];
  static SCORING = { mode: 'accuracy' };
  static ARIA_LABEL =
    'Arrow Builder game: pick direction and 1 to 10 km length for Leg A and Leg B so their dashed resultant lands on the target pin across three rounds.';
  static OBJECTIVE = {
    prompt: {
      en: 'Build two legs (1\u201310 km each) whose head-to-tail resultant lands on each target arrow across all three rounds.',
    },
  };

  async setup() {
    this._won = [false, false, false];
    this._celebrated = [false, false, false];
    this._requestedCheck = false;
    this._activeTab = 'a';
    this._round = 0;
    this._legs = {
      a: { dir: null, len: LEN_DEFAULT },
      b: { dir: null, len: LEN_DEFAULT },
    };
    this._curA = null;
    this._curB = null;
    this._curRes = null;
    this._anim = null;
    this._animHandle = 0;
    this._portrait = false;

    await super.setup();
    this.render({
      css: CSS,
      html: `<div class="gm rg-wrap">
        <div class="rg-grid">
          <div class="rg-left">
            <div class="rg-topbar" id="rg-topbar">
              <p class="rg-ttext"><span class="rg-tkick">Target:</span><span id="rg-tlabel"></span></p>
              <div class="rg-rpills" aria-label="Round progress">
                ${ROUNDS.map((_r, i) =>
                  `<span class="rg-rpill" data-rpill="${i}" data-cur="${i === 0 ? '1' : '0'}" data-done="0"><span class="rg-rdot" aria-hidden="true"></span>R${i + 1}</span>`
                ).join('')}
              </div>
            </div>
            <div class="rg-board" id="rg-board"></div>
            <p class="rg-readout" id="rg-readout" aria-live="polite"></p>
          </div>
          <div class="rg-right">
            <div class="rg-ltabs" role="tablist" aria-label="Choose leg to edit">
              <button class="tap btn rg-ltab" type="button" role="tab" data-ltab="a" aria-selected="true"><span class="rg-swatch rg-sw-1" aria-hidden="true"></span><span data-ltab-txt="a">Leg A: 3 km</span></button>
              <button class="tap btn rg-ltab" type="button" role="tab" data-ltab="b" aria-selected="false"><span class="rg-swatch rg-sw-2" aria-hidden="true"></span><span data-ltab-txt="b">Leg B: 3 km</span></button>
            </div>
            ${legCardHtml('a', 'Leg A (first)', 1)}
            ${legCardHtml('b', 'Leg B (second)', 2)}
            <div class="rg-actions">
              <button class="tap btn rg-next" type="button" data-action="next" data-ready="0" disabled>Next round</button>
              <button class="tap btn rg-reset" type="button" data-action="reset">Reset</button>
            </div>
          </div>
        </div>
      </div>`,
    });
    applyToneInks(this.root);

    const q = (sel) => this.root?.querySelector(sel);
    const qa = (sel) => [...(this.root?.querySelectorAll?.(sel) ?? [])];
    this._topbar = q('#rg-topbar');
    this._tlabel = q('#rg-tlabel');
    this._boardEl = q('#rg-board');
    this._readout = q('#rg-readout');
    this._rpills = qa('[data-rpill]');
    this._ltabs = qa('[data-ltab]');
    this._legCards = { a: q('[data-leg-card="a"]'), b: q('[data-leg-card="b"]') };
    this._dirBtns = qa('[data-dir-btn]');
    this._ranges = { a: q('#rg-len-a'), b: q('#rg-len-b') };
    this._kmPills = { a: q('[data-km="a"]'), b: q('[data-km="b"]') };
    this._legSums = { a: q('[data-leg-sum="a"]'), b: q('[data-leg-sum="b"]') };
    this._ltabTxts = { a: q('[data-ltab-txt="a"]'), b: q('[data-ltab-txt="b"]') };
    this._nextBtn = q('[data-action="next"]');
    this._resetBtn = q('[data-action="reset"]');

    for (const tab of this._ltabs) {
      tab.addEventListener('click', () => this._selectLegTab(tab.dataset.ltab));
    }
    for (const btn of this._dirBtns) {
      btn.addEventListener('click', () => {
        const [key, dir] = String(btn.dataset.dirBtn).split(':');
        this._setDir(key, dir);
      });
    }
    for (const key of ['a', 'b']) {
      this._ranges[key]?.addEventListener('input', () => {
        this._setLen(key, Number(this._ranges[key].value));
      });
    }
    this._nextBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      this._nextRound();
    });
    this._resetBtn?.addEventListener('click', () => this.resetChallenge());

    if (typeof ResizeObserver !== 'undefined') {
      this._ro = new ResizeObserver(() => this._onResize());
      this._ro.observe(this.root);
    }

    this._portrait = !!this.root?.classList.contains('sim-dom-root--portrait');
    this._syncAll(true);
  }

  refreshTheme() {
    super.refreshTheme?.();
    if (this.root) applyToneInks(this.root);
  }

  _selectLegTab(key) {
    if (key !== 'a' && key !== 'b') return;
    this._activeTab = key;
    this._ltabs?.forEach((el) => el.setAttribute('aria-selected', String(el.dataset.ltab === key)));
    for (const k of ['a', 'b']) {
      if (this._legCards?.[k]) this._legCards[k].dataset.active = k === key ? '1' : '0';
    }
  }

  _setDir(key, dir) {
    if (!this._legs[key] || !DIRS.includes(dir)) return;
    if (this._legs[key].dir === dir) return;
    this._legs[key].dir = dir;
    this._syncAll(false, key);
  }

  _setLen(key, raw) {
    if (!this._legs[key]) return;
    const len = clamp(Math.round(Number(raw) || LEN_MIN), LEN_MIN, LEN_MAX);
    if (this._legs[key].len === len) return;
    this._legs[key].len = len;
    this._syncAll(false, key);
  }

  _nextRound() {
    if (this._round >= ROUNDS.length - 1) return;
    if (!this._won[this._round] && !this._metLive()) return;
    this._deal(this._round + 1);
    this._syncAll(true);
  }

  _deal(idx) {
    this._round = clamp(idx, 0, ROUNDS.length - 1);
    this._legs = {
      a: { dir: null, len: LEN_DEFAULT },
      b: { dir: null, len: LEN_DEFAULT },
    };
    this._selectLegTab('a');
  }

  _targetVecs() {
    const a = vecKm(this._legs.a.len, this._legs.a.dir);
    const b = vecKm(this._legs.b.len, this._legs.b.dir);
    const res = a && b ? { x: a.x + b.x, y: a.y + b.y } : null;
    return { a, b, res };
  }

  _metLive() {
    const rnd = ROUNDS[this._round];
    const { a, b, res } = this._targetVecs();
    if (!a || !b || !res) return false;
    if (this._legs.a.len < LEN_MIN || this._legs.b.len < LEN_MIN) return false;
    return Math.hypot(res.x - rnd.tx, res.y - rnd.ty) <= TOL_KM;
  }

  celebrate(roundIdx = this._round) {
    if (this._celebrated[roundIdx] || !this._boardEl) return;
    this._celebrated[roundIdx] = true;
    burst(this._boardEl, 18, { el: this._topbar, key: `round-${roundIdx}` });
  }

  _syncAll(instant = false, changedKey = null) {
    if (!this.root) return;
    this._portrait = !!this.root.classList.contains('sim-dom-root--portrait');
    const rnd = ROUNDS[this._round];
    const { a, b, res } = this._targetVecs();
    const met = this._metLive();

    if (met && !this._won[this._round]) {
      this._won[this._round] = true;
      this.celebrate(this._round);
      if (this._round === ROUNDS.length - 1 && this._won.every(Boolean) && !this._requestedCheck) {
        this._requestedCheck = true;
        this.requestCheck?.();
      }
    }

    if (this._tlabel) {
      this._tlabel.textContent = this._portrait ? rnd.shortLabel : rnd.label;
    }
    this._topbar?.classList.toggle('is-met', met);

    this._rpills?.forEach((pill, i) => {
      pill.dataset.cur = i === this._round ? '1' : '0';
      pill.dataset.done = this._won[i] ? '1' : '0';
    });

    for (const key of ['a', 'b']) {
      const leg = this._legs[key];
      const tag = key.toUpperCase();
      if (this._ranges?.[key]) this._ranges[key].value = String(leg.len);
      if (this._kmPills?.[key]) this._kmPills[key].textContent = `${leg.len} km`;
      const sumTxt = leg.dir ? `${leg.len} km ${leg.dir}` : `${leg.len} km`;
      if (this._legSums?.[key]) this._legSums[key].textContent = sumTxt;
      if (this._ltabTxts?.[key]) this._ltabTxts[key].textContent = `Leg ${tag}: ${sumTxt}`;
    }
    this._dirBtns?.forEach((btn) => {
      const [key, dir] = String(btn.dataset.dirBtn).split(':');
      btn.setAttribute('aria-pressed', String(this._legs[key]?.dir === dir));
    });

    if (this._readout) {
      if (!a && !b) {
        this._readout.textContent = 'Pick Leg A and Leg B directions.';
        this._readout.dataset.tone = '';
      } else if (!a || !b) {
        this._readout.textContent = !a ? 'Now pick Leg A direction.' : 'Now pick Leg B direction.';
        this._readout.dataset.tone = '';
      } else {
        const mag = Math.hypot(res.x, res.y);
        const desc = mag < 0.05 ? '0.0 km (at O)' : `${mag.toFixed(1)} km, ${fmtHeading(res.x, res.y)}`;
        this._readout.textContent = met ? `Resultant: ${desc} \u2014 Met!` : `Resultant: ${desc}`;
        this._readout.dataset.tone = met ? 'ok' : '';
      }
    }

    if (this._nextBtn) {
      const allDone = this._won.every(Boolean);
      const isLast = this._round >= ROUNDS.length - 1;
      const canAdvance = !isLast && (met || this._won[this._round]);
      this._nextBtn.textContent = allDone ? 'All 3 cleared' : isLast ? 'Final round' : 'Next round';
      this._nextBtn.disabled = !canAdvance;
      this._nextBtn.dataset.ready = canAdvance ? '1' : '0';
    }

    this._animateVectorsTo(a, b, res, met, instant, changedKey);
  }

  _animateVectorsTo(toA, toB, toRes, met, instant, changedKey) {
    const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (instant || reduce || typeof requestAnimationFrame !== 'function') {
      this._stopAnim();
      this._curA = toA ? { ...toA } : null;
      this._curB = toB ? { ...toB } : null;
      this._curRes = toRes ? { ...toRes } : null;
      this._paintBoard(met);
      return;
    }

    // Grow newly-set/changed legs smoothly from 0 -> target; keep unchanged leg steady
    const fromA = changedKey === 'a' || !this._curA ? { x: 0, y: 0 } : { ...this._curA };
    const fromB = changedKey === 'b' || !this._curB ? { x: 0, y: 0 } : { ...this._curB };
    const fromRes = { x: 0, y: 0 };

    this._stopAnim();
    this._anim = {
      t0: null,
      fromA,
      toA: toA ? { ...toA } : null,
      fromB,
      toB: toB ? { ...toB } : null,
      fromRes,
      toRes: toRes ? { ...toRes } : null,
      met,
    };
    const tick = (ts) => {
      this._animHandle = 0;
      const an = this._anim;
      if (!an || !this.root) return;
      if (an.t0 === null) an.t0 = ts;
      const u = clamp((ts - an.t0) / ANIM_MS, 0, 1);

      // Staggered leg-by-leg build: A (0..0.48), B (0.24..0.76), Resultant (0.52..1.0)
      const kA = easeOutCubic(clamp(u / 0.48, 0, 1));
      const kB = easeOutCubic(clamp((u - 0.24) / 0.52, 0, 1));
      const kR = easeOutCubic(clamp((u - 0.52) / 0.48, 0, 1));

      this._curA = an.toA
        ? { x: an.fromA.x + (an.toA.x - an.fromA.x) * kA, y: an.fromA.y + (an.toA.y - an.fromA.y) * kA }
        : null;
      this._curB = an.toB
        ? { x: an.fromB.x + (an.toB.x - an.fromB.x) * kB, y: an.fromB.y + (an.toB.y - an.fromB.y) * kB }
        : null;
      this._curRes = an.toRes && u >= 0.52
        ? { x: an.fromRes.x + (an.toRes.x - an.fromRes.x) * kR, y: an.fromRes.y + (an.toRes.y - an.fromRes.y) * kR }
        : null;

      this._paintBoard(u >= 1 ? an.met : false);
      if (u < 1) {
        this._animHandle = requestAnimationFrame(tick);
      } else {
        this._anim = null;
      }
    };
    this._animHandle = requestAnimationFrame(tick);
  }

  _stopAnim() {
    if (this._animHandle && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(this._animHandle);
    }
    this._animHandle = 0;
    this._anim = null;
  }

  busy() {
    return this._animHandle !== 0;
  }

  _paintBoard(met) {
    if (!this._boardEl) return;
    const rnd = ROUNDS[this._round];
    const box = this._portrait ? PORT_SVG : LAND_SVG;
    this._boardEl.innerHTML = renderBoardSvg(rnd, this._curA, this._curB, this._curRes, met, box);
  }

  _onResize() {
    if (!this.root) return;
    const isPort = this.root.classList.contains('sim-dom-root--portrait');
    if (isPort !== this._portrait) {
      this._portrait = isPort;
      this._syncAll(true);
    }
  }

  checkObjective() {
    if (!this._won.every(Boolean)) return null;
    return { ok: true };
  }

  resetChallenge() {
    super.resetChallenge();
    this._stopAnim();
    this._won = [false, false, false];
    this._celebrated = [false, false, false];
    this._requestedCheck = false;
    this._deal(0);
    this._syncAll(true);
  }

  testState() {
    return {
      round: this._round,
      legs: { a: { ...this._legs.a }, b: { ...this._legs.b } },
      met: this._metLive(),
      wonCount: this._won.filter(Boolean).length,
      nextOn: this._round < ROUNDS.length - 1 && (this._metLive() || this._won[this._round]),
      solved: !!this.solved,
      activeTab: this._activeTab,
    };
  }

  destroy() {
    this._stopAnim();
    if (this._ro) {
      this._ro.disconnect();
      this._ro = null;
    }
    super.destroy();
  }
}
