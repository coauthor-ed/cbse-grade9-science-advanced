import { DomSimulation } from 'simulations/base/DomSimulation.js';
import { clamp01, lerp } from 'simulations/base/kit/SimLook.js';
import { microscopeSvg } from '../shared/OpticsKit.js';

/**
 * MicroscopePartsScene - interactive cutaway of a compound light microscope (L02 s02 & q-l02-c01).
 * Uses OpticsKit.microscopeSvg with glowing lamp drawn in front of the base, animated
 * lamp -> condenser -> diaphragm -> stage -> objective -> tube -> eyepiece beam (0.8 s),
 * rotating nosepiece (4x / 10x / 40x over 0.5 s), and diaphragm blades narrowing the light
 * cone and cutting stray glare (0.5 s).
 * In role: "setup" (q-l02-c01 Teach Quill), renders a clean unlabeled cutaway without spoilers.
 */
const W = 520;
const H = 430;
const PW = 380;
const PH = 540;

const dk = (col, k) => 'hsl(from ' + col + ' h s calc(l * ' + (1 - k) + '))';
const lt = (col, k) => 'hsl(from ' + col + ' h s calc(l + (100 - l) * ' + k + '))';
const al = (col, a) => 'hsl(from ' + col + ' h s l / ' + a + ')';

const PARTS = [
  { id: 'eyepiece', label: 'Eyepiece (ocular lens)', badge: "Eyepiece (ocular lens) — magnifies the objective's real image" },
  { id: 'real-img', label: 'Real image', badge: 'Real image — upside-down picture formed inside the tube where rays cross' },
  { id: 'tube', label: 'Body tube', badge: 'Body tube — holds the objective and ocular lens the right distance apart' },
  { id: 'nosepiece', label: 'Revolving nosepiece', badge: 'Revolving nosepiece — rotates to click 4×, 10×, or 40× objectives into line' },
  { id: 'objective', label: 'Objective lens', badge: 'Objective lens — forms the first magnified real image inside the tube' },
  { id: 'stage', label: 'Stage and clips', badge: 'Stage and clips — holds the glass slide flat inside the beam' },
  { id: 'diaphragm', label: 'Diaphragm', badge: 'Diaphragm — narrows the light cone to cut stray glare' },
  { id: 'condenser', label: 'Condenser', badge: 'Condenser — gathers lamp rays into a focused cone onto the slide' },
  { id: 'lamp', label: 'Lamp', badge: 'Lamp — shines steady light upward from the base' },
  { id: 'knobs', label: 'Focus knobs', badge: 'Coarse and fine knobs — move the tube or stage to sharpen the view' },
  { id: 'arm', label: 'Arm', badge: 'Arm — steady curved frame carrying the upper optics' },
  { id: 'base', label: 'Base', badge: 'Base — steadies the microscope on the bench and houses the lamp' },
];

const PART_MAP = Object.fromEntries(PARTS.map((p) => [p.id, p]));

const POWERS = [
  { id: 0, label: '4×', mag: 4, len: 22, ring: 'var(--sim-series-6)', cellScale: 0.56, brightBase: 100 },
  { id: 1, label: '10×', mag: 10, len: 32, ring: 'var(--sim-series-2)', cellScale: 0.92, brightBase: 76 },
  { id: 2, label: '40×', mag: 40, len: 42, ring: 'var(--sim-series-1)', cellScale: 1.48, brightBase: 48 },
];

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
];

const easeOut = (t) => 1 - Math.pow(1 - clamp01(t), 3);

function brightLabel(pct) {
  if (pct >= 80) return 'Bright';
  if (pct >= 48) return 'Medium';
  if (pct > 0) return 'Dim';
  return 'Dark';
}

function coneLabel(dia) {
  if (dia >= 75) return 'Wide cone';
  if (dia >= 42) return 'Mid cone';
  if (dia > 0) return 'Narrow cone';
  return 'Closed';
}

