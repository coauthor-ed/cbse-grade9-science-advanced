/**
 * SlideBenchScene - L03 s04 (blk-l03-s04), temporary water mount vs permanent slide.
 * Compact FIT=true DomSimulation using SpecimenKit.glassSlideSvg.
 * - WORLDS: water-today, water-6mo, sealed-6mo (driven by host Switch the world bar; never duplicated).
 * - Strict step-order validator: water = ['water', 'coverslip']; permanent = fix < stain < dehydrate < seal < coverslip
 *   (strictly rejects coverslip before seal and any leftover water).
 * - Beat 0: angled coverslip tilts onto water drop (0.5 s).
 * - Beat 1: interactive step tray to stack steps onto either slide (no premature warning).
 * - Beat 2 / water-6mo: smooth 0 -> 6 months drying sweep (0.7 s) showing water shrinking, air bubbles,
 *   dried stain/salt crystals, shrunken cells, and microbial rot vs clear sealed permanent slide.
 */
import { DomSimulation } from 'simulations/base/DomSimulation.js';
import { SIM_LOOK_DOM_CSS, applyToneInks, burst } from 'simulations/base/kit/SimLookDom.js';
import { esc } from 'simulations/base/SimUi.js';
import { glassSlideSvg } from '../shared/SpecimenKit.js';

const BEAT_STEP_MAP = [0, 1, 2].map((idx) => [{ idx, dwellMs: null }]);

const STEPS = [
  { id: 'water', label: 'Water' },
  { id: 'fix', label: 'Fix' },
  { id: 'stain', label: 'Stain' },
  { id: 'dehydrate', label: 'Dehydrate' },
  { id: 'seal', label: 'Balsam / DPX' },
  { id: 'coverslip', label: 'Coverslip' },
];
const STEP_SHORT = {
  water: 'Water',
  fix: 'Fix',
  stain: 'Stain',
  dehydrate: 'Dehydrate',
  seal: 'Seal',
  coverslip: 'Slip',
};
const CHEMICALS = new Set(['fix', 'stain', 'dehydrate', 'seal']);

const CANON_WATER = ['water', 'coverslip'];
const CANON_PERM = ['fix', 'stain', 'dehydrate', 'seal', 'coverslip'];

const reducedMotion = () => !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const easeOutCubic = (p) => 1 - (1 - p) ** 3;

/**
 * Pure six-month validator keyed strictly to the step list, never the card slot.
 * Water mount: ['water', 'coverslip'] in order, no chemicals.
 * Permanent mount: fix < stain < dehydrate < seal < coverslip, no water.
 */
