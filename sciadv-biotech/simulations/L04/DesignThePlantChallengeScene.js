// DesignThePlantChallengeScene.js - L04 mini-game@1 (blk-l04-game):
// Three animated crop plots (Cotton with bollworm, Corn with bollworm, White rice lacking
// vitamin A) + gene rack (Bt toxin gene, Beta-carotene genes, No gene) + Plant & Test + Reset.
// Q-63b locked: beta-carotene genes build pigment-making enzymes, never insect toxin or "this protein".
import { GameBoard, mountGame, onTap, finishGame } from 'simulations/base/kit/GameFrame.js';
import {
  loadColors, alpha, mix, darken, rr, font, clamp01, inOutSine, inkOn,
} from 'simulations/base/kit/SimLook.js';
import { burst, emitSolved } from 'simulations/base/kit/SimFind.js';
import {
  bioPalette, isDay, cushionBody, cushionPath, focusGlow,
  drawCottonPlant, drawRicePlant, drawRiceBowl, drawCaterpillar,
} from '../shared/index.js';

const PLOTS = [
  { id: 'cotton', name: 'Cotton', problem: 'Bollworm in bolls', shortProblem: 'Bollworm', match: 'bt', narr: 'cotton-plot' },
  { id: 'corn', name: 'Corn', problem: 'Corn bollworm', shortProblem: 'Bollworm', match: 'bt', narr: 'corn-plot' },
  { id: 'rice', name: 'Rice', problem: 'No vitamin A', shortProblem: 'No vit A', match: 'carotene', narr: 'rice-plot' },
];

const GENES = [
  { id: 'bt', label: 'Bt toxin gene', shortLabel: 'Bt gene' },
  { id: 'carotene', label: 'Beta-carotene genes', shortLabel: 'Beta-carotene' },
  { id: 'none', label: 'No gene', shortLabel: 'No gene' },
];
const GENE_IDS = GENES.map((g) => g.id);
const GENE_BY_ID = Object.fromEntries(GENES.map((g) => [g.id, g]));

const OUTCOMES = {
  cotton: {
    bt: {
      ok: true,
      state: 'ok',
      tag: 'Bolls protected',
      text: 'Bt toxin protein stops caterpillars feeding on cotton bolls.',
    },
    carotene: {
      ok: false,
      state: 'bad',
      tag: 'Still chewed',
      text: 'Bollworms keep feeding \u2014 these genes build pigment-making enzymes, not insect toxin.',
    },
    none: {
      ok: false,
      state: 'warn',
      tag: 'No gene',
      text: 'No gene added \u2014 bollworms keep hollowing cotton bolls.',
    },
  },
  corn: {
    bt: {
      ok: true,
      state: 'ok',
      tag: 'Ears protected',
      text: 'Bt toxin protein stops caterpillars chewing corn leaves and ears.',
    },
    carotene: {
      ok: false,
      state: 'bad',
      tag: 'Still chewed',
      text: 'Bollworms keep feeding \u2014 these genes build pigment-making enzymes, not insect toxin.',
    },
    none: {
      ok: false,
      state: 'warn',
      tag: 'No gene',
      text: 'No gene added \u2014 bollworms keep chewing corn leaves.',
    },
  },
  rice: {
    bt: {
      ok: false,
      state: 'bad',
      tag: 'Stays white',
      text: 'Grain stays white \u2014 Bt toxin gene does not build pigment-making enzymes.',
    },
    carotene: {
      ok: true,
      state: 'ok',
      tag: 'Golden grain',
      text: 'Enzymes build golden beta-carotene pigment inside the rice grain.',
    },
    none: {
      ok: false,
      state: 'warn',
      tag: 'No gene',
      text: 'No gene added \u2014 rice grain stays white with no vitamin A.',
    },
  },
};

const TEST_DUR = 0.95;
const LAND_W = 916;
const LAND_H = 168;
const PORT_W = 640;
const PORT_H = 228;
const DPR = 2;

