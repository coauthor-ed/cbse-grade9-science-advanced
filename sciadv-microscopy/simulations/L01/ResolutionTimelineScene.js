// ResolutionTimelineScene - L01 s04 (blk-l01-s04), "Three centuries of single lenses".
// Compact DomSimulation timeline with true historical stops (1250, 1590, 1665, 1670s),
// accurate historical instruments (incl. Fig 9.1 B oil lamp -> water-flask condenser ->
// specimen -> tube for Hooke, and tiny single glass-bead brass plate for Leeuwenhoek),
// SpecimenKit.corkHoneycombSvg, smooth 0.5-0.6 s beat-land motion, and interactive scrub/taps.
// Tokens only: zero hardcoded colour literals.

import { DomSimulation } from 'simulations/base/DomSimulation.js';
import { SIM_LOOK_DOM_CSS, applyToneInks } from 'simulations/base/kit/SimLookDom.js';
import { esc } from 'simulations/base/SimUi.js';
import { corkHoneycombSvg } from '../shared/SpecimenKit.js';

const BEAT_STEP_MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];

// Visual stop positions (%) along the true historical rail (monotonically ordered, collision-free).
const STOPS = [
  {
    id: 'stop-1250',
    narrAttr: 'data-narr="stop-1250"',
    when: '1250',
    pos: 8,
    tone: 1,
    badge: '2×–5×',
    title: 'Simple spectacles',
    sub: 'Spectacle makers · 1200s–1400s',
    specCap: 'Fine print',
    fig: 'spectacles',
    spec: 'print',
  },
  {
    id: 'stop-1590',
    narrAttr: 'data-narr="stop-1590"',
    when: '1590',
    pos: 36,
    tone: 3,
    badge: 'First compound',
    title: "Janssen's two-lens tube",
    sub: 'Hans & Zacharias Janssen · 2 lenses in 1 tube',
    specCap: 'Enlarged print',
    fig: 'janssen',
    spec: 'bigPrint',
  },
  {
    id: 'stop-1665',
    narrAttr: 'data-narr="stop-1665"',
    when: '1665',
    pos: 65,
    tone: 5,
    badge: 'Oak-bark cork',
    title: "Hooke's compound microscope",
    sub: 'Oil lamp → water flask → cork → brass tube',
    specCap: 'Cork honeycomb',
    fig: 'hooke',
    spec: 'cork',
  },
  {
    id: 'stop-1670s',
    narrAttr: 'data-narr="stop-1670s"',
    when: '1670s',
    pos: 92,
    tone: 7,
    badge: '~300×',
    title: "Leeuwenhoek's glass bead",
    sub: 'Single glass bead in tiny brass plate',
    specCap: 'Pond protists',
    fig: 'leeuwenhoek',
    spec: 'pond',
  },
];

// Beat targets: Beat 0 -> 1250 (0), Beat 1 -> 1590 (1), Beat 2 -> 1665 -> 1670s (3).
const BEAT_TARGET = [0, 1, 3];

const reducedMotion = () => !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const easeOutCubic = (u) => 1 - (1 - u) ** 3;

const SV = (n) => `var(--sim-series-${n})`;
const dk = (col, k) => `color-mix(in oklab, ${col} ${Math.round((1 - k) * 100)}%, var(--sim-bg-deep))`;
const lt = (col, k) => `color-mix(in oklab, ${col} ${Math.round((1 - k) * 100)}%, var(--sim-bg-surface))`;

// -- Instrument SVG drawings (viewBox 180 x 106, Quill layered tokens only) -----------------