function judgeBuild(steps) {
  if (!steps.length) return { key: 'empty', word: 'Empty', line: 'No steps stacked yet', okPerm: false, validWater: false };
  const has = (id) => steps.includes(id);
  const first = (id) => steps.indexOf(id);
  const seq = steps.join(',');

  if (!has('coverslip')) {
    return { key: 'open', word: 'Open to air', line: 'No coverslip lowered — dust and rapid drying', okPerm: false, validWater: false };
  }

  const hasChem = steps.some((id) => CHEMICALS.has(id));
  if (has('water') && !hasChem) {
    if (first('coverslip') < first('water')) {
      return { key: 'early-slip', word: 'Wrong order', line: 'Coverslip placed before water drop', okPerm: false, validWater: false };
    }
    if (seq !== 'water,coverslip') {
      return { key: 'patchy', word: 'Wrong order', line: 'Temporary mount needs water drop then coverslip only', okPerm: false, validWater: false };
    }
    return {
      key: 'dried',
      word: 'Dried out',
      line: 'Air bubbles, salt crystals, shrunken cells & rot',
      okPerm: false,
      validWater: true,
    };
  }

  if (has('water') && hasChem) {
    return { key: 'wet-seal', word: 'Water in resin', line: 'Water mixed with permanent steps — ruined', okPerm: false, validWater: false };
  }
  if (!has('fix')) {
    return { key: 'distorted', word: 'Rotted & collapsed', line: 'Never fixed — microbes broke cells down', okPerm: false, validWater: false };
  }
  if (!has('stain')) {
    return { key: 'pale', word: 'Pale & faint', line: 'Never stained — cell parts washed out', okPerm: false, validWater: false };
  }
  if (first('stain') < first('fix')) {
    return { key: 'smeared', word: 'Smeared stain', line: 'Stained before fixing — structure blurred', okPerm: false, validWater: false };
  }
  if (!has('dehydrate')) {
    return { key: 'wet-seal', word: 'Trapped moisture', line: 'Skipped alcohol dehydration before sealing', okPerm: false, validWater: false };
  }
  if (!has('seal')) {
    return { key: 'faded', word: 'Unsealed', line: 'No Canada balsam / DPX resin — air crept in', okPerm: false, validWater: false };
  }
  if (first('seal') < first('dehydrate')) {
    return { key: 'wet-seal', word: 'Trapped bubbles', line: 'Sealed in resin before alcohol dehydration', okPerm: false, validWater: false };
  }
  if (first('coverslip') < first('seal')) {
    return { key: 'early-slip', word: 'Coverslip too early', line: 'Lower angled coverslip strictly after resin seal', okPerm: false, validWater: false };
  }
  if (seq !== 'fix,stain,dehydrate,seal,coverslip') {
    return { key: 'patchy', word: 'Out of order', line: 'Steps ran out of sequence — patchy mount', okPerm: false, validWater: false };
  }
  return {
    key: 'clear',
    word: 'Clear at 6 mo',
    line: 'Sealed in balsam / DPX — crisp for years',
    okPerm: true,
    validWater: false,
  };
}

function liveTag(steps, judged) {
  if (!steps.length) return { text: 'Empty', tone: 'empty' };
  if (judged) return { text: 'Not alive', tone: 'dead' };
  const hasChem = steps.some((id) => CHEMICALS.has(id));
  if (hasChem) return { text: 'Not alive', tone: 'dead' };
  if (steps.includes('water')) return { text: 'Alive', tone: 'alive' };
  return { text: 'Dry glass', tone: 'empty' };
}

/**
 * Translucent bevelled glass slide via SpecimenKit.glassSlideSvg + token-pure overlay
 * for animated angled coverslip drop (Beat 0), dried salt/stain crystals & microbial rot specks (0 -> 6 mo),
 * and wrong-order defect cues.
 */