const CSS = `
.msp {
  display: flex;
  flex-direction: column;
  gap: var(--sim-space-2);
  padding: var(--sim-space-2);
}
.msp-grid {
  display: grid;
  grid-template-columns: 220px minmax(0, 1fr);
  grid-template-areas:
    "cut field"
    "cut ctl";
  gap: var(--sim-space-2);
  align-items: stretch;
}
.msp-cutaway {
  grid-area: cut;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: var(--sim-space-2);
  gap: var(--sim-space-1);
}
.msp-field-card {
  grid-area: field;
}
.msp-ctl-card {
  grid-area: ctl;
}
.msp-svg-host {
  width: 100%;
  display: flex;
  justify-content: center;
  align-items: center;
}
.msp-svg-host svg {
  display: block;
  width: 100%;
  max-width: 204px;
  height: auto;
  overflow: visible;
}
.msp-hit {
  cursor: pointer;
}
.msp-hit:hover .msp-hit-ring {
  stroke-opacity: 0.72;
}
.msp-hit-ring {
  fill: transparent;
  stroke: var(--sim-accent);
  stroke-width: 2;
  stroke-dasharray: 4 3;
  stroke-opacity: 0;
  transition: stroke-opacity 0.16s ease;
}
.msp-hit.is-lit .msp-hit-ring {
  stroke-opacity: 0.95;
  stroke-dasharray: none;
  stroke-width: 2.6;
}
.msp-right {
  display: flex;
  flex-direction: column;
  gap: var(--sim-space-2);
  min-width: 0;
}
.msp-card-tight {
  padding: var(--sim-space-2);
  gap: var(--sim-space-2);
}
.msp-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--sim-space-1);
  flex-wrap: wrap;
}
.msp-sub {
  margin: 0;
  font: 800 var(--sim-text-sm)/1.2 var(--sim-font);
  color: var(--sim-label);
}
.msp-tags {
  display: flex;
  gap: var(--sim-space-1);
  flex-wrap: wrap;
}
.msp-tags .sim-tag {
  padding: 2px 8px;
  font-size: var(--sim-text-sm);
  line-height: 1.2;
}
.msp-field-box {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--sim-space-2);
}
.msp-field-box svg {
  display: block;
  width: 112px;
  height: 112px;
  flex: none;
}
.msp-field-meta {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}
.msp-stat {
  margin: 0;
  font: 700 var(--sim-text-sm)/1.25 var(--sim-font);
  color: var(--sim-label);
}
.msp-muted {
  margin: 0;
  font: 600 var(--sim-text-sm)/1.25 var(--sim-font);
  color: var(--sim-label-muted);
}
.msp-ctl-row {
  display: flex;
  align-items: center;
  gap: var(--sim-space-1);
  flex-wrap: wrap;
}
.msp-btn {
  font: 800 var(--sim-text-sm)/1.1 var(--sim-font);
  color: var(--sim-label);
  background: var(--sim-bg-deep);
  border: var(--sim-border);
  border-radius: var(--sim-radius-pill);
  padding: 7px 11px;
  min-height: 36px;
  cursor: pointer;
}
.msp-btn:hover {
  background: var(--sim-surface-raised, var(--sim-bg-surface));
}
.msp-btn[aria-pressed="true"] {
  border-color: var(--sim-accent);
  background: color-mix(in srgb, var(--sim-accent) 20%, var(--sim-bg-surface));
  color: var(--sim-label);
  box-shadow: 0 2px 0 var(--sim-accent);
}
.msp-chain {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--sim-space-2);
  flex-wrap: wrap;
}
.msp-chain-txt {
  margin: 0;
  font: 800 var(--sim-text-sm)/1.25 var(--sim-font);
  color: var(--sim-label);
}
.msp-range-wrap {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.msp-range-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: var(--sim-space-2);
}
.msp-range-wrap input[type="range"] {
  width: 100%;
  margin: 2px 0;
  accent-color: var(--sim-accent);
}
.msp-family-line {
  margin: 0;
  font: 700 var(--sim-text-sm)/1.25 var(--sim-font);
  color: var(--sim-label-muted);
}
.msp-badge {
  padding: var(--sim-space-2) var(--sim-space-3);
  border-color: var(--sim-accent);
  min-height: 44px;
  justify-content: center;
}
.msp-badge p {
  margin: 0;
  font: 700 var(--sim-text-sm)/1.3 var(--sim-font);
  color: var(--sim-label);
}
.msp-setup {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--sim-space-2);
  padding: var(--sim-space-3);
}
.msp-setup svg {
  display: block;
  width: 100%;
  max-width: 224px;
  height: auto;
}
.sim-dom-root--portrait .msp-grid {
  grid-template-columns: 152px minmax(0, 1fr);
  grid-template-areas:
    "cut field"
    "ctl ctl";
}
.sim-dom-root--portrait .msp-svg-host svg {
  max-width: 136px;
}
.sim-dom-root--portrait .msp-field-box {
  flex-direction: column;
  gap: var(--sim-space-1);
  text-align: center;
}
.sim-dom-root--portrait .msp-field-box svg {
  width: 90px;
  height: 90px;
}
.sim-dom-root--portrait .msp-btn {
  min-height: 40px;
  padding: 7px 12px;
}
`;