function instrumentSvg(kind) {
  const brass = `color-mix(in oklab, ${SV(2)} 68%, var(--sim-gold, ${SV(2)}))`;
  const brassDk = dk(brass, 0.34);
  const brassHi = lt(brass, 0.45);
  const glass = 'var(--sim-glass)';
  const glassRim = dk(SV(1), 0.25);
  const ink = 'var(--sim-label)';
  const muted = 'var(--sim-label-muted)';
  const wood = `color-mix(in oklab, ${SV(8)} 62%, ${SV(2)})`;
  const woodDk = dk(wood, 0.4);
  const flame = 'var(--sim-gold, var(--sim-series-2))';
  const beam = 'var(--sim-gold, var(--sim-series-2))';

  if (kind === 'spectacles') {
    return `<svg class="rt-inst-svg" viewBox="0 0 180 106" role="img" aria-label="1250 simple spectacles magnifying fine print">
      <rect x="10" y="56" width="160" height="40" rx="8" fill="var(--sim-bg-cell)" stroke="var(--sim-stroke)" stroke-width="2"/>
      <g stroke="${muted}" stroke-width="2" stroke-linecap="round" opacity="0.65">
        <line x1="22" y1="68" x2="72" y2="68"/>
        <line x1="22" y1="76" x2="66" y2="76"/>
        <line x1="22" y1="84" x2="70" y2="84"/>
        <line x1="108" y1="68" x2="158" y2="68"/>
        <line x1="108" y1="76" x2="152" y2="76"/>
        <line x1="108" y1="84" x2="156" y2="84"/>
      </g>
      <path d="M58 26 Q90 6 122 26" fill="none" stroke="${brassDk}" stroke-width="6" stroke-linecap="round"/>
      <path d="M58 26 Q90 6 122 26" fill="none" stroke="${brass}" stroke-width="3.2" stroke-linecap="round"/>
      <circle cx="90" cy="14" r="4.5" fill="${brass}" stroke="${brassDk}" stroke-width="1.8"/>
      <g>
        <circle cx="58" cy="54" r="24" fill="${glass}" fill-opacity="0.34" stroke="${brassDk}" stroke-width="6"/>
        <circle cx="58" cy="54" r="24" fill="none" stroke="${brass}" stroke-width="3"/>
        <path d="M44 42 A18 18 0 0 1 60 35" fill="none" stroke="var(--sim-bg-surface)" stroke-width="3" stroke-linecap="round" opacity="0.85"/>
        <line x1="42" y1="50" x2="74" y2="50" stroke="${ink}" stroke-width="3.2" stroke-linecap="round"/>
        <line x1="44" y1="60" x2="70" y2="60" stroke="${ink}" stroke-width="3.2" stroke-linecap="round"/>
      </g>
      <g>
        <circle cx="122" cy="54" r="24" fill="${glass}" fill-opacity="0.34" stroke="${brassDk}" stroke-width="6"/>
        <circle cx="122" cy="54" r="24" fill="none" stroke="${brass}" stroke-width="3"/>
        <path d="M108 42 A18 18 0 0 1 124 35" fill="none" stroke="var(--sim-bg-surface)" stroke-width="3" stroke-linecap="round" opacity="0.85"/>
        <line x1="106" y1="50" x2="138" y2="50" stroke="${ink}" stroke-width="3.2" stroke-linecap="round"/>
        <line x1="108" y1="60" x2="134" y2="60" stroke="${ink}" stroke-width="3.2" stroke-linecap="round"/>
      </g>
    </svg>`;
  }

  if (kind === 'janssen') {
    return `<svg class="rt-inst-svg" viewBox="0 0 180 106" role="img" aria-label="1590 Janssen two-lens sliding tube">
      <rect x="8" y="84" width="164" height="12" rx="5" fill="${wood}" stroke="${woodDk}" stroke-width="2"/>
      <rect x="18" y="32" width="144" height="40" rx="12" fill="${brass}" stroke="${brassDk}" stroke-width="2.6"/>
      <rect x="20" y="35" width="140" height="8" rx="4" fill="${brassHi}" opacity="0.65"/>
      <rect x="20" y="62" width="140" height="8" rx="4" fill="${brassDk}" opacity="0.45"/>
      <rect x="30" y="40" width="120" height="24" rx="6" fill="var(--sim-bg-deep)" opacity="0.88"/>
      <path d="M40 46 L94 52 L140 45 M40 58 L94 52 L140 59" fill="none" stroke="${SV(1)}" stroke-width="2.2" stroke-dasharray="4 3" opacity="0.85"/>
      <path d="M42 36 Q52 52 42 68 Q32 52 42 36 Z" fill="${glass}" fill-opacity="0.72" stroke="${glassRim}" stroke-width="2.2"/>
      <path d="M138 36 Q148 52 138 68 Q128 52 138 36 Z" fill="${glass}" fill-opacity="0.72" stroke="${glassRim}" stroke-width="2.2"/>
      <rect x="60" y="29" width="10" height="46" rx="3" fill="${brassHi}" stroke="${brassDk}" stroke-width="2"/>
      <rect x="110" y="29" width="10" height="46" rx="3" fill="${brassHi}" stroke="${brassDk}" stroke-width="2"/>
      <text x="42" y="22" text-anchor="middle" font-size="16" font-weight="800" fill="${ink}">Lens 1</text>
      <text x="138" y="22" text-anchor="middle" font-size="16" font-weight="800" fill="${ink}">Lens 2</text>
    </svg>`;
  }

  if (kind === 'hooke') {
    // Strictly per Fig 9.1 B: Oil lamp (left) -> spherical water-flask condenser (middle) -> specimen -> angled brass/wood compound tube (right).
    return `<svg class="rt-inst-svg" viewBox="0 0 180 106" role="img" aria-label="1665 Hooke compound microscope with oil lamp, spherical water-flask condenser between lamp and specimen, and brass tube">
      <rect x="6" y="88" width="168" height="10" rx="4" fill="${wood}" stroke="${woodDk}" stroke-width="2"/>
      <polygon points="28,50 64,41 64,66 28,54" fill="${beam}" opacity="0.22"/>
      <polygon points="84,41 114,68 114,76 84,66" fill="${beam}" opacity="0.28"/>
      <rect x="11" y="66" width="26" height="22" rx="6" fill="${brass}" stroke="${brassDk}" stroke-width="2.2"/>
      <rect x="19" y="59" width="10" height="8" rx="2" fill="${brassDk}"/>
      <path d="M24 38 C30 46 30 56 24 59 C18 56 18 46 24 38 Z" fill="${flame}" stroke="${SV(8)}" stroke-width="1.6"/>
      <circle cx="24" cy="52" r="3" fill="var(--sim-bg-surface)" opacity="0.85"/>
      <line x1="74" y1="68" x2="74" y2="88" stroke="${brassDk}" stroke-width="4" stroke-linecap="round"/>
      <rect x="64" y="83" width="20" height="5" rx="2" fill="${brass}" stroke="${brassDk}" stroke-width="1.6"/>
      <circle cx="74" cy="53" r="16" fill="${glass}" fill-opacity="0.45" stroke="${glassRim}" stroke-width="2.4"/>
      <path d="M62 56 Q74 52 86 56 A14 14 0 0 1 62 56 Z" fill="${SV(1)}" fill-opacity="0.28"/>
      <path d="M65 44 A11 11 0 0 1 77 40" fill="none" stroke="var(--sim-bg-surface)" stroke-width="2.6" stroke-linecap="round" opacity="0.88"/>
      <rect x="69" y="33" width="10" height="6" rx="2" fill="${glass}" stroke="${glassRim}" stroke-width="1.8"/>
      <rect x="108" y="74" width="22" height="5" rx="2" fill="${brassDk}"/>
      <rect x="113" y="69" width="12" height="5" rx="1.5" fill="${SV(8)}" stroke="${woodDk}" stroke-width="1.5"/>
      <line x1="146" y1="54" x2="146" y2="88" stroke="${brassDk}" stroke-width="5" stroke-linecap="round"/>
      <rect x="130" y="83" width="34" height="6" rx="2.5" fill="${brass}" stroke="${brassDk}" stroke-width="1.8"/>
      <g transform="translate(132 48) rotate(24)">
        <rect x="-10" y="-26" width="20" height="50" rx="6" fill="${wood}" stroke="${woodDk}" stroke-width="2.4"/>
        <rect x="-6" y="-22" width="4.5" height="42" rx="2.2" fill="${brassHi}" opacity="0.45"/>
        <rect x="-12" y="-28" width="24" height="7" rx="3" fill="${brass}" stroke="${brassDk}" stroke-width="1.8"/>
        <rect x="-11" y="18" width="22" height="6" rx="3" fill="${brass}" stroke="${brassDk}" stroke-width="1.8"/>
        <rect x="-5.5" y="24" width="11" height="8" rx="2" fill="${brassDk}"/>
      </g>
      <circle cx="144" cy="57" r="5.5" fill="${brass}" stroke="${brassDk}" stroke-width="2"/>
      <text x="26" y="22" text-anchor="middle" font-size="16" font-weight="800" fill="${ink}">Lamp</text>
      <text x="76" y="22" text-anchor="middle" font-size="16" font-weight="800" fill="${ink}">Flask</text>
      <text x="150" y="17" text-anchor="middle" font-size="16" font-weight="800" fill="${ink}">Tube</text>
    </svg>`;
  }

  // Leeuwenhoek (1670s): tiny single glass-bead mounted in a flat brass plate with specimen pin & focus screw!
  return `<svg class="rt-inst-svg" viewBox="0 0 180 106" role="img" aria-label="1670s Leeuwenhoek tiny single glass-bead brass plate microscope">
    <rect x="30" y="14" width="44" height="76" rx="8" fill="${brass}" stroke="${brassDk}" stroke-width="2.6"/>
    <rect x="34" y="18" width="10" height="68" rx="4" fill="${brassHi}" opacity="0.55"/>
    <circle cx="38" cy="22" r="2.2" fill="${brassDk}"/>
    <circle cx="66" cy="22" r="2.2" fill="${brassDk}"/>
    <circle cx="38" cy="82" r="2.2" fill="${brassDk}"/>
    <circle cx="66" cy="82" r="2.2" fill="${brassDk}"/>
    <circle cx="52" cy="40" r="8.5" fill="${brassDk}"/>
    <circle cx="52" cy="40" r="5" fill="${glass}" stroke="${glassRim}" stroke-width="1.8"/>
    <circle cx="50.5" cy="38.5" r="1.6" fill="var(--sim-bg-surface)"/>
    <line x1="52" y1="54" x2="52" y2="96" stroke="${brassDk}" stroke-width="3.6" stroke-linecap="round"/>
    <rect x="44" y="90" width="16" height="6" rx="3" fill="${brass}" stroke="${brassDk}" stroke-width="1.8"/>
    <line x1="60" y1="40" x2="114" y2="40" stroke="${SV(7)}" stroke-width="2.2" stroke-dasharray="4 3"/>
    <circle cx="136" cy="48" r="28" fill="${SV(1)}" fill-opacity="0.16" stroke="${brassDk}" stroke-width="2.6"/>
    <ellipse cx="126" cy="42" rx="8" ry="4" transform="rotate(-18 126 42)" fill="${SV(3)}" fill-opacity="0.55" stroke="${ink}" stroke-width="1.6"/>
    <ellipse cx="145" cy="56" rx="7" ry="3.5" transform="rotate(24 145 56)" fill="${SV(7)}" fill-opacity="0.55" stroke="${ink}" stroke-width="1.6"/>
    <rect x="130" y="55" width="9" height="4" rx="2" fill="${ink}" opacity="0.7"/>
    <circle cx="144" cy="37" r="3" fill="${SV(5)}" opacity="0.75"/>
    <text x="130" y="96" text-anchor="middle" font-size="16" font-weight="800" fill="${ink}">Glass bead</text>
  </svg>`;
}