function slideFigureHtml(slotId, steps, judged, months, slipAngle) {
  const verdict = judgeBuild(steps);
  const hasChem = steps.some((id) => CHEMICALS.has(id));
  const hasSlip = steps.includes('coverslip');
  const mountType = hasChem ? 'permanent' : 'water';
  const dryMonths = judged
    ? (verdict.okPerm ? 0 : Math.max(0, months))
    : 0;

  const baseSvg = steps.length
    ? glassSlideSvg({
      mount: verdict.okPerm ? 'permanent' : (mountType === 'permanent' && !judged ? 'permanent' : 'water'),
      months: dryMonths,
      width: 200,
      height: 72,
    })
    : '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 72" width="200" height="72" role="img" aria-label="Empty glass slide">'
      + '<rect x="4" y="8" width="192" height="56" rx="5" style="fill:hsl(from var(--sim-glass) h s l / 0.22);stroke:hsl(from var(--sim-glass) h s calc(l * 0.75));stroke-width:2.2"/>'
      + '<rect x="10" y="14" width="34" height="44" rx="3" style="fill:hsl(from var(--sim-bg-surface) h s l / 0.72);stroke:hsl(from var(--sim-glass) h s calc(l * 0.75) / 0.45);stroke-width:1.2"/>'
      + '</svg>';

  const dryFrac = Math.min(1, dryMonths / 3.2);
  let overlay = '';

  // Angled coverslip animation cue (tilts from 34 deg down onto drop on water slide)
  if (hasSlip && slotId === 'water' && slipAngle > 0.5) {
    overlay += `<g data-narr="coverslip" transform="translate(84 57) rotate(${(-slipAngle).toFixed(1)}) translate(-84 -57)">`
      + '<line x1="84" y1="56" x2="126" y2="56" stroke="var(--sim-accent)" stroke-width="3.2" stroke-linecap="round"/>'
      + '<line x1="86" y1="53" x2="122" y2="53" stroke="var(--sim-bg-surface)" stroke-width="1.4" opacity="0.85"/>'
      + '<path d="M124 38 Q134 45 129 54" fill="none" stroke="var(--sim-accent)" stroke-width="1.8" stroke-dasharray="3 2"/>'
      + '</g>';
  } else if (slotId === 'water') {
    overlay += '<g data-narr="coverslip">'
      + `<rect x="84" y="15" width="42" height="42" rx="2" fill="none" stroke="var(--sim-accent)" stroke-width="${hasSlip ? 1.8 : 1.5}" ${hasSlip ? 'opacity="0.72"' : 'stroke-dasharray="4 3" opacity="0.55"'}/>`
      + (hasSlip ? '<line x1="88" y1="22" x2="94" y2="18" stroke="var(--sim-bg-surface)" stroke-width="2" stroke-linecap="round" opacity="0.9"/>' : '')
      + '</g>';
  } else if (!hasSlip) {
    overlay += '<rect x="84" y="15" width="42" height="42" rx="2" fill="none" stroke="var(--sim-label-muted)" stroke-width="1.5" stroke-dasharray="4 3" opacity="0.55"/>';
  }

  // Dried stain/salt crystals & microbial rot specks during 0 -> 6 months drying
  if (judged && !verdict.okPerm && steps.length && dryFrac > 0.25) {
    const op = Math.min(1, (dryFrac - 0.2) / 0.55).toFixed(2);
    overlay += `<g opacity="${op}">`
      // Jagged dried salt / stain crystals
      + '<path d="M90 48 L95 45 L93 51 Z M116 24 L121 22 L119 28 Z M112 50 L116 47 L115 53 Z" fill="var(--sim-label)" opacity="0.75"/>'
      // Microbial rot dark specks
      + (dryFrac > 0.48
        ? '<circle cx="99" cy="43" r="2.2" fill="var(--sim-warning)"/><circle cx="111" cy="31" r="2.4" fill="var(--sim-warning)"/><circle cx="104" cy="47" r="1.9" fill="var(--sim-error)"/>'
        : '')
      + '</g>';
  }

  // Wrong-order permanent defect: extra trapped bubbles or smear
  if (judged && !verdict.okPerm && (verdict.key === 'wet-seal' || verdict.key === 'early-slip')) {
    overlay += '<g opacity="0.9">'
      + '<circle cx="95" cy="30" r="5" fill="none" stroke="var(--sim-error)" stroke-width="2"/>'
      + '<circle cx="114" cy="42" r="5.5" fill="none" stroke="var(--sim-error)" stroke-width="2"/>'
      + '<circle cx="106" cy="24" r="3.5" fill="none" stroke="var(--sim-error)" stroke-width="1.8"/>'
      + '</g>';
  } else if (judged && verdict.key === 'smeared') {
    overlay += '<path d="M88 38 Q105 26 122 40 Q105 50 88 38 Z" fill="var(--sim-series-1)" opacity="0.32"/>';
  }

  // Crisp clear gleam on valid 6-month permanent slide
  if (judged && verdict.okPerm) {
    overlay += '<path d="M89 23 L100 18 M112 52 L121 47" stroke="var(--sim-good)" stroke-width="2.4" stroke-linecap="round" opacity="0.9"/>';
  }

  // Empty glass indicator rendered as HTML >= 14px (immune to SVG viewBox downscale at 390px)
  const emptyHtml = !steps.length
    ? '<span class="sb-empty-label" aria-hidden="true">empty slide</span>'
    : '';

  return `<div class="sb-slide-wrap">${baseSvg}`
    + `<svg class="sb-slide-ov" viewBox="0 0 200 72" aria-hidden="true">${overlay}</svg>`
    + emptyHtml
    + '</div>';
}