const HTML = `<div class="msp" data-slot="wrap">
  <div class="msp-grid">
    <section class="sim-card msp-cutaway" aria-label="Interactive compound microscope cutaway">
      <div class="msp-svg-host" data-slot="art"></div>
    </section>
    <section class="sim-card msp-card-tight msp-field-card" aria-label="Eyepiece field view">
      <div class="msp-head">
        <p class="msp-sub">Eyepiece view</p>
        <div class="msp-tags">
          <span class="sim-tag" data-slot="ptag">10×</span>
          <span class="sim-tag sim-tag--accent" data-slot="btag">Medium</span>
        </div>
      </div>
      <div class="msp-field-box">
        <div data-slot="field"></div>
        <div class="msp-field-meta">
          <p class="msp-stat" data-slot="coneStat">Wide cone</p>
          <p class="msp-muted" data-slot="edgeStat">Stray glare softens rim</p>
        </div>
      </div>
    </section>
    <section class="sim-card msp-card-tight msp-ctl-card" data-slot="ctlCard" aria-label="Microscope controls">
      <div class="msp-chain" data-slot="b0Ctl">
        <p class="msp-chain-txt">Objective → real image → eyepiece</p>
        <button type="button" class="msp-btn" data-act="replay">Replay beam</button>
      </div>
      <div data-slot="b1Ctl" hidden>
        <div class="msp-head">
          <p class="msp-sub">Nosepiece</p>
          <button type="button" class="msp-btn" data-act="replay">Replay</button>
        </div>
        <div class="msp-ctl-row" data-slot="powRow">
          <button type="button" class="msp-btn" data-act="power" data-power="0" aria-pressed="false">4×</button>
          <button type="button" class="msp-btn" data-act="power" data-power="1" aria-pressed="true">10×</button>
          <button type="button" class="msp-btn" data-act="power" data-power="2" aria-pressed="false">40×</button>
        </div>
      </div>
      <div class="msp-range-wrap" data-slot="b2Ctl" hidden>
        <div class="msp-range-top">
          <p class="msp-sub">Diaphragm</p>
          <span class="msp-muted" data-slot="diaVal">30%</span>
        </div>
        <div class="msp-ctl-row" data-slot="diaPresets">
          <button type="button" class="msp-btn" data-act="dia-preset" data-val="100" aria-pressed="false">Open</button>
          <button type="button" class="msp-btn" data-act="dia-preset" data-val="55" aria-pressed="false">Mid</button>
          <button type="button" class="msp-btn" data-act="dia-preset" data-val="30" aria-pressed="true">Narrow</button>
        </div>
        <input id="msp-dia-range" type="range" min="0" max="100" step="5" value="30" aria-label="Diaphragm opening" data-act="dia">
        <p class="msp-family-line">Simple: 1 lens · Compound: 2 lens stages</p>
      </div>
    </section>
  </div>
  <div class="sim-card msp-badge" data-slot="badgeCard">
    <p data-slot="badge">Tap any part on the cutaway to inspect its job.</p>
  </div>
</div>`;

const SETUP_HTML = `<div class="msp">
  <section class="sim-card msp-setup" aria-label="Unlabeled compound light microscope cutaway">
    <div data-slot="setupArt"></div>
    <p class="msp-muted">Compound light microscope cutaway</p>
  </section>
</div>`;