// -- Specimen Thumbnail SVGs (42 x 42, uses SpecimenKit.corkHoneycombSvg for 1665!) ---------

function specimenSvg(kind) {
  const ink = 'var(--sim-label)';
  const muted = 'var(--sim-label-muted)';
  if (kind === 'cork') {
    return corkHoneycombSvg({ size: 42 }).replace(/ck-c/g, 'rt-ck-c');
  }
  if (kind === 'print') {
    return `<svg width="42" height="42" viewBox="0 0 50 50" aria-hidden="true">
      <rect x="6" y="6" width="38" height="38" rx="6" fill="var(--sim-bg-cell)" stroke="var(--sim-stroke)" stroke-width="2"/>
      <g stroke="${muted}" stroke-width="2" stroke-linecap="round">
        <line x1="12" y1="15" x2="38" y2="15"/>
        <line x1="12" y1="22" x2="34" y2="22"/>
        <line x1="12" y1="29" x2="36" y2="29"/>
        <line x1="12" y1="36" x2="29" y2="36"/>
      </g>
    </svg>`;
  }
  if (kind === 'bigPrint') {
    return `<svg width="42" height="42" viewBox="0 0 50 50" aria-hidden="true">
      <rect x="6" y="6" width="38" height="38" rx="6" fill="var(--sim-bg-cell)" stroke="${SV(3)}" stroke-width="2.2"/>
      <g stroke="${ink}" stroke-width="3.6" stroke-linecap="round">
        <line x1="12" y1="16" x2="38" y2="16"/>
        <line x1="12" y1="26" x2="35" y2="26"/>
        <line x1="12" y1="36" x2="30" y2="36"/>
      </g>
    </svg>`;
  }
  return `<svg width="42" height="42" viewBox="0 0 50 50" aria-hidden="true">
    <circle cx="25" cy="25" r="21" fill="${SV(1)}" fill-opacity="0.18" stroke="${SV(7)}" stroke-width="2.4"/>
    <ellipse cx="19" cy="20" rx="7" ry="3.5" transform="rotate(-22 19 20)" fill="${SV(3)}" fill-opacity="0.58" stroke="${ink}" stroke-width="1.5"/>
    <ellipse cx="30" cy="31" rx="6.5" ry="3.2" transform="rotate(18 30 31)" fill="${SV(7)}" fill-opacity="0.58" stroke="${ink}" stroke-width="1.5"/>
    <rect x="26" y="15" width="9" height="3.5" rx="1.7" fill="${ink}" opacity="0.72"/>
    <circle cx="16" cy="33" r="2.5" fill="${SV(5)}" opacity="0.8"/>
  </svg>`;
}