const CSS = SIM_LOOK_DOM_CSS + `
.sb {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 6px 8px;
  color: var(--sim-label);
  font-family: var(--sim-font);
  box-sizing: border-box;
}
.sb * { box-sizing: border-box; }
.sb-cards {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
  align-items: stretch;
}
.sb-card {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 7px 8px;
  border-radius: var(--sim-radius-md);
  border: var(--sim-border);
  background: var(--sim-bg-surface);
  min-width: 0;
  transition: border-color 0.25s ease, box-shadow 0.25s ease, background-color 0.25s ease;
}
.sb-card.is-sel {
  border-color: var(--sim-accent);
  box-shadow: 0 0 0 2px color-mix(in oklab, var(--sim-accent) 42%, transparent);
}
.sb-card.is-world {
  background: color-mix(in oklab, var(--sim-accent) 8%, var(--sim-bg-surface));
}
.sb-pick {
  display: flex;
  flex-direction: column;
  gap: 4px;
  width: 100%;
  padding: 0;
  border: 0;
  background: none;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
}
.sb-pick:focus-visible,
.sb-chip:focus-visible,
.sb-btn:focus-visible {
  outline: 3px solid var(--sim-accent);
  outline-offset: 2px;
}
.sb-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}
.sb-title {
  font-size: 15px;
  font-weight: 800;
  line-height: 1.15;
  color: var(--sim-label);
}
.sb-tag {
  display: inline-flex;
  align-items: center;
  padding: 2px 8px;
  border-radius: var(--sim-radius-pill);
  border: 1.5px solid var(--sim-stroke);
  font-size: 14px;
  font-weight: 700;
  line-height: 1.1;
  white-space: nowrap;
}
.sb-tag--alive {
  border-color: var(--sim-good);
  background: color-mix(in oklab, var(--sim-good) 20%, var(--sim-bg-surface));
  color: var(--sim-label);
}
.sb-tag--dead {
  border-color: var(--sim-warning);
  background: color-mix(in oklab, var(--sim-warning) 20%, var(--sim-bg-surface));
  color: var(--sim-label);
}
.sb-tag--empty {
  border-style: dashed;
  background: var(--sim-bg-cell);
  color: var(--sim-label-muted);
}
.sb-slide-wrap {
  position: relative;
  width: 100%;
  max-width: 212px;
  aspect-ratio: 200 / 72;
  margin: 0 auto;
}
.sb-slide-wrap > svg {
  display: block;
  width: 100%;
  height: 100%;
}
.sb-slide-ov {
  position: absolute;
  inset: 0;
  pointer-events: none;
}
.sb-empty-label {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  padding-left: 24px;
  font-size: 14px;
  font-weight: 700;
  color: var(--sim-label-muted);
  white-space: nowrap;
  pointer-events: none;
}
.sb-stack {
  font-size: 14px;
  line-height: 1.2;
  color: var(--sim-label-muted);
  min-height: 18px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.sb-stack b {
  color: var(--sim-label);
  font-weight: 700;
}
.sb-verdict {
  margin: 0;
  font-size: 14px;
  line-height: 1.2;
  color: var(--sim-label-muted);
  min-height: 18px;
}
.sb-verdict.is-good {
  color: var(--sim-good);
  font-weight: 800;
}
.sb-verdict.is-bad {
  color: var(--sim-error);
  font-weight: 700;
}
.sb-tray {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding-top: 6px;
  border-top: 1.5px solid var(--sim-stroke);
}
.sb-chips {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 5px;
}
.sb-chip {
  min-height: 44px;
  padding: 4px 6px;
  border-radius: var(--sim-radius-sm);
  border: var(--sim-border);
  background: var(--sim-surface-raised, var(--sim-bg-surface));
  color: var(--sim-label);
  font: 700 14px/1.1 var(--sim-font);
  cursor: pointer;
  text-align: center;
  transition: border-color 0.2s ease, background-color 0.2s ease;
}
.sb-chip:hover:not(:disabled) {
  border-color: var(--sim-accent);
}
.sb-chip:disabled {
  opacity: 0.48;
  cursor: not-allowed;
}
.sb-tray.is-pulse .sb-chip:not(:disabled) {
  border-color: var(--sim-accent);
  background: color-mix(in oklab, var(--sim-accent) 12%, var(--sim-bg-surface));
}
.sb-actions {
  display: flex;
  align-items: center;
  gap: 6px;
}
.sb-btn {
  min-height: 44px;
  padding: 4px 12px;
  border-radius: var(--sim-radius-sm);
  border: var(--sim-border);
  background: var(--sim-bg-surface);
  color: var(--sim-label);
  font: 800 14px/1.1 var(--sim-font);
  cursor: pointer;
  white-space: nowrap;
}
.sb-btn--primary {
  background: var(--sim-accent);
  border-color: var(--sim-accent);
  color: var(--sim-ink-on-accent, var(--sim-bg-deep));
}
.sb-status {
  margin: 0 0 0 auto;
  padding: 4px 8px;
  border-radius: var(--sim-radius-sm);
  border: 1px solid var(--sim-stroke);
  background: var(--sim-bg-surface);
  font-size: 14px;
  font-weight: 700;
  color: var(--sim-label);
  text-align: right;
  font-variant-numeric: tabular-nums;
  line-height: 1.2;
}
@media (prefers-reduced-motion: reduce) {
  .sb-card, .sb-chip { transition: none; }
}
.sim-dom-root--portrait .sb {
  gap: 4px;
  padding: 4px 6px;
}
.sim-dom-root--portrait .sb-cards {
  grid-template-columns: minmax(0, 1fr);
  gap: 4px;
}
.sim-dom-root--portrait .sb-card {
  gap: 3px;
  padding: 5px 7px;
}
.sim-dom-root--portrait .sb-slide-wrap {
  max-width: 148px;
}
.sim-dom-root--portrait .sb-tray {
  gap: 4px;
  padding-top: 4px;
}
.sim-dom-root--portrait .sb-chips {
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 4px;
}
.sim-dom-root--portrait .sb-actions {
  flex-wrap: wrap;
  gap: 4px;
}
.sim-dom-root--portrait .sb-status {
  margin-left: 0;
  width: 100%;
  padding: 3px 6px;
  text-align: left;
}
`;