const CSS = `
.dtp { gap: 5px; padding: 4px 10px; }
.dtp .gm-head { display: none; }
.dtp .dtp-stage {
  position: relative;
  width: 100%;
  flex: 0 0 auto;
  height: auto;
  aspect-ratio: 916 / 168;
  border-radius: var(--sim-radius-md, 12px);
  overflow: hidden;
  border: 2.5px solid color-mix(in oklab, var(--sim-stroke) 55%, transparent);
  background: var(--sim-bg-surface);
}
.dtp .dtp-stage canvas { display: block; width: 100% !important; height: 100% !important; pointer-events: none; }

.dtp .dtp-slots { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
.dtp .dtp-slot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  min-height: 44px;
  padding: 4px 10px;
  font-size: 14px;
  font-weight: 700;
  text-align: left;
}
.dtp .dtp-slot-name {
  color: color-mix(in oklab, var(--sim-label) 78%, var(--sim-label-muted));
  font-size: 14px;
  font-weight: 800;
  white-space: nowrap;
}
.dtp .dtp-slot-val {
  color: var(--sim-label);
  font-size: 14px;
  font-weight: 800;
  white-space: nowrap;
}
.dtp .dtp-slot[data-filled="1"] {
  border-color: var(--sim-accent);
  background: color-mix(in oklab, var(--sim-accent) 16%, var(--sim-bg-surface));
}
.dtp .dtp-slot[data-state="ok"] {
  border-color: var(--sim-good);
  background: color-mix(in oklab, var(--sim-good) 16%, var(--sim-bg-surface));
}
.dtp .dtp-slot[data-state="bad"] {
  border-color: var(--sim-bad);
  background: color-mix(in oklab, var(--sim-bad) 15%, var(--sim-bg-surface));
}
.dtp .dtp-slot[data-state="warn"] {
  border-color: var(--sim-warning);
  background: color-mix(in oklab, var(--sim-warning) 16%, var(--sim-bg-surface));
}

.dtp .dtp-dock {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 8px;
  align-items: center;
}
.dtp .dtp-chips { display: flex; align-items: center; gap: 6px; flex-wrap: nowrap; }
.dtp .dtp-chip {
  min-height: 44px;
  padding: 0 12px;
  font-size: 14px;
  font-weight: 800;
  white-space: nowrap;
}
.dtp .dtp-chip[aria-pressed="true"] {
  background: var(--sim-accent) !important;
  color: var(--sim-ink-on-accent, var(--sim-bg-deep)) !important;
  border-color: color-mix(in oklab, var(--sim-accent) 65%, var(--sim-label)) !important;
}

.dtp .dtp-acts { display: flex; align-items: center; gap: 6px; flex-wrap: nowrap; }
.dtp .dtp-acts .btn {
  min-height: 44px;
  padding: 0 14px;
  font-size: 15px;
  font-weight: 800;
  white-space: nowrap;
}
.dtp .dtp-plant {
  background: var(--sim-accent) !important;
  color: var(--sim-ink-on-accent, var(--sim-bg-deep)) !important;
  border-color: color-mix(in oklab, var(--sim-accent) 65%, var(--sim-label)) !important;
}

.dtp .dtp-foot {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  min-height: 32px;
  padding: 4px 10px;
  border-radius: var(--sim-radius-md, 12px);
  border: var(--sim-border);
  background: var(--sim-bg-surface);
}
.dtp .dtp-status {
  font-size: 14px;
  font-weight: 700;
  color: var(--sim-label);
  margin: 0;
  line-height: 1.25;
}
.dtp .dtp-score {
  font-family: var(--sim-font-display, var(--sim-font));
  font-size: 14px;
  font-weight: 800;
  color: var(--sim-label);
  padding: 2px 9px;
  border-radius: 999px;
  border: 2px solid color-mix(in oklab, var(--sim-stroke) 55%, transparent);
  background: color-mix(in oklab, var(--sim-bg-cell) 55%, var(--sim-bg-surface));
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}
.dtp .dtp-foot[data-state="win"] {
  border-color: var(--sim-good);
  background: color-mix(in oklab, var(--sim-good) 16%, var(--sim-bg-surface));
}
.dtp .dtp-foot[data-state="win"] .dtp-score {
  border-color: var(--sim-good);
  background: var(--sim-good);
  color: var(--sim-ink-on-good, var(--sim-bg-deep));
}
.dtp .dtp-foot[data-state="miss"] {
  border-color: var(--sim-bad);
  background: color-mix(in oklab, var(--sim-bad) 14%, var(--sim-bg-surface));
}

.sim-dom-root--portrait .dtp { padding: 4px 6px; gap: 5px; }
.sim-dom-root--portrait .dtp .dtp-stage { flex: 0 0 auto; height: auto; aspect-ratio: 640 / 228; min-height: 0; }
.sim-dom-root--portrait .dtp .dtp-slots { gap: 5px; }
.sim-dom-root--portrait .dtp .dtp-slot {
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0;
  min-height: 44px;
  padding: 2px 4px;
  text-align: center;
}
.sim-dom-root--portrait .dtp .dtp-dock { grid-template-columns: minmax(0, 1fr); gap: 5px; }
.sim-dom-root--portrait .dtp .dtp-chips { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 5px; }
.sim-dom-root--portrait .dtp .dtp-chip { padding: 0 4px; font-size: 14px; min-height: 44px; white-space: normal; line-height: 1.1; }
.sim-dom-root--portrait .dtp .dtp-acts { display: grid; grid-template-columns: minmax(0, 1.6fr) minmax(0, 1fr); gap: 5px; }
.sim-dom-root--portrait .dtp .dtp-acts .btn { min-height: 44px; padding: 0 8px; font-size: 15px; }
.sim-dom-root--portrait .dtp .dtp-foot { padding: 3px 7px; min-height: 28px; }
`;