const CSS = SIM_LOOK_DOM_CSS + `
.rt {
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding: 5px 7px;
  background: var(--sim-bg-deep);
  color: var(--sim-label);
  font-family: var(--sim-font);
  border-radius: var(--sim-radius-lg);
  box-sizing: border-box;
}
.rt * { box-sizing: border-box; }

.rt-hero {
  display: grid;
  grid-template-columns: 168px minmax(0, 1fr);
  gap: 8px;
  align-items: center;
  padding: 6px 8px;
  background: var(--sim-bg-surface);
  border: var(--sim-border);
  border-radius: var(--sim-radius-md);
}
.rt-hero-art {
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--sim-bg-cell);
  border: 1.5px solid var(--sim-stroke);
  border-radius: var(--sim-radius-sm);
  padding: 3px;
}
.rt-inst-svg {
  display: block;
  width: 158px;
  height: 92px;
}
.rt-hero-info {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}
.rt-hero-top {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}
.rt-year-pill {
  display: inline-flex;
  align-items: center;
  padding: 1px 9px;
  border-radius: var(--sim-radius-pill);
  background: var(--tone, var(--sim-accent));
  color: var(--tl-ink, var(--sim-bg-deep));
  font-size: 14px;
  font-weight: 800;
  line-height: 1.2;
  font-variant-numeric: tabular-nums;
}
.rt-badge {
  display: inline-flex;
  align-items: center;
  padding: 1px 8px;
  border-radius: var(--sim-radius-pill);
  border: 1.5px solid var(--sim-stroke);
  background: var(--sim-bg-cell);
  color: var(--sim-label);
  font-size: 14px;
  font-weight: 700;
  line-height: 1.2;
}
.rt-title {
  margin: 0;
  font-size: 16px;
  font-weight: 800;
  line-height: 1.18;
  color: var(--sim-label);
}
.rt-sub {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
  line-height: 1.2;
  color: var(--sim-label-muted);
}
.rt-nav {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 1px;
}
.rt-btn {
  min-height: 44px;
  padding: 4px 12px;
  border-radius: var(--sim-radius-sm);
  border: var(--sim-border);
  background: var(--sim-surface-raised, var(--sim-bg-surface));
  color: var(--sim-label);
  font: 800 14px/1 var(--sim-font);
  cursor: pointer;
  box-shadow: 0 2px 0 color-mix(in oklab, var(--sim-stroke) 70%, var(--sim-bg-deep));
}
.rt-btn:disabled {
  opacity: 0.45;
  cursor: default;
  box-shadow: none;
}
.rt-btn:focus-visible,
.rt-stop:focus-visible,
.rt-rail:focus-visible {
  outline: 3px solid var(--sim-accent);
  outline-offset: 2px;
}
.rt-step-txt {
  margin-left: auto;
  font-size: 14px;
  font-weight: 700;
  color: var(--sim-label-muted);
  white-space: nowrap;
}

.rt-rail-wrap {
  display: flex;
  flex-direction: column;
  gap: 3px;
  padding: 4px 8px;
  background: var(--sim-bg-surface);
  border: var(--sim-border);
  border-radius: var(--sim-radius-md);
}
.rt-rail {
  position: relative;
  height: 18px;
  cursor: pointer;
  touch-action: none;
  display: flex;
  align-items: center;
}
.rt-track {
  position: relative;
  width: 100%;
  height: 9px;
  border-radius: var(--sim-radius-pill);
  background: var(--sim-bg-cell);
  border: 1.5px solid var(--sim-stroke);
}
.rt-track-fill {
  position: absolute;
  left: 0;
  top: 0;
  bottom: 0;
  border-radius: var(--sim-radius-pill);
  background: var(--sim-accent);
}
.rt-dot {
  position: absolute;
  top: 50%;
  width: 11px;
  height: 11px;
  border-radius: 50%;
  background: var(--sim-bg-surface);
  border: 2.5px solid var(--tone, var(--sim-stroke));
  transform: translate(-50%, -50%);
  pointer-events: none;
}
.rt-dot--reached {
  background: var(--tone, var(--sim-accent));
}
.rt-handle {
  position: absolute;
  top: 50%;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: var(--sim-accent);
  border: 3px solid var(--sim-bg-surface);
  box-shadow: 0 0 0 2px var(--sim-accent);
  transform: translate(-50%, -50%);
  pointer-events: none;
}
.rt-stops {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 5px;
}
.rt-stop {
  min-height: 44px;
  padding: 4px 4px;
  border-radius: var(--sim-radius-sm);
  border: 1.5px solid var(--sim-stroke);
  background: var(--sim-bg-cell);
  color: var(--sim-label);
  font: 800 14px/1.1 var(--sim-font);
  font-variant-numeric: tabular-nums;
  cursor: pointer;
  text-align: center;
  transition: background-color 0.2s ease, border-color 0.2s ease;
}
.rt-stop[aria-pressed="true"] {
  border-color: var(--sim-accent);
  background: color-mix(in oklab, var(--sim-accent) 20%, var(--sim-bg-surface));
  box-shadow: inset 0 0 0 1px var(--sim-accent);
}

.rt-specs {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 5px;
}
.rt-spec {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
  padding: 4px 4px;
  border-radius: var(--sim-radius-md);
  border: 1.5px solid var(--sim-stroke);
  background: var(--sim-bg-surface);
  text-align: center;
  min-width: 0;
  transition: opacity 0.25s ease, border-color 0.25s ease, background-color 0.25s ease;
}
.rt-spec--lit {
  border-color: var(--sim-accent);
  background: color-mix(in oklab, var(--sim-accent) 12%, var(--sim-bg-surface));
}
.rt-spec--past {
  opacity: 0.88;
}
.rt-spec--wait {
  border-style: dashed;
  background: var(--sim-bg-cell);
  opacity: 0.62;
}
.rt-spec--pop {
  animation: rt-spec-pop 0.4s cubic-bezier(0.22, 1, 0.36, 1) both;
}
@keyframes rt-spec-pop {
  from { opacity: 0.2; transform: scale(0.9); }
  to { opacity: 1; transform: scale(1); }
}
.rt-spec-fig {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 42px;
  height: 42px;
}
.rt-spec-fig svg {
  display: block;
  width: 42px;
  height: 42px;
}
.rt-spec-wait {
  font-size: 16px;
  font-weight: 800;
  color: var(--sim-label-muted);
}
.rt-spec-cap {
  font-size: 14px;
  font-weight: 700;
  line-height: 1.15;
  color: var(--sim-label);
}
@media (prefers-reduced-motion: reduce) {
  .rt-spec--pop { animation: none; }
  .rt-spec, .rt-stop { transition: none; }
}

.sim-dom-root--portrait .rt {
  padding: 4px;
  gap: 4px;
}
.sim-dom-root--portrait .rt-hero {
  grid-template-columns: minmax(0, 1fr);
  gap: 4px;
  padding: 5px 6px;
}
.sim-dom-root--portrait .rt-inst-svg {
  width: 180px;
  height: 106px;
}
.sim-dom-root--portrait .rt-specs {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}
.sim-dom-root--portrait .rt-spec {
  flex-direction: row;
  justify-content: flex-start;
  text-align: left;
  gap: 6px;
  padding: 4px 6px;
}
.sim-dom-root--portrait .rt-spec-fig,
.sim-dom-root--portrait .rt-spec-fig svg {
  width: 36px;
  height: 36px;
  flex: 0 0 36px;
}
`;