export class SlideBenchScene extends DomSimulation {
  static WIDTH = 660;
  static HEIGHT = 340;
  static PORTRAIT_WIDTH = 360;
  static PORTRAIT_HEIGHT = 530;
  static FIT = true;
  static CONTINUOUS = false;
  static SETTING = 'lab';
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static CONTROLS = [];
  static ARIA_LABEL = 'Slide bench comparing a temporary water mount and a permanent resin-sealed slide across six months.';

  static WORLDS = {
    'water-today': { label: { en: 'Water mount · today' }, params: { mount: 'water', months: 0 } },
    'water-6mo': { label: { en: 'Water mount · 6 months' }, params: { mount: 'water', months: 6 } },
    'sealed-6mo': { label: { en: 'Permanent · 6 months' }, params: { mount: 'permanent', months: 6 } },
  };

  static outcome({ mount, months }) {
    const alive = mount === 'water' && months === 0 ? 'yes' : 'no';
    const readable = (mount === 'water' && months === 0) || mount === 'permanent' ? 'clear' : 'ruined';
    return { alive: alive, readable: readable };
  }

  async setup() {
    await super.setup();
    this._activeStep = 0;
    this._worldId = 'water-today';
    this._focusMount = 'water';
    this._build = { water: [...CANON_WATER], permanent: [] };
    this._sel = 'water';
    this._judged = false;
    this._months = 0;
    this._slipAngle = 0;
    this._trayPulse = false;
    this._animFrame = 0;
    this._pulseTimer = 0;
    this._celebrated = false;

    this.render({ css: CSS, html: '<div class="sb" data-sb="root"></div>' });
    applyToneInks(this.root);

    this.root.addEventListener('click', (ev) => {
      const btn = ev.target?.closest?.('[data-act]');
      if (!btn || btn.disabled) return;
      this._onAction(btn.dataset.act, btn.dataset.val);
    });

    const initWorld = this.config?.world && SlideBenchScene.WORLDS[this.config.world]
      ? this.config.world
      : null;
    if (initWorld && initWorld !== 'water-today') {
      this.setWorld(initWorld, { source: 'init' });
    } else {
      this.onStep(this.stepIndex ?? 0);
    }
  }