function buildDynamicBarrels(activeIdx, rotOffsetDeg, lit) {
  const body = 'color-mix(in srgb, var(--sim-bg-surface) 62%, var(--sim-waste))';
  const dark = dk('var(--sim-waste)', 0.35);
  const annot = 'var(--sim-annot)';
  const strokeObj = lit === 'objective' ? annot : dk(body, 0.45);
  const swObj = lit === 'objective' ? 3.4 : 2;
  const hiObj = lit === 'objective' ? ` style="filter:drop-shadow(0 0 6px ${annot})"` : '';

  const sideSlots = [-34, 34];
  let si = 0;
  let barrels = '';
  for (let i = 0; i < POWERS.length; i++) {
    if (i === activeIdx) continue;
    const p = POWERS[i];
    const ang = sideSlots[si++] + rotOffsetDeg;
    barrels += `<g transform="translate(92,112) rotate(${ang.toFixed(1)})">`
      + `<rect x="-6" y="0" width="12" height="${p.len}" rx="3" style="fill:${dk(body, 0.14)};stroke:${dk(body, 0.45)};stroke-width:1.8"/>`
      + `<rect x="-5" y="${p.len - 10}" width="10" height="4" style="fill:${p.ring}"/>`
      + `<rect x="-4.5" y="${p.len - 4}" width="9" height="4.5" rx="1.5" style="fill:${dark}"/>`
      + `</g>`;
  }
  const act = POWERS[activeIdx];
  barrels += `<g transform="translate(92,112) rotate(${rotOffsetDeg.toFixed(1)})">`
    + `<rect x="-7" y="0" width="14" height="${act.len}" rx="3" style="fill:${body};stroke:${strokeObj};stroke-width:${swObj}"/>`
    + `<rect x="-6" y="${act.len - 12}" width="12" height="4.5" style="fill:${act.ring}"/>`
    + `<rect x="-5" y="${act.len - 5}" width="10" height="6" rx="2" style="fill:${dark}"/>`
    + `</g>`;
  return `<g data-narr="objective"${hiObj}>${barrels}</g>`;
}

function buildCutawaySvg({ lit, beamP, activeIdx, rotDeg, diaCur, step }) {
  const baseSvg = microscopeSvg({
    width: 204,
    height: 268,
    focusId: lit === 'knobs' ? 'coarse' : lit,
    showBeam: false,
  });

  // Replace static objective barrels with rotating active barrel group from OpticsKit coordinates
  const objRe = /<g data-narr="objective"[\s\S]*?<\/g>\s*(?=<g data-narr="nosepiece")/;
  let svg = baseSvg.replace(objRe, buildDynamicBarrels(activeIdx, rotDeg, lit));

  // Ensure lamp glow renders in front of base
  const lampCol = 'var(--sim-gold)';
  const realCol = 'var(--sim-series-3)';
  const dark = dk('var(--sim-waste)', 0.35);
  const open = clamp01(diaCur / 100);

  // Dynamic light cone width pinched at diaphragm (y=188) and at slide (y=162)
  const coneBaseW = 10;
  const coneDiaW = lerp(1.5, 13, open);
  const coneStageW = lerp(2.0, 9.5, open);
  const coneOp = (0.12 + 0.24 * open * clamp01(beamP * 2.4)).toFixed(2);

  // Blade gap inside diaphragm at y=188
  const bladeLeftX = (92 - coneDiaW).toFixed(1);
  const bladeRightX = (92 + coneDiaW).toFixed(1);

  // Beam sweep lamp (92,218) -> condenser (92,188) -> stage (92,162) -> objective (92,112) -> tube (82,50) -> eyepiece (56,12)
  const totalBeamLen = 228;
  const dashOff = Math.round(totalBeamLen * (1 - clamp01(beamP)));
  const beamW = (2.6 + 1.8 * open).toFixed(1);
  const showRealImg = beamP > 0.62 || step === 0 || lit === 'real-img';
  const realOp = showRealImg ? clamp01((beamP - 0.55) / 0.35 || (step === 0 ? 1 : 0.9)).toFixed(2) : '0';

  const hit = (id, shape, narrAttr = false) => {
    const cls = `msp-hit${lit === id ? ' is-lit' : ''}`;
    const na = narrAttr ? ` data-narr="${id}"` : '';
    return `<g class="${cls}" data-act="part" data-part="${id}"${na}>${shape}</g>`;
  };

  const overlay = ''
    // Lamp glow halo in front of base
    + `<ellipse cx="92" cy="218" rx="14" ry="6" style="fill:${al(lampCol, (0.38 * clamp01(beamP * 2 + 0.3)).toFixed(2))};pointer-events:none"/>`
    // Dynamic lamp -> condenser -> diaphragm -> stage cone
    + (beamP > 0.02 && open > 0.02
      ? `<polygon points="${(92 - coneBaseW).toFixed(1)},218 ${bladeLeftX},188 ${(92 - coneStageW).toFixed(1)},162 ${(92 + coneStageW).toFixed(1)},162 ${bladeRightX},188 ${(92 + coneBaseW).toFixed(1)},218" style="fill:${al(lampCol, coneOp)};pointer-events:none"/>`
      : '')
    // Visible closing diaphragm blades under condenser
    + `<g style="pointer-events:none">`
    + `<rect x="76" y="185" width="${Math.max(1, Number(bladeLeftX) - 76).toFixed(1)}" height="5.5" rx="2" style="fill:${dark};stroke:${dk(dark, 0.45)};stroke-width:1.2"/>`
    + `<rect x="${bladeRightX}" y="185" width="${Math.max(1, 108 - Number(bladeRightX)).toFixed(1)}" height="5.5" rx="2" style="fill:${dark};stroke:${dk(dark, 0.45)};stroke-width:1.2"/>`
    + `</g>`
    // Animated lamp-to-eyepiece optical ray path
    + (beamP > 0.01 && open > 0.01
      ? `<path d="M92 218 L92 188 L92 162 L92 112 L82 50 L56 12" style="fill:none;stroke:${lampCol};stroke-width:${beamW};stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:${totalBeamLen};stroke-dashoffset:${dashOff};filter:drop-shadow(0 0 4px ${lampCol});pointer-events:none"/>`
      : '')
    // Real-image focus marker inside body tube (inverted emerald arrow + focus ring)
    + `<g data-narr="real-img" opacity="${realOp}" style="pointer-events:none">`
    + `<circle cx="90" cy="74" r="${lit === 'real-img' || step === 0 ? 11 : 8.5}" style="fill:${al(realCol, 0.22)};stroke:${realCol};stroke-width:2.2;stroke-dasharray:3 2"/>`
    + `<line x1="90" y1="67" x2="90" y2="80" style="stroke:${realCol};stroke-width:2.6;stroke-linecap:round"/>`
    + `<polygon points="90,82 86,76 94,76" style="fill:${realCol}"/>`
    + `</g>`
    // Transparent clickable hit zones for every microscope part (completely disjoint, zero overlap)
    + hit('eyepiece', '<rect class="msp-hit-ring" x="42" y="2" width="52" height="39" rx="10"/>')
    + hit('tube', '<rect class="msp-hit-ring" x="68" y="42" width="48" height="17" rx="7"/>')
    + hit('real-img', '<circle class="msp-hit-ring" cx="90" cy="74" r="14"/>')
    + hit('nosepiece', '<rect class="msp-hit-ring" x="64" y="92" width="56" height="21" rx="8"/>')
    + hit('objective', '<rect class="msp-hit-ring" x="66" y="114" width="52" height="41" rx="8"/>')
    + hit('stage', '<rect class="msp-hit-ring" x="42" y="156" width="100" height="23" rx="6"/>')
    + hit('condenser', '<rect class="msp-hit-ring" x="68" y="180" width="36" height="22" rx="6"/>')
    + hit('diaphragm', '<rect class="msp-hit-ring" x="105" y="180" width="34" height="22" rx="6"/>')
    + hit('lamp', '<rect class="msp-hit-ring" x="72" y="210" width="40" height="38" rx="8"/>')
    + hit('knobs', '<circle class="msp-hit-ring" cx="156" cy="218" r="24"/>', true)
    + hit('arm', '<rect class="msp-hit-ring" x="144" y="88" width="40" height="104" rx="14"/>')
    + hit('base', '<rect class="msp-hit-ring" x="34" y="250" width="162" height="36" rx="10"/>');

  return svg.replace('</svg>', overlay + '</svg>');
}