export class ResolutionTimelineScene extends DomSimulation {
  static WIDTH = 680;
  static HEIGHT = 335;
  static PORTRAIT_WIDTH = 340;
  static PORTRAIT_HEIGHT = 480;
  static FIT = true;
  static CONTINUOUS = false;
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static CONTROLS = [];
  static ARIA_LABEL = "Historical microscope timeline from 1250 to the 1670s: 1250 spectacles, 1590 Janssen two-lens tube, 1665 Hooke compound microscope with water-flask condenser, and 1670s Leeuwenhoek single glass bead.";

  async setup() {
    this._activeIdx = 0;
    this._reachedIdx = 0;
    this._handlePct = STOPS[0].pos;
    this._poppedIdx = -1;
    this._animFrame = 0;
    this._dragging = false;
    await super.setup();

    this.render({
      css: CSS,
      html: this._shellHtml(),
    });
    applyToneInks(this.root);

    this.root.addEventListener('click', (e) => {
      const btn = e.target?.closest?.('[data-act]');
      if (!btn || btn.disabled) return;
      const act = btn.dataset.act;
      if (act === 'stop') {
        const idx = Number(btn.dataset.idx);
        if (Number.isInteger(idx)) this._moveTo(idx, 420, true);
      } else if (act === 'prev') {
        this._moveTo(this._activeIdx - 1, 420, true);
      } else if (act === 'next') {
        this._moveTo(this._activeIdx + 1, 420, true);
      }
    });

    const rail = this.root.querySelector('[data-rt="rail"]');
    if (rail) {
      rail.addEventListener('pointerdown', (ev) => this._onRailDown(ev));
      rail.addEventListener('pointermove', (ev) => { if (this._dragging) this._onRailMove(ev); });
      rail.addEventListener('pointerup', () => this._onRailUp());
      rail.addEventListener('pointercancel', () => this._onRailUp());
      rail.addEventListener('keydown', (ev) => {
        if (ev.key === 'ArrowRight' || ev.key === 'ArrowUp') {
          ev.preventDefault();
          this._moveTo(this._activeIdx + 1, 420, true);
        } else if (ev.key === 'ArrowLeft' || ev.key === 'ArrowDown') {
          ev.preventDefault();
          this._moveTo(this._activeIdx - 1, 420, true);
        }
      });
    }

    this._syncView();
  }