  refreshTheme() {
    super.refreshTheme?.();
    if (this.root) applyToneInks(this.root);
  }

  setWorld(id, opts = {}) {
    return super.setWorld(id, opts);
  }

  applyWorldParams({ mount, months }, id) {
    this._cancelAnims();
    this._worldId = id || this._worldId;
    this._focusMount = mount === 'permanent' ? 'permanent' : 'water';

    if (Number(months) > 0) {
      if (!this._build.water.length) this._build.water = [...CANON_WATER];
      if (!this._build.permanent.length) this._build.permanent = [...CANON_PERM];
      this._judged = true;
      this._sel = null;
      this._slipAngle = 0;
      this._animateDry(0, Number(months));
    } else {
      this._judged = false;
      this._months = 0;
      this._sel = this._focusMount;
      if (!this._build.water.length) this._build.water = [...CANON_WATER];
      this._animateSlipDrop();
    }
  }

  onStep(curStep) {
    this._cancelAnims();
    this._activeStep = curStep;
    if (this.root?.dataset) this.root.dataset.step = String(curStep);

    if (curStep === 0) {
      this._worldId = 'water-today';
      this._focusMount = 'water';
      this._build = { water: [...CANON_WATER], permanent: [] };
      this._sel = 'water';
      this._judged = false;
      this._months = 0;
      this.worldChanged('water-today', SlideBenchScene.WORLDS['water-today'].params, 'beat');
      this._animateSlipDrop();
    } else if (curStep === 1) {
      this._worldId = 'water-today';
      this._focusMount = 'permanent';
      this._build = { water: [...CANON_WATER], permanent: [] };
      this._sel = 'permanent';
      this._judged = false;
      this._months = 0;
      this._slipAngle = 0;
      this._trayPulse = true;
      this.worldChanged('water-today', SlideBenchScene.WORLDS['water-today'].params, 'beat');
      this._paint();
      this.refit?.();
      this._pulseTimer = setTimeout(() => {
        this._trayPulse = false;
        this._paint();
      }, 450);
    } else {
      this._worldId = 'water-6mo';
      this._focusMount = 'water';
      this._build = { water: [...CANON_WATER], permanent: [...CANON_PERM] };
      this._sel = null;
      this._judged = true;
      this._slipAngle = 0;
      this.worldChanged('water-6mo', SlideBenchScene.WORLDS['water-6mo'].params, 'beat');
      this._animateDry(0, 6);
    }
  }