function buildFieldSvg({ scale, dia, brightPct, uid }) {
  const open = clamp01(dia / 100);
  const darkRim = dk('var(--sim-waste)', 0.48);
  const fieldLit = (0.08 + 0.72 * (brightPct / 100)).toFixed(2);
  const cellStrokeOp = (0.36 + 0.56 * (1 - open * 0.72)).toFixed(2);
  const glareOp = (0.58 * open * (brightPct / 100)).toFixed(2);
  const cellCol = 'var(--sim-series-3)';
  const nucCol = 'var(--sim-series-1)';

  // Small iris-blade ring preview in bottom-right corner
  const irisR = lerp(2.2, 9.5, open).toFixed(1);

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" role="img" aria-label="Eyepiece field view">`
    + `<defs><clipPath id="msp-fov-${uid}"><circle cx="60" cy="60" r="52"/></clipPath></defs>`
    + `<circle cx="60" cy="60" r="56" style="fill:${darkRim};stroke:${dk(darkRim, 0.35)};stroke-width:2.5"/>`
    + `<circle cx="60" cy="60" r="52" style="fill:var(--sim-bg-deep)"/>`
    + `<circle cx="60" cy="60" r="52" style="fill:${lt('var(--sim-gold)', 0.72)};opacity:${fieldLit}"/>`
    + `<g clip-path="url(#msp-fov-${uid})">`
    + `<g transform="translate(60,60) scale(${scale.toFixed(2)})">`
    // Stray glare scatter halo around cell when diaphragm is wide open
    + `<rect x="-26" y="-20" width="52" height="40" rx="11" style="fill:none;stroke:${lt('var(--sim-gold)', 0.78)};stroke-width:11;opacity:${glareOp}"/>`
    // Schematic plant cell wall + nucleus
    + `<rect x="-26" y="-20" width="52" height="40" rx="11" style="fill:${al(cellCol, 0.22)};stroke:${dk(cellCol, 0.22)};stroke-width:3;opacity:${cellStrokeOp}"/>`
    + `<ellipse cx="-6" cy="-3" rx="8" ry="6.5" style="fill:${al(nucCol, 0.55)};stroke:${dk(nucCol, 0.25)};stroke-width:2;opacity:${cellStrokeOp}"/>`
    + `<ellipse cx="10" cy="5" rx="9" ry="6" style="fill:${al(cellCol, 0.16)};stroke:${dk(cellCol, 0.18)};stroke-width:1.4;opacity:${cellStrokeOp}"/>`
    + `</g>`
    + (brightPct === 0 ? `<circle cx="60" cy="60" r="52" style="fill:var(--sim-bg-deep);opacity:0.95"/>` : '')
    + `</g>`
    + `<circle cx="60" cy="60" r="52" style="fill:none;stroke:${dk(darkRim, 0.45)};stroke-width:2.6"/>`
    // Mini diaphragm aperture icon
    + `<g transform="translate(100,100)">`
    + `<circle cx="0" cy="0" r="14" style="fill:var(--sim-bg-surface);stroke:${darkRim};stroke-width:2"/>`
    + `<circle cx="0" cy="0" r="10.5" style="fill:${darkRim}"/>`
    + `<circle cx="0" cy="0" r="${irisR}" style="fill:var(--sim-gold)"/>`
    + `</g>`
    + `</svg>`;
}