  refreshTheme() {
    super.refreshTheme?.();
    if (this.root) applyToneInks(this.root);
  }

  onStep(curStep) {
    const clamped = Math.max(0, Math.min(BEAT_TARGET.length - 1, curStep | 0));
    const targetIdx = BEAT_TARGET[clamped];
    const startPct = clamped === 0
      ? STOPS[0].pos
      : clamped === 1
        ? STOPS[0].pos
        : STOPS[1].pos;
    // Deterministic beat-land state with smooth 0.5-0.6 s sweep motion (cold-start safe).
    this._cancelAnim();
    if (clamped === 0) {
      this._activeIdx = 0;
      this._reachedIdx = 0;
      this._handlePct = STOPS[0].pos;
      this._poppedIdx = -1;
      this._syncView();
      return;
    }
    if (reducedMotion() || typeof requestAnimationFrame !== 'function') {
      this._activeIdx = targetIdx;
      this._reachedIdx = targetIdx;
      this._handlePct = STOPS[targetIdx].pos;
      this._poppedIdx = targetIdx;
      this._syncView();
      return;
    }
    // Sweep smoothly across the newly taught stops (Beat 1: 1250->1590; Beat 2: 1590->1665->1670s).
    const dur = clamped === 2 ? 600 : 520;
    const fromIdx = clamped === 2 ? 1 : 0;
    this._activeIdx = fromIdx;
    this._reachedIdx = fromIdx;
    this._handlePct = startPct;
    this._poppedIdx = -1;
    this._syncView();
    this._animateSweep(startPct, STOPS[targetIdx].pos, dur, targetIdx, false);
  }