function buildHtml() {
  const slotsHtml = PLOTS.map((plot) => `
    <button type="button" class="tap btn dtp-slot" data-dtp-slot="${plot.id}" data-narr="${plot.narr}"
      data-filled="0" data-state="idle" aria-label="Choose gene for ${plot.name} (${plot.problem})">
      <span class="dtp-slot-name">${plot.name}:</span>
      <span class="dtp-slot-val" data-dtp-slot-val="${plot.id}">No gene</span>
    </button>`).join('');

  const chipsHtml = GENES.map((gene) => `
    <button type="button" class="tap btn dtp-chip" data-dtp-chip="${gene.id}" aria-pressed="false">
      ${gene.label}
    </button>`).join('');

  return `<div class="gm dtp">
    <div class="gm-head"><h2>Design the Plant</h2></div>
    <div class="dtp-stage"><canvas data-dtp="cv" aria-hidden="true"></canvas></div>
    <div class="dtp-slots">${slotsHtml}</div>
    <div class="dtp-dock">
      <div class="dtp-chips" role="group" aria-label="Gene rack" data-narr="gene-rack">${chipsHtml}</div>
      <div class="dtp-acts">
        <button type="button" class="tap btn dtp-plant" data-dtp="plant">Plant &amp; Test</button>
        <button type="button" class="tap btn" data-dtp="reset">Reset</button>
      </div>
    </div>
    <div class="dtp-foot" data-dtp="foot" data-state="idle">
      <p class="dtp-status" data-dtp="status" aria-live="polite">Pick a gene chip and tap each field (or tap a field to cycle), then press Plant &amp; Test.</p>
      <span class="dtp-score" data-dtp="score">0 / 3</span>
    </div>
  </div>`;
}