  _onAction(act, val) {
    if (act === 'pick') {
      if (this._judged) return;
      this._sel = val === 'permanent' ? 'permanent' : 'water';
      this._focusMount = this._sel;
      this._paint();
      return;
    }
    if (act === 'step') {
      if (!this._sel || this._judged) return;
      const list = this._build[this._sel];
      if (list.length < 6) list.push(val);
      if (val === 'coverslip' && this._sel === 'water') {
        this._animateSlipDrop();
      } else {
        this._paint();
        this.refit?.();
      }
      return;
    }
    if (act === 'ff') {
      this._cancelAnims();
      if (!this._build.water.length && !this._build.permanent.length) {
        this._build = { water: [...CANON_WATER], permanent: [...CANON_PERM] };
      }
      this._judged = true;
      this._sel = null;
      this._worldId = 'water-6mo';
      this.worldChanged('water-6mo', SlideBenchScene.WORLDS['water-6mo'].params, 'user');
      this._animateDry(0, 6, () => {
        if (!this._celebrated && judgeBuild(this._build.permanent).okPerm) {
          this._celebrated = true;
          const cardEl = this.root?.querySelector?.('[data-narr="perm-slide"]');
          if (cardEl) burst(this.root, 20, cardEl);
        }
      });
      return;
    }
    if (act === 'reset') {
      this._cancelAnims();
      this._build = { water: [], permanent: [] };
      this._sel = 'water';
      this._judged = false;
      this._months = 0;
      this._slipAngle = 0;
      this._worldId = 'water-today';
      this.worldChanged('water-today', SlideBenchScene.WORLDS['water-today'].params, 'user');
      this._paint();
      this.refit?.();
    }
  }

  _cancelAnims() {
    if (this._animFrame && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(this._animFrame);
      this._animFrame = 0;
    }
    if (this._pulseTimer) {
      clearTimeout(this._pulseTimer);
      this._pulseTimer = 0;
    }
    this._trayPulse = false;
  }

  _animateSlipDrop() {
    if (reducedMotion() || typeof requestAnimationFrame !== 'function') {
      this._slipAngle = 0;
      this._paint();
      this.refit?.();
      return;
    }
    const dur = 500;
    let startTs = null;
    this._slipAngle = 34;
    this._paint();
    this.refit?.();
    const tick = (ts) => {
      if (!this.root) { this._animFrame = 0; return; }
      if (startTs === null) startTs = ts;
      const prog = Math.min(1, (ts - startTs) / dur);
      this._slipAngle = 34 * (1 - easeOutCubic(prog));
      this._paint();
      if (prog < 1) {
        this._animFrame = requestAnimationFrame(tick);
      } else {
        this._animFrame = 0;
        this._slipAngle = 0;
        this._paint();
      }
    };
    this._animFrame = requestAnimationFrame(tick);
  }

  _animateDry(fromMo, toMo, onDone) {
    if (reducedMotion() || typeof requestAnimationFrame !== 'function') {
      this._months = toMo;
      this._paint();
      this.refit?.();
      if (onDone) onDone();
      return;
    }
    const dur = 700;
    let startTs = null;
    this._months = fromMo;
    this._paint();
    this.refit?.();
    const tick = (ts) => {
      if (!this.root) { this._animFrame = 0; return; }
      if (startTs === null) startTs = ts;
      const prog = Math.min(1, (ts - startTs) / dur);
      this._months = fromMo + (toMo - fromMo) * easeOutCubic(prog);
      this._paint();
      if (prog < 1) {
        this._animFrame = requestAnimationFrame(tick);
      } else {
        this._animFrame = 0;
        this._months = toMo;
        this._paint();
        if (onDone) onDone();
      }
    };
    this._animFrame = requestAnimationFrame(tick);
  }