  _moveTo(idx, durMs = 420, keepReached = true) {
    const targetIdx = Math.max(0, Math.min(STOPS.length - 1, idx));
    const fromPct = this._handlePct;
    const toPct = STOPS[targetIdx].pos;
    this._cancelAnim();
    if (reducedMotion() || typeof requestAnimationFrame !== 'function' || Math.abs(toPct - fromPct) < 0.2) {
      this._activeIdx = targetIdx;
      this._reachedIdx = keepReached ? Math.max(this._reachedIdx, targetIdx) : targetIdx;
      this._handlePct = toPct;
      this._poppedIdx = targetIdx;
      this._syncView();
      return;
    }
    this._animateSweep(fromPct, toPct, durMs, targetIdx, keepReached);
  }

  _animateSweep(fromPct, toPct, durMs, finalIdx, keepReached) {
    let t0 = null;
    const tick = (ts) => {
      if (!this.root) { this._animFrame = 0; return; }
      if (t0 === null) t0 = ts;
      const u = Math.min(1, (ts - t0) / durMs);
      const pct = fromPct + (toPct - fromPct) * easeOutCubic(u);
      this._handlePct = pct;

      // Update reached & active stop mid-sweep (so Beat 2 visibly crosses 1665 before 1670s).
      let crossed = keepReached ? this._reachedIdx : 0;
      for (let i = 0; i < STOPS.length; i++) {
        if (pct >= STOPS[i].pos - 1.5 && i <= Math.max(finalIdx, this._reachedIdx)) {
          crossed = Math.max(crossed, i);
        }
      }
      const nearest = this._nearestIndex(pct);
      const changedCard = nearest !== this._activeIdx || crossed !== this._reachedIdx;
      if (crossed > this._reachedIdx) this._poppedIdx = crossed;
      this._reachedIdx = crossed;
      this._activeIdx = nearest;

      if (changedCard) this._syncView();
      else this._syncHandle();

      if (u < 1) {
        this._animFrame = requestAnimationFrame(tick);
      } else {
        this._animFrame = 0;
        this._handlePct = toPct;
        this._activeIdx = finalIdx;
        this._reachedIdx = keepReached ? Math.max(this._reachedIdx, finalIdx) : finalIdx;
        this._poppedIdx = finalIdx;
        this._syncView();
      }
    };
    this._animFrame = requestAnimationFrame(tick);
  }

  _cancelAnim() {
    if (this._animFrame && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(this._animFrame);
      this._animFrame = 0;
    }
  }

  _nearestIndex(pct) {
    let best = 0;
    let bestDist = Infinity;
    for (let i = 0; i < STOPS.length; i++) {
      const d = Math.abs(STOPS[i].pos - pct);
      if (d < bestDist) { bestDist = d; best = i; }
    }
    return best;
  }

  _onRailDown(ev) {
    const rail = this.root?.querySelector('[data-rt="rail"]');
    if (!rail) return;
    this._cancelAnim();
    this._dragging = true;
    try { rail.setPointerCapture?.(ev.pointerId); } catch (_) { /* noop */ }
    ev.preventDefault();
    this._onRailMove(ev);
  }

  _onRailMove(ev) {
    const rail = this.root?.querySelector('[data-rt="rail"]');
    if (!rail) return;
    const rect = rail.getBoundingClientRect();
    const rawPct = ((ev.clientX - rect.left) / Math.max(1, rect.width)) * 100;
    const pct = Math.max(STOPS[0].pos, Math.min(STOPS[STOPS.length - 1].pos, rawPct));
    this._handlePct = pct;
    const nearest = this._nearestIndex(pct);
    const prevReached = this._reachedIdx;
    for (let i = 0; i < STOPS.length; i++) {
      if (pct >= STOPS[i].pos - 1.5) this._reachedIdx = Math.max(this._reachedIdx, i);
    }
    if (this._reachedIdx > prevReached) this._poppedIdx = this._reachedIdx;
    if (nearest !== this._activeIdx || this._reachedIdx !== prevReached) {
      this._activeIdx = nearest;
      this._syncView();
    } else {
      this._syncHandle();
    }
  }

  _onRailUp() {
    if (!this._dragging) return;
    this._dragging = false;
    const nearest = this._nearestIndex(this._handlePct);
    this._moveTo(nearest, 260, true);
  }