/** Quill corn stalk + broad arching leaves + golden cob with husk & tassel (theme tokens only). */
function drawCornPlant(ctx, x, y, size, opts, cols) {
  const pal = bioPalette(cols);
  const dmg = clamp01(opts.damaged ?? 0);
  const sway = opts.sway ?? 0;
  const leafCol = mix(pal.leaf, mix(cols.s8, cols.waste, 0.5), dmg * 0.5);
  const stalkCol = mix(pal.stem, pal.leaf, 0.35);
  const cobCol = mix(pal.riceGold, cols.waste, dmg * 0.45);
  const topX = sway * size * 0.06;
  const topY = -size * 0.86;

  ctx.save();
  ctx.translate(x, y);

  if (opts.btGlow) {
    focusGlow(ctx, () => { ctx.beginPath(); ctx.arc(0, -size * 0.48, size * 0.32, 0, Math.PI * 2); }, cols.good, 10);
  }

  // Broad arching corn blades
  const blades = [
    [-0.04, -0.22, -0.34, -0.44, -0.44, -0.28],
    [0.04, -0.28, 0.34, -0.52, 0.44, -0.34],
    [-0.03, -0.48, -0.32, -0.74, -0.42, -0.56],
    [0.03, -0.54, 0.30, -0.78, 0.40, -0.60],
  ];
  for (const [x0, y0, cx1, cy1, x1, y1] of blades) {
    const droop = dmg * 0.08 * size;
    const pathFn = () => {
      ctx.beginPath();
      ctx.moveTo(x0 * size, y0 * size);
      ctx.quadraticCurveTo(cx1 * size, cy1 * size, x1 * size, y1 * size + droop);
      ctx.quadraticCurveTo(cx1 * size * 0.8, (cy1 + 0.14) * size + droop, x0 * size, (y0 + 0.09) * size);
      ctx.closePath();
    };
    cushionPath(ctx, pathFn, {
      x: Math.min(x0, x1) * size,
      y: Math.min(cy1, y1) * size,
      w: Math.abs(x1 - x0) * size + 8,
      h: size * 0.3,
    }, leafCol, { lw: 2 });
  }

  // Segmented sturdy stalk
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(topX * 0.4, -size * 0.44, topX, topY);
  ctx.lineCap = 'round';
  ctx.strokeStyle = darken(stalkCol, 0.42);
  ctx.lineWidth = Math.max(8, size * 0.068);
  ctx.stroke();
  ctx.strokeStyle = stalkCol;
  ctx.lineWidth = Math.max(5, size * 0.044);
  ctx.stroke();

  // Top tassel sprays
  ctx.strokeStyle = darken(pal.riceGold, 0.18);
  ctx.lineWidth = 2.2;
  for (const dx of [-0.1, -0.04, 0.03, 0.1]) {
    ctx.beginPath();
    ctx.moveTo(topX, topY);
    ctx.quadraticCurveTo(topX + dx * size * 0.6, topY - size * 0.1, topX + dx * size, topY - size * 0.14);
    ctx.stroke();
  }

  // Plump corn cob angled from right side of stalk
  ctx.save();
  ctx.translate(size * 0.14, -size * 0.44);
  ctx.rotate(0.42);
  const cw = size * 0.14;
  const ch = size * 0.30;
  cushionBody(ctx, -cw * 0.5, -ch * 0.5, cw, ch, cw * 0.46, cobCol, { lw: 2 });
  // Crisp botanical kernel rows (grid lines, never dot pairs)
  ctx.strokeStyle = alpha(darken(cobCol, 0.38), 0.72);
  ctx.lineWidth = 1.2;
  for (let row = -2; row <= 2; row++) {
    const ky = row * ch * 0.14;
    ctx.beginPath();
    ctx.moveTo(-cw * 0.36, ky);
    ctx.lineTo(cw * 0.36, ky);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(0, -ch * 0.38);
  ctx.lineTo(0, ch * 0.24);
  ctx.stroke();
  // Wrapping green husk at cob base
  const huskFn = () => {
    ctx.beginPath();
    ctx.moveTo(-cw * 0.62, ch * 0.08);
    ctx.quadraticCurveTo(0, ch * 0.68, cw * 0.62, ch * 0.08);
    ctx.lineTo(cw * 0.42, ch * 0.56);
    ctx.lineTo(-cw * 0.42, ch * 0.56);
    ctx.closePath();
  };
  cushionPath(ctx, huskFn, { x: -cw * 0.7, y: 0, w: cw * 1.4, h: ch * 0.7 }, leafCol, { lw: 1.8 });

  // Chewed edge notch on right side of cob when damaged
  if (dmg > 0.35) {
    ctx.beginPath();
    ctx.arc(cw * 0.42, -ch * 0.08, cw * 0.26 * dmg, 0, Math.PI * 2);
    ctx.fillStyle = darken(cols.waste, 0.65);
    ctx.fill();
    ctx.strokeStyle = darken(cols.s8, 0.5);
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  ctx.restore();

  ctx.restore();
}

function evaluatePlan(pick) {
  const results = {};
  for (const plot of PLOTS) {
    const geneId = pick[plot.id] || 'none';
    results[plot.id] = { geneId, ...OUTCOMES[plot.id][geneId] };
  }
  const solvedCount = PLOTS.filter((p) => results[p.id].ok).length;
  const allOk = solvedCount === PLOTS.length;

  let summary = '';
  if (allOk) {
    summary = 'All 3 fields solved \u2014 Bt protects cotton and corn; enzymes make golden rice!';
  } else if (pick.cotton === 'carotene' || pick.corn === 'carotene') {
    summary = 'Bollworms keep feeding \u2014 these genes build pigment-making enzymes, not insect toxin.';
  } else if (pick.rice === 'bt') {
    summary = 'Grain stays white \u2014 Bt toxin gene does not build pigment-making enzymes.';
  } else {
    const waiting = PLOTS.filter((p) => !results[p.id].ok).map((p) => p.name);
    summary = `${solvedCount} of 3 fields solved \u2014 ${waiting.join(' & ')} still need the missing gene.`;
  }

  return { results, solvedCount, allOk, summary };
}

export class DesignThePlantChallengeScene extends GameBoard {
  static WIDTH = 940;
  static HEIGHT = 326;
  static PORTRAIT_WIDTH = 340;
  static PORTRAIT_HEIGHT = 354;
  static CONTINUOUS = false;
  static CONTROLS_IN_SIGHT = true;
  static SETTING = 'field';
  static ARIA_LABEL = 'Design the plant challenge: assign Bt toxin gene, Beta-carotene genes, or No gene to Cotton, Corn, and Rice plots, then press Plant and Test to watch each crop react.';
  static OBJECTIVE = {
    prompt: {
      en: 'Give each of the three waiting fields\u2014cotton with bollworm, corn with bollworm, and white rice lacking vitamin A\u2014the gene it lacks so pests stop chewing and the rice turns golden.',
    },
  };
  static WORLDS = {
    'cotton-pest': { label: { en: 'Cotton pest' }, params: { preset: 'cotton-pest' } },
    'rice-vitA': { label: { en: 'Rice vitamin A' }, params: { preset: 'rice-vitA' } },
  };

  constructor(container, config) {
    super(container, config);
    this._resetState();
    this._frameId = 0;
    this._prevTs = 0;
    this._colors = null;
    this._celebrated = false;
  }

  _resetState() {
    this._pick = { cotton: 'none', corn: 'none', rice: 'none' };
    this._selectedGene = null;
    this._preset = null;
    this._playState = 'idle'; // 'idle' | 'running' | 'done'
    this._animT = 0;
    this._results = null;
    this._solvedCount = 0;
    this._verdict = null;
    this._statusText = 'Pick a gene chip and tap each field (or tap a field to cycle), then press Plant & Test.';
  }

  async setup() {
    await super.setup();
    mountGame(this, {
      check: false,
      mascot: false,
      css: CSS,
      onResize: () => this._paintCanvas(),
      html: buildHtml(),
    });

    const q = (sel) => this.root?.querySelector(sel);
    this._cv = q('[data-dtp="cv"]');
    this._plantBtn = q('[data-dtp="plant"]');
    this._resetBtn = q('[data-dtp="reset"]');
    this._footEl = q('[data-dtp="foot"]');
    this._statusEl = q('[data-dtp="status"]');
    this._scoreEl = q('[data-dtp="score"]');

    for (const gene of GENES) {
      const chip = q(`[data-dtp-chip="${gene.id}"]`);
      if (chip) onTap(chip, () => this._onPickGene(gene.id));
    }
    for (const plot of PLOTS) {
      const slot = q(`[data-dtp-slot="${plot.id}"]`);
      if (slot) onTap(slot, () => this._onTapSlot(plot.id));
    }
    if (this._plantBtn) onTap(this._plantBtn, () => this._onPlant());
    if (this._resetBtn) onTap(this._resetBtn, () => this._onReset());

    this._colors = loadColors(this.container || this.root);
    this._syncUi();
    this._paintCanvas();
  }

  refreshTheme() {
    super.refreshTheme();
    this._colors = loadColors(this.container || this.root);
    this._paintCanvas();
  }

  destroy() {
    this._stopLoop();
    super.destroy();
  }

  applyWorldParams(p) {
    if (!p || typeof p !== 'object') return;
    this._stopLoop();
    if (p.preset === 'cotton-pest') {
      this._preset = 'cotton-pest';
      this._pick = { cotton: 'bt', corn: 'bt', rice: 'none' };
    } else if (p.preset === 'rice-vitA') {
      this._preset = 'rice-vitA';
      this._pick = { cotton: 'none', corn: 'none', rice: 'carotene' };
    } else {
      this._preset = p.preset || null;
      for (const plot of PLOTS) {
        if (p[plot.id] && GENE_BY_ID[p[plot.id]]) {
          this._pick[plot.id] = p[plot.id];
        }
      }
    }
    const outcome = evaluatePlan(this._pick);
    this._results = outcome.results;
    this._solvedCount = outcome.solvedCount;
    this._playState = 'done';
    this._animT = 1;
    this._verdict = {
      ok: outcome.allOk,
      rows: PLOTS.map((pl) => ({ id: pl.id, ok: outcome.results[pl.id].ok })),
    };
    this._statusText = outcome.summary;
    this._syncUi();
    this._paintCanvas();
  }

  worldValues() {
    const pestsStopped = this._playState === 'done'
      && Boolean(this._results?.cotton?.ok)
      && Boolean(this._results?.corn?.ok);
    const goldenGrain = this._playState === 'done'
      && Boolean(this._results?.rice?.ok);
    const allSolved = pestsStopped && goldenGrain;
    return {
      ...super.worldValues(),
      preset: this._preset || 'custom',
      pestsStopped,
      goldenGrain,
      allSolved,
    };
  }

  _clearRunOutput() {
    this._stopLoop();
    this._playState = 'idle';
    this._animT = 0;
    this._results = null;
    this._solvedCount = 0;
    this._verdict = null;
  }

  _onPickGene(geneId) {
    this._selectedGene = this._selectedGene === geneId ? null : geneId;
    if (this._selectedGene) {
      this._statusText = `${GENE_BY_ID[this._selectedGene].label} selected \u2014 tap Cotton, Corn, or Rice above to assign it.`;
    } else {
      this._statusText = 'Pick a gene chip and tap a field, or tap any field to cycle genes.';
    }
    this._syncUi();
  }

  _onTapSlot(plotId) {
    if (!(plotId in this._pick)) return;
    if (this._selectedGene) {
      this._pick[plotId] = this._selectedGene;
    } else {
      const idx = GENE_IDS.indexOf(this._pick[plotId]);
      this._pick[plotId] = GENE_IDS[(idx + 1) % GENE_IDS.length];
    }
    this._preset = null;
    this._clearRunOutput();
    const assigned = PLOTS.filter((pl) => this._pick[pl.id] !== 'none').length;
    this._statusText = assigned === PLOTS.length
      ? 'All three fields assigned. Press Plant & Test to watch each crop react.'
      : 'Assign genes to the waiting fields, then press Plant & Test.';
    this._syncUi();
    this._paintCanvas();
  }

  _onReset() {
    this._stopLoop();
    this._resetState();
    this._syncUi();
    this._paintCanvas();
  }

  _onPlant() {
    this._stopLoop();
    const outcome = evaluatePlan(this._pick);
    this._results = outcome.results;
    this._solvedCount = outcome.solvedCount;
    this._outcomeSummary = outcome.summary;
    this._outcomeOk = outcome.allOk;
    this._playState = 'running';
    this._animT = 0;
    this._prevTs = 0;
    this._statusText = 'Growing the three planted fields\u2026';
    this._syncUi();
    this._startLoop();
  }

  _startLoop() {
    this._stopLoop();
    if (typeof requestAnimationFrame !== 'function') {
      this._animT = 1;
      this._completeTest();
      return;
    }
    const tick = (ts) => {
      this._frameId = 0;
      if (this._playState !== 'running' || !this.root) return;
      const dt = this._prevTs ? Math.min(0.05, Math.max(0, (ts - this._prevTs) / 1000)) : 0.016;
      this._prevTs = ts;
      this._animT = clamp01(this._animT + dt / TEST_DUR);
      this._paintCanvas();
      if (this._animT >= 1) {
        this._completeTest();
        return;
      }
      this._frameId = requestAnimationFrame(tick);
    };
    this._frameId = requestAnimationFrame(tick);
  }

  _stopLoop() {
    if (this._frameId && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(this._frameId);
    }
    this._frameId = 0;
  }

  celebrate() {
    if (this._celebrated) return;
    this._celebrated = true;
    try {
      if (this._footEl) burst(this._footEl, 26);
      emitSolved?.('design-the-plant');
    } catch { /* ignore in headless */ }
  }

  _completeTest() {
    this._stopLoop();
    this._playState = 'done';
    this._animT = 1;
    const rows = PLOTS.map((pl) => ({ id: pl.id, ok: Boolean(this._results?.[pl.id]?.ok) }));
    const ok = Boolean(this._outcomeOk);
    this._verdict = ok
      ? { ok: true, rows }
      : { ok: false, rows, hint: this._outcomeSummary };
    this._statusText = this._outcomeSummary;
    this._syncUi();
    this._paintCanvas();
    if (ok) {
      if (this._statusEl) this._statusEl.setAttribute('data-sim-found', '');
      this.celebrate();
      finishGame(this);
    }
    this.requestUiUpdate?.();
  }

  checkObjective() {
    if (this._playState !== 'done' || !this._results || !this._verdict) return null;
    return this._verdict;
  }

  testState() {
    return {
      playState: this._playState,
      planted: this._playState === 'done',
      selectedGene: this._selectedGene,
      pick: { ...this._pick },
      solvedCount: this._solvedCount,
      ok: this._verdict ? this._verdict.ok === true : null,
      celebrated: this._celebrated,
    };
  }

  _syncUi() {
    const q = (sel) => this.root?.querySelector(sel);
    const done = this._playState === 'done';

    for (const plot of PLOTS) {
      const slot = q(`[data-dtp-slot="${plot.id}"]`);
      const valEl = q(`[data-dtp-slot-val="${plot.id}"]`);
      const geneId = this._pick[plot.id] || 'none';
      if (valEl) valEl.textContent = GENE_BY_ID[geneId].shortLabel;
      if (slot) {
        slot.dataset.filled = geneId !== 'none' ? '1' : '0';
        slot.dataset.state = done && this._results ? this._results[plot.id].state : 'idle';
      }
    }

    for (const gene of GENES) {
      const chip = q(`[data-dtp-chip="${gene.id}"]`);
      if (!chip) continue;
      chip.setAttribute('aria-pressed', this._selectedGene === gene.id ? 'true' : 'false');
    }

    if (this._plantBtn) {
      this._plantBtn.disabled = this._playState === 'running';
    }
    if (this._statusEl) {
      this._statusEl.textContent = this._statusText;
    }
    if (this._scoreEl) {
      this._scoreEl.textContent = `${done ? this._solvedCount : 0} / 3`;
    }
    if (this._footEl) {
      if (done && this._verdict) {
        this._footEl.dataset.state = this._verdict.ok ? 'win' : 'miss';
      } else {
        this._footEl.dataset.state = 'idle';
      }
    }
  }

  _paintCanvas() {
    const cv = this._cv;
    if (!cv) return;
    const cols = this._colors || loadColors(this.container || this.root);
    const pal = bioPalette(cols);
    const day = isDay(cols);
    const portrait = Boolean(this.root?.classList?.contains('sim-dom-root--portrait'));
    const W = portrait ? PORT_W : LAND_W;
    const H = portrait ? PORT_H : LAND_H;

    if (cv.width !== W * DPR || cv.height !== H * DPR) {
      cv.width = W * DPR;
      cv.height = H * DPR;
    }
    const ctx = cv.getContext('2d');
    if (!ctx) return;

    ctx.save();
    ctx.scale(DPR, DPR);
    ctx.clearRect(0, 0, W, H);

    // Sky & field horizon backdrop (Quill light/dark safe)
    const skyTop = day ? mix(cols.bgDeep, cols.water, 0.12) : mix(cols.bgDeep, cols.s5, 0.14);
    const skyBot = day ? mix(cols.bgSurface, cols.gold, 0.12) : mix(cols.bgSurface, cols.bgDeep, 0.4);
    const skyGrad = ctx.createLinearGradient(0, 0, 0, H * 0.78);
    skyGrad.addColorStop(0, skyTop);
    skyGrad.addColorStop(1, skyBot);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, W, H);

    const groundY = H * 0.80;
    const soilTop = day ? mix(cols.s8, cols.bgSurface, 0.56) : mix(cols.s8, cols.bgDeep, 0.65);
    const soilBot = day ? mix(cols.s8, cols.waste, 0.55) : darken(soilTop, 0.35);
    const soilGrad = ctx.createLinearGradient(0, groundY, 0, H);
    soilGrad.addColorStop(0, soilTop);
    soilGrad.addColorStop(1, soilBot);
    ctx.fillStyle = soilGrad;
    ctx.fillRect(0, groundY, W, H - groundY);

    ctx.strokeStyle = alpha(cols.stroke, 0.4);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, groundY);
    ctx.lineTo(W, groundY);
    ctx.stroke();

    const padX = portrait ? 10 : 14;
    const gap = portrait ? 10 : 14;
    const bayW = (W - padX * 2 - gap * 2) / 3;
    const bayTop = portrait ? 5 : 5;
    const bayH = H - bayTop - 5;
    const ease = inOutSine(this._animT);
    const active = this._playState !== 'idle';

    const titleFont = portrait ? 26 : 20;
    const tagFont = portrait ? 21 : 17;
    const pillH = portrait ? 30 : 24;

    PLOTS.forEach((plot, idx) => {
      const bx = padX + idx * (bayW + gap);
      const cx = bx + bayW * 0.5;
      const geneId = this._pick[plot.id] || 'none';
      const res = active && this._results ? this._results[plot.id] : null;

      // Subtle bay card rim
      let rimCol = alpha(cols.stroke, 0.35);
      if (this._playState === 'done' && res) {
        rimCol = res.state === 'ok' ? cols.good : res.state === 'bad' ? cols.bad : cols.warning;
      } else if (geneId !== 'none') {
        rimCol = cols.accent;
      }
      rr(ctx, bx, bayTop, bayW, bayH, 12);
      ctx.fillStyle = alpha(cols.bgSurface, day ? 0.24 : 0.16);
      ctx.fill();
      ctx.strokeStyle = rimCol;
      ctx.lineWidth = this._playState === 'done' && res ? 3 : 2;
      ctx.stroke();

      // Top title pill
      const headText = plot.name;
      ctx.font = font(cols, 800, titleFont, true);
      const headW = Math.min(bayW - 14, ctx.measureText(headText).width + (portrait ? 24 : 22));
      const headBg = day ? mix(cols.bgSurface, cols.bgDeep, 0.18) : mix(cols.bgSurface, cols.stroke, 0.28);
      rr(ctx, cx - headW * 0.5, bayTop + 4, headW, pillH, pillH * 0.5);
      ctx.fillStyle = headBg;
      ctx.fill();
      ctx.strokeStyle = alpha(cols.stroke, 0.45);
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.fillStyle = inkOn(cols, headBg);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(headText, cx, bayTop + 4 + pillH * 0.52);

      // Animated biology per plot (clear of top title pill and bottom soil badge)
      const sway = active ? Math.sin(this._animT * Math.PI * 3 + idx) * 0.28 : 0;
      const plantY = groundY - 2;

      if (plot.id === 'cotton') {
        const isBt = geneId === 'bt';
        const damaged = active
          ? (isBt ? 0.72 * (1 - ease) : 0.72 + 0.22 * ease)
          : 0.72;
        const sickT = active && isBt ? ease : 0;
        const crawlT = active && !isBt ? this._animT * 2.2 : 0.25;
        const plantSize = portrait ? 116 : 96;
        drawCottonPlant(ctx, cx - bayW * 0.10, plantY, plantSize, {
          damaged,
          btGlow: active && isBt && ease > 0.2,
          sway,
          bolls: 4,
        }, cols);
        const catX = cx + bayW * 0.22 + (active && !isBt ? Math.sin(this._animT * Math.PI * 2) * 5 : 0);
        const catY = plantY - plantSize * (0.48 - sickT * 0.34);
        drawCaterpillar(ctx, catX, catY, portrait ? 72 : 62, {
          crawlT,
          sickT,
          facing: -1,
        }, cols);
      } else if (plot.id === 'corn') {
        const isBt = geneId === 'bt';
        const damaged = active
          ? (isBt ? 0.72 * (1 - ease) : 0.72 + 0.22 * ease)
          : 0.72;
        const sickT = active && isBt ? ease : 0;
        const crawlT = active && !isBt ? this._animT * 2.4 : 0.4;
        const plantSize = portrait ? 112 : 92;
        drawCornPlant(ctx, cx - bayW * 0.10, plantY, plantSize, {
          damaged,
          btGlow: active && isBt && ease > 0.2,
          sway,
        }, cols);
        const catX = cx + bayW * 0.22 + (active && !isBt ? Math.cos(this._animT * Math.PI * 2) * 5 : 0);
        const catY = plantY - plantSize * (0.44 - sickT * 0.32);
        drawCaterpillar(ctx, catX, catY, portrait ? 72 : 62, {
          crawlT,
          sickT,
          facing: -1,
        }, cols);
      } else {
        const isGold = geneId === 'carotene';
        const isBt = geneId === 'bt';
        const goldT = active && isGold ? ease : 0;
        const plantSize = portrait ? 114 : 94;
        if (active && isBt && ease > 0.2) {
          focusGlow(ctx, () => {
            ctx.beginPath();
            ctx.arc(cx - bayW * 0.16, plantY - plantSize * 0.45, plantSize * 0.28, 0, Math.PI * 2);
          }, cols.good, 8);
        }
        drawRicePlant(ctx, cx - bayW * 0.16, plantY, plantSize, {
          goldT,
          sway,
          stems: 3,
        }, cols);
        if (goldT > 0.35) {
          focusGlow(ctx, () => {
            ctx.beginPath();
            ctx.arc(cx + bayW * 0.20, plantY - (portrait ? 24 : 22), portrait ? 36 : 30, 0, Math.PI * 2);
          }, pal.riceGold, 10);
        }
        drawRiceBowl(ctx, cx + bayW * 0.20, plantY - (portrait ? 18 : 16), portrait ? 86 : 76, {
          goldT,
        }, cols);
      }

      // Bottom status badge inside soil band (problem before test -> outcome after test)
      const badgeText = this._playState === 'done' && res ? res.tag : (portrait ? plot.shortProblem : plot.problem);
      let badgeBg = day ? mix(cols.bgSurface, cols.bgDeep, 0.12) : mix(cols.bgSurface, cols.stroke, 0.26);
      if (this._playState === 'done' && res) {
        badgeBg = res.state === 'ok' ? cols.good : res.state === 'bad' ? cols.bad : cols.warning;
      }
      let bFont = tagFont;
      ctx.font = font(cols, 800, bFont, false);
      while (bFont > 15 && ctx.measureText(badgeText).width > bayW - 22) {
        bFont -= 1;
        ctx.font = font(cols, 800, bFont, false);
      }
      const badgeW = Math.min(bayW - 10, ctx.measureText(badgeText).width + (portrait ? 18 : 20));
      const badgeH = portrait ? 28 : 24;
      const badgeY = H - badgeH - 5;
      rr(ctx, cx - badgeW * 0.5, badgeY, badgeW, badgeH, badgeH * 0.5);
      ctx.fillStyle = badgeBg;
      ctx.fill();
      ctx.strokeStyle = alpha(cols.stroke, 0.45);
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = inkOn(cols, badgeBg);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(badgeText, cx, badgeY + badgeH * 0.52);
    });

    ctx.restore();
  }
}