  _cardHtml(slotId, title, narrId) {
    const steps = this._build[slotId];
    const tag = liveTag(steps, this._judged);
    const selected = this._sel === slotId;
    const isWorld = (this._worldId === 'sealed-6mo' && slotId === 'permanent')
      || (this._worldId !== 'sealed-6mo' && slotId === 'water' && this._judged);
    const verdict = judgeBuild(steps);

    const stackText = steps.length
      ? steps.map((id) => `<b>${esc(STEP_SHORT[id] || id)}</b>`).join(' → ')
      : 'Tap slide, then steps below';

    let verdictCls = 'sb-verdict';
    let verdictText = 'Ready to build';
    if (this._judged) {
      verdictText = `${verdict.word}: ${verdict.line}`;
      if (verdict.okPerm) verdictCls += ' is-good';
      else if (steps.length) verdictCls += ' is-bad';
    } else if (steps.length) {
      const hasChem = steps.some((id) => CHEMICALS.has(id));
      const seq = steps.join(',');
      if (seq === 'water,coverslip' || seq === 'fix,stain,dehydrate,seal,coverslip') {
        verdictText = 'Angled coverslip · bubbles kept out';
      } else if (hasChem) {
        verdictText = 'Chemicals added · waiting for 6 mo test';
      } else {
        verdictText = 'Water mount in progress';
      }
    }

    const cls = `sb-card${selected ? ' is-sel' : ''}${isWorld ? ' is-world' : ''}`;
    return `<article class="${cls}" data-narr="${narrId}" data-card="${slotId}">
      <button type="button" class="sb-pick" data-act="pick" data-val="${slotId}" aria-pressed="${selected ? 'true' : 'false'}">
        <div class="sb-head">
          <span class="sb-title">${esc(title)}</span>
          <span class="sb-tag sb-tag--${tag.tone}">${esc(tag.text)}</span>
        </div>
        ${slideFigureHtml(slotId, steps, this._judged, this._months, this._slipAngle)}
      </button>
      <div class="sb-stack">${stackText}</div>
      <p class="${verdictCls}">${esc(verdictText)}</p>
    </article>`;
  }

  _paint() {
    const host = this.root?.querySelector?.('[data-sb="root"]');
    if (!host) return;
    const disabled = this._judged || !this._sel;
    const chipsHtml = STEPS.map((item) => (
      `<button type="button" class="sb-chip" data-act="step" data-val="${item.id}"${disabled ? ' disabled' : ''}>${esc(item.label)}</button>`
    )).join('');

    const moText = this._judged
      ? `${Math.round(this._months)} mo elapsed`
      : (this._sel === 'permanent'
        ? 'Fix → Stain → Dehydrate → Seal → Slip'
        : 'Day 0 · lower coverslip at an angle');

    host.innerHTML = `<div class="sb-cards">
        ${this._cardHtml('water', 'Temporary (water)', 'water-slide')}
        ${this._cardHtml('permanent', 'Permanent (resin)', 'perm-slide')}
      </div>
      <div class="sb-tray${this._trayPulse ? ' is-pulse' : ''}" data-narr="step-tray">
        <div class="sb-chips" role="group" aria-label="Slide preparation steps">${chipsHtml}</div>
        <div class="sb-actions">
          <button type="button" class="sb-btn sb-btn--primary" data-act="ff" data-narr="ff-btn">Fast-forward 6 mo</button>
          <button type="button" class="sb-btn" data-act="reset">Reset</button>
          <p class="sb-status">${esc(moText)}</p>
        </div>
      </div>`;
  }

  testState() {
    const wv = judgeBuild(this._build.water);
    const pv = judgeBuild(this._build.permanent);
    const out = SlideBenchScene.outcome(SlideBenchScene.WORLDS[this._worldId]?.params || { mount: 'water', months: 0 });
    return {
      stepIndex: this._activeStep,
      world: this._worldId,
      selected: this._sel,
      judged: this._judged,
      months: Number(this._months.toFixed(2)),
      waterSteps: this._build.water.slice(),
      permSteps: this._build.permanent.slice(),
      verdictWater: this._judged ? wv.key : null,
      verdictPerm: this._judged ? pv.key : null,
      alive: out.alive,
      readable: out.readable,
    };
  }

  destroy() {
    this._cancelAnims();
    super.destroy();
  }
}