  _shellHtml() {
    const dots = STOPS.map((st, i) => `<span class="rt-dot" data-dot="${i}" style="left:${st.pos}%;--tone:${SV(st.tone)}"></span>`).join('');
    const stopBtns = STOPS.map((st, i) => `<button type="button" class="rt-stop" ${st.narrAttr} data-act="stop" data-idx="${i}" aria-pressed="false">${st.when}</button>`).join('');
    const specCards = STOPS.map((st, i) => `<div class="rt-spec" data-spec="${i}"></div>`).join('');
    return `<div class="rt" data-rt="root">
      <section class="rt-hero" data-rt="hero" aria-live="polite"></section>
      <div class="rt-rail-wrap">
        <div class="rt-rail" data-rt="rail" role="slider" tabindex="0" aria-label="Historical year rail" aria-valuemin="0" aria-valuemax="3" aria-valuenow="0" aria-valuetext="1250">
          <div class="rt-track">
            <div class="rt-track-fill" data-rt="fill" style="width:${STOPS[0].pos}%"></div>
            ${dots}
            <div class="rt-handle" data-rt="handle" style="left:${STOPS[0].pos}%"></div>
          </div>
        </div>
        <div class="rt-stops" role="group" aria-label="Historical stops">${stopBtns}</div>
      </div>
      <div class="rt-specs" data-rt="specs">${specCards}</div>
    </div>`;
  }

  _syncHandle() {
    const pct = this._handlePct.toFixed(2) + '%';
    const fill = this.root?.querySelector('[data-rt="fill"]');
    const handle = this.root?.querySelector('[data-rt="handle"]');
    if (fill) fill.style.width = pct;
    if (handle) handle.style.left = pct;
  }

  _syncView() {
    if (!this.root) return;
    const st = STOPS[this._activeIdx];
    const hero = this.root.querySelector('[data-rt="hero"]');
    if (hero) {
      hero.innerHTML = `<div class="rt-hero-art">${instrumentSvg(st.fig)}</div>
        <div class="rt-hero-info">
          <div class="rt-hero-top">
            <span class="rt-year-pill" style="--tone:${SV(st.tone)};--tl-ink:var(--sim-ink-on-${st.tone}, var(--sim-bg-deep))">${esc(st.when)}</span>
            <span class="rt-badge">${esc(st.badge)}</span>
          </div>
          <h3 class="rt-title">${esc(st.title)}</h3>
          <p class="rt-sub">${esc(st.sub)}</p>
          <div class="rt-nav">
            <button type="button" class="rt-btn" data-act="prev"${this._activeIdx === 0 ? ' disabled' : ''}>Prev</button>
            <button type="button" class="rt-btn" data-act="next"${this._activeIdx === STOPS.length - 1 ? ' disabled' : ''}>Next</button>
            <span class="rt-step-txt">${this._activeIdx + 1} / ${STOPS.length}</span>
          </div>
        </div>`;
    }

    this._syncHandle();

    const rail = this.root.querySelector('[data-rt="rail"]');
    if (rail) {
      rail.setAttribute('aria-valuenow', String(this._activeIdx));
      rail.setAttribute('aria-valuetext', st.when);
    }

    this.root.querySelectorAll('[data-dot]').forEach((dot) => {
      const i = Number(dot.dataset.dot);
      dot.classList.toggle('rt-dot--reached', i <= this._reachedIdx);
    });

    this.root.querySelectorAll('[data-act="stop"]').forEach((btn) => {
      const i = Number(btn.dataset.idx);
      btn.setAttribute('aria-pressed', i === this._activeIdx ? 'true' : 'false');
    });

    this.root.querySelectorAll('[data-spec]').forEach((card) => {
      const i = Number(card.dataset.spec);
      const item = STOPS[i];
      const reached = i <= this._reachedIdx;
      const isLit = i === this._activeIdx;
      card.className = 'rt-spec'
        + (!reached ? ' rt-spec--wait' : isLit ? ' rt-spec--lit' : ' rt-spec--past')
        + (reached && i === this._poppedIdx ? ' rt-spec--pop' : '');
      if (reached) {
        card.innerHTML = `<span class="rt-spec-fig" aria-hidden="true">${specimenSvg(item.spec)}</span>
          <span class="rt-spec-cap">${esc(item.specCap)}</span>`;
      } else {
        card.innerHTML = `<span class="rt-spec-fig rt-spec-wait" aria-hidden="true">?</span>
          <span class="rt-spec-cap">${esc(item.when)}</span>`;
      }
    });

    applyToneInks(this.root);
    this.refit?.();
  }

  testState() {
    const st = STOPS[this._activeIdx];
    return {
      stage: this.stepIndex ?? 0,
      active: this._activeIdx,
      reached: this._reachedIdx,
      when: st.when,
      specimens: this._reachedIdx + 1,
      stops: STOPS.map((item) => item.when),
    };
  }

  destroy() {
    this._cancelAnim();
    super.destroy();
  }
}