export class MicroscopePartsScene extends DomSimulation {
  static WIDTH = W;
  static HEIGHT = H;
  static PORTRAIT_WIDTH = PW;
  static PORTRAIT_HEIGHT = PH;
  static FIT = true;
  static CONTINUOUS = false;
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL = 'Interactive compound microscope cutaway with animated light beam, rotating 4x/10x/40x nosepiece, diaphragm cone control, and clickable parts.';
  static CONTROLS = [];

  _isSetup() {
    const cfg = this.config || {};
    return cfg.hostRole === 'setup' || cfg.role === 'setup' || this.hostRole === 'setup';
  }

  _reduced() {
    return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  async setup() {
    await super.setup();
    this._uid = Math.floor(Math.random() * 1e6);
    this._lit = null;
    this._objIdx = 1;
    this._rotFrom = 0;
    this._rotT = 1;
    this._scaleFrom = POWERS[1].cellScale;
    this._scaleCur = POWERS[1].cellScale;
    this._brightFrom = POWERS[1].brightBase;
    this._brightCur = POWERS[1].brightBase;
    this._diaTarget = 100;
    this._diaFrom = 100;
    this._diaCur = 100;
    this._diaT = 1;
    this._beamP = 1;
    this._beamAnim = false;

    if (this._isSetup()) {
      this.render({ css: CSS, html: SETUP_HTML });
      const host = this.root.querySelector('[data-slot="setupArt"]');
      if (host) host.innerHTML = microscopeSvg({ width: 210, height: 276, showBeam: false });
      this.relayout();
      return;
    }

    this.render({ css: CSS, html: HTML });
    this._slot = (name) => this.root?.querySelector(`[data-slot="${name}"]`);

    this.root.addEventListener('click', (e) => {
      const el = e.target.closest?.('[data-act]');
      if (!el || el.disabled) return;
      const act = el.dataset.act;
      if (act === 'part') {
        const id = el.dataset.part;
        this._lit = id;
        this._paintAll();
      } else if (act === 'replay') {
        this._startBeam();
      } else if (act === 'power') {
        const nextIdx = Number(el.dataset.power);
        if (Number.isInteger(nextIdx) && nextIdx >= 0 && nextIdx < POWERS.length) {
          this._setPower(nextIdx, true);
        }
      } else if (act === 'dia-preset') {
        const val = Number(el.dataset.val);
        if (Number.isFinite(val)) this._setDia(val, true);
      }
    });

    this.root.addEventListener('input', (e) => {
      const t = e.target;
      if (t?.dataset?.act !== 'dia') return;
      this._setDia(Number(t.value), false);
    });

    this.onStep(this.stepIndex ?? 0);
  }

  onStep(sIdx) {
    if (this._isSetup()) return;
    const reduced = this._reduced();
    this._lit = null;

    if (sIdx === 0) {
      this._objIdx = 1;
      this._rotFrom = 0;
      this._rotT = 1;
      this._scaleFrom = POWERS[1].cellScale;
      this._scaleCur = POWERS[1].cellScale;
      this._brightFrom = POWERS[1].brightBase;
      this._brightCur = POWERS[1].brightBase;
      this._diaTarget = 100;
      this._diaFrom = 100;
      this._diaCur = 100;
      this._diaT = 1;
      this._beamP = reduced ? 1 : 0;
      this._beamAnim = !reduced;
      if (!reduced) this.animateFor(950);
    } else if (sIdx === 1) {
      this._beamP = 1;
      this._beamAnim = false;
      this._diaTarget = 100;
      this._diaFrom = 100;
      this._diaCur = 100;
      this._diaT = 1;
      // Smooth 0.5 s nosepiece click from 4x -> 10x on beat land
      this._objIdx = 1;
      this._rotFrom = reduced ? 0 : -34;
      this._rotT = reduced ? 1 : 0;
      this._scaleFrom = reduced ? POWERS[1].cellScale : POWERS[0].cellScale;
      this._scaleCur = this._scaleFrom;
      this._brightFrom = reduced ? POWERS[1].brightBase : POWERS[0].brightBase;
      this._brightCur = this._brightFrom;
      if (!reduced) this.animateFor(650);
    } else {
      this._beamP = 1;
      this._beamAnim = false;
      this._objIdx = 1;
      this._rotFrom = 0;
      this._rotT = 1;
      this._scaleFrom = POWERS[1].cellScale;
      this._scaleCur = POWERS[1].cellScale;
      this._brightFrom = POWERS[1].brightBase;
      this._brightCur = POWERS[1].brightBase;
      // Smooth 0.5 s diaphragm closure from Open (100%) -> Narrow (30%) on beat land
      this._diaTarget = 30;
      this._diaFrom = reduced ? 30 : 100;
      this._diaCur = this._diaFrom;
      this._diaT = reduced ? 1 : 0;
      if (!reduced) this.animateFor(650);
    }

    this._syncControlsVisibility(sIdx);
    this._paintAll();
    this.relayout();
  }

  _startBeam() {
    if (this._reduced()) {
      this._beamP = 1;
      this._beamAnim = false;
      this._paintAll();
      return;
    }
    this._beamP = 0;
    this._beamAnim = true;
    this.animateFor(950);
    this._paintAll();
  }

  _setPower(nextIdx, animate) {
    const prevIdx = this._objIdx;
    const dir = nextIdx >= prevIdx ? -32 : 32;
    this._objIdx = nextIdx;
    const targetP = POWERS[nextIdx];
    const reduced = this._reduced() || !animate || nextIdx === prevIdx;
    this._rotFrom = reduced ? 0 : dir;
    this._rotT = reduced ? 1 : 0;
    this._scaleFrom = reduced ? targetP.cellScale : this._scaleCur;
    this._brightFrom = reduced ? targetP.brightBase : this._brightCur;
    if (reduced) {
      this._scaleCur = targetP.cellScale;
      this._brightCur = targetP.brightBase;
    } else {
      this.animateFor(650);
    }
    this._syncPowerButtons();
    this._paintAll();
  }

  _setDia(val, animate) {
    const clamped = Math.max(0, Math.min(100, val));
    this._diaTarget = clamped;
    const reduced = this._reduced() || !animate;
    this._diaFrom = reduced ? clamped : this._diaCur;
    this._diaT = reduced ? 1 : 0;
    if (reduced) this._diaCur = clamped;
    else this.animateFor(650);
    this._syncDiaControls();
    this._paintAll();
  }

  _tick(dt) {
    if (this._isSetup() || !(dt > 0)) return;
    let dirty = false;

    if (this._beamAnim) {
      this._beamP = Math.min(1, this._beamP + dt / 0.8);
      if (this._beamP >= 1) this._beamAnim = false;
      dirty = true;
    }

    if (this._rotT < 1) {
      this._rotT = Math.min(1, this._rotT + dt / 0.5);
      const u = easeOut(this._rotT);
      const targetP = POWERS[this._objIdx];
      this._scaleCur = lerp(this._scaleFrom, targetP.cellScale, u);
      this._brightCur = lerp(this._brightFrom, targetP.brightBase, u);
      dirty = true;
    }

    if (this._diaT < 1) {
      this._diaT = Math.min(1, this._diaT + dt / 0.5);
      const u = easeOut(this._diaT);
      this._diaCur = lerp(this._diaFrom, this._diaTarget, u);
      dirty = true;
    }

    if (dirty) this._paintAll();
  }

  _syncControlsVisibility(sIdx) {
    const b0 = this._slot('b0Ctl');
    const b1 = this._slot('b1Ctl');
    const b2 = this._slot('b2Ctl');
    if (b0) b0.hidden = sIdx !== 0;
    if (b1) b1.hidden = sIdx !== 1;
    if (b2) b2.hidden = sIdx !== 2;
    this._syncPowerButtons();
    this._syncDiaControls();
  }

  _syncPowerButtons() {
    const row = this._slot('powRow');
    if (!row) return;
    row.querySelectorAll('[data-act="power"]').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(Number(btn.dataset.power) === this._objIdx));
    });
  }

  _syncDiaControls() {
    const inp = this.root?.querySelector('#msp-dia-range');
    if (inp && Number(inp.value) !== this._diaTarget) inp.value = String(this._diaTarget);
    const dv = this._slot('diaVal');
    if (dv) dv.textContent = `${Math.round(this._diaTarget)}%`;
    const row = this._slot('diaPresets');
    if (row) {
      row.querySelectorAll('[data-act="dia-preset"]').forEach((btn) => {
        const v = Number(btn.dataset.val);
        btn.setAttribute('aria-pressed', String(Math.abs(this._diaTarget - v) <= 10));
      });
    }
    this._paintRanges?.();
  }

  _paintAll() {
    if (!this.root || this._isSetup()) return;
    const sIdx = this.stepIndex ?? 0;
    const rotDeg = lerp(this._rotFrom, 0, easeOut(this._rotT));
    const open = clamp01(this._diaCur / 100);
    const brightPct = Math.round(this._brightCur * Math.pow(open, 0.58));

    const art = this._slot('art');
    if (art) {
      art.innerHTML = buildCutawaySvg({
        lit: this._lit,
        beamP: this._beamP,
        activeIdx: this._objIdx,
        rotDeg,
        diaCur: this._diaCur,
        step: sIdx,
      });
    }

    const field = this._slot('field');
    if (field) {
      field.innerHTML = buildFieldSvg({
        scale: this._scaleCur,
        dia: this._diaCur,
        brightPct,
        uid: this._uid,
      });
    }

    const ptag = this._slot('ptag');
    if (ptag) ptag.textContent = POWERS[this._objIdx].label;

    const btag = this._slot('btag');
    if (btag) btag.textContent = brightLabel(brightPct);

    const coneStat = this._slot('coneStat');
    if (coneStat) coneStat.textContent = coneLabel(Math.round(this._diaCur));

    const edgeStat = this._slot('edgeStat');
    if (edgeStat) {
      if (this._diaCur <= 4) edgeStat.textContent = 'Beam blocked';
      else if (this._diaCur >= 75) edgeStat.textContent = 'Stray glare softens rim';
      else if (this._diaCur >= 42) edgeStat.textContent = 'Balanced cone & rim';
      else edgeStat.textContent = 'Narrow cone cuts glare';
    }

    const badge = this._slot('badge');
    if (badge) {
      const p = this._lit ? PART_MAP[this._lit] : null;
      if (p) badge.textContent = p.badge;
      else if (sIdx === 0) badge.textContent = 'Tap any part on the cutaway to inspect its job.';
      else if (sIdx === 1) badge.textContent = 'Tap 4×, 10×, or 40× — or click any part on the cutaway.';
      else badge.textContent = 'Slide the diaphragm to narrow the light cone and cut stray glare.';
    }
  }

  testState() {
    if (this._isSetup()) {
      return { setupMode: true, step: 0, beamProgress: 0 };
    }
    const p = POWERS[this._objIdx];
    const open = clamp01(this._diaTarget / 100);
    const brightPct = Math.round(p.brightBase * Math.pow(open, 0.58));
    return {
      setupMode: false,
      step: this.stepIndex ?? 0,
      power: p.mag,
      dia: this._diaTarget,
      bright: brightPct,
      beamProgress: Number(this._beamP.toFixed(2)),
      lit: this._lit || '',
      partCount: PARTS.length,
    };
  }

  destroy() {
    this._slot = null;
    super.destroy();
  }
}
