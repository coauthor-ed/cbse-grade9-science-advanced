// OilSpillScene.js - L03 blk-l03-s05 (3 beats + simulation.whatIf) & q-l03-e01 (setup, cardBeat 0/1/2).
// Compares Pseudomonas bioremediation (oil remaining 100% -> 8%, fish safe 95%)
// against chemical dispersant (oil remaining stays 96% as suspended droplets, fish drops 95% -> 25%).
// Pure static outcome(params), WORLDS, SEEKABLE + narrationSeek (no hostRole==='setup' beat-0 clamp).
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  W, alpha, mix, darken, lighten, inkOn, pill, drawBackdrop, drawCard, drawMeter,
  clamp01, lerp, inOutSine, rr, font,
} from 'simulations/base/kit/SimLook.js';
import {
  TAU, bioPalette, cushionBody, cushionDisc, drawOilSlick, drawBacterium,
} from '../shared/index.js';

const H = 420;

const BEAT_3 = [
  [{ idx: 0, dwellMs: null }], // B0: Untouched crude oil slick at week 0
  [{ idx: 1, dwellMs: null }], // B1: Pseudomonas route (weeks 0->6, oil 100->8%, fish safe 95%)
  [{ idx: 2, dwellMs: null }], // B2: Chemical dispersant (weeks 0->6, oil 100->96%, fish 95->25%)
];

const BEAT_1 = [[{ idx: 0, dwellMs: null }]];

// Pure shared model for both draw() and static outcome(params)
function oilMetrics(route, weeks) {
  const r = route === 'chemical' ? 'chemical' : 'microbes';
  const w = Math.max(0, Math.min(6, Number.isFinite(Number(weeks)) ? Number(weeks) : 0));
  const frac = w / 6;
  if (r === 'chemical') {
    const oilRemaining = Math.round(100 - 4 * frac); // 100% -> 96% (oil scattered, not destroyed)
    const oilBrokenDown = 100 - oilRemaining;        // 0% -> 4%
    const fishSafe = Math.round(95 - 70 * frac);     // 95% -> 25% (Harmed)
    return { route: r, weeks: w, frac, oilRemaining, oilBrokenDown, fishSafe };
  }
  const oilRemaining = Math.round(100 - 92 * frac);  // 100% -> 8% (digested by Pseudomonas)
  const oilBrokenDown = 100 - oilRemaining;          // 0% -> 92%
  const fishSafe = 95;                               // Safe (95%) throughout
  return { route: r, weeks: w, frac, oilRemaining, oilBrokenDown, fishSafe };
}

const RIVER_BOX = { x: 16, y: 58, w: 422, h: 344 };
const PANEL = { x: 452, y: 58, w: 212, h: 344 };

const FISH_SEEDS = [
  { ux: 0.2, uy: 0.72, dir: 1 },
  { ux: 0.42, uy: 0.82, dir: -1 },
  { ux: 0.64, uy: 0.74, dir: 1 },
  { ux: 0.82, uy: 0.83, dir: -1 },
  { ux: 0.3, uy: 0.9, dir: 1 },
  { ux: 0.72, uy: 0.91, dir: -1 },
];

export class OilSpillScene extends SimScene {
  static WIDTH = W;
  static HEIGHT = H;
  static VISUAL_PROFILE = 'rich';
  static SETTING = 'water';
  static CONTINUOUS = false;
  static CONTROLS_IN_SIGHT = true;
  static SEEKABLE = true;
  static NOTE_STAGE = -1;
  static BEAT_STEP_MAP = BEAT_3;
  static BEAT_MAPS = {
    1: BEAT_1,
    3: BEAT_3,
    [Number.MAX_SAFE_INTEGER]: BEAT_1,
  };
  static ARIA_LABEL = 'A river oil slick comparing Pseudomonas bacteria that digest oil from 100 percent down to 8 percent while keeping fish safe at 95 percent, against a chemical dispersant that scatters oil into droplets leaving 96 percent lingering while fish safety drops to 25 percent.';

  static CONTROLS = [
    {
      type: 'segmented',
      id: 'route',
      label: 'Route',
      options: [
        { value: 'microbes', label: 'Pseudomonas' },
        { value: 'chemical', label: 'Chemical' },
      ],
      value: 'microbes',
    },
    { type: 'slider', id: 'weeks', label: 'Weeks', min: 0, max: 6, step: 1, value: 0 },
    { type: 'button', id: 'run', label: 'Run 6 weeks' },
  ];

  static WORLDS = {
    microbes: {
      label: { en: 'Microbes' },
      params: { route: 'microbes', weeks: 6 },
    },
    chemical: {
      label: { en: 'Chemical' },
      params: { route: 'chemical', weeks: 6 },
    },
  };

  static outcome(params = {}) {
    const m = oilMetrics(params.route ?? 'microbes', params.weeks ?? 0);
    return {
      oilBrokenDown: m.oilBrokenDown,
      fishSafe: m.fishSafe,
    };
  }

  constructor(container, config) {
    super(container, config);
    this._route = 'microbes';
    this._routeChosen = false;
    this._week = 0;
    this._spraying = false;
    this._animFrom = 0;
    this._animTo = 0;
    this._animElapsed = 0;
    this._animDur = 0;
    this._wavePhase = 0;
  }

  noteRows() { return []; }

  narrParts() {
    return {
      'slick': [RIVER_BOX.x, RIVER_BOX.y + 62, RIVER_BOX.w, 200],
      'microbes': [RIVER_BOX.x, RIVER_BOX.y, RIVER_BOX.w, 128],
      'oil_meter': [PANEL.x + 8, PANEL.y + 12, PANEL.w - 16, 106],
      'chemical': [RIVER_BOX.x, RIVER_BOX.y, RIVER_BOX.w, 260],
      'fish': [PANEL.x + 8, PANEL.y + 126, PANEL.w - 16, 108],
    };
  }

  // SEEKABLE hook for q-l03-e01 cardBeat 0/1/2 (delegates to SimScene's onBeatChange without clamping setup to 0)
  narrationSeek(beat) {
    const b = Math.max(0, Math.min(2, Number.isFinite(Number(beat)) ? Math.trunc(Number(beat)) : 0));
    super.onBeatChange(b, 3);
  }

  seek(beat, _ms) {
    this.narrationSeek(beat);
  }

  _startSweep(fromW, toW, durSec) {
    this._animFrom = fromW;
    this._animTo = toW;
    this._animDur = Math.max(0.01, durSec);
    this._animElapsed = 0;
    this._week = fromW;
    if (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this._animElapsed = this._animDur;
      this._week = toW;
      this._wavePhase = 0.6;
    } else {
      this.animateFor(this._animDur * 1000 + 350);
    }
  }

  enter(stage) {
    const isSetup = this.hostRole === 'setup';
    if (stage === 0) {
      this._route = 'microbes';
      this._routeChosen = false;
      this._spraying = false;
      this._startSweep(0, 0, 1.4); // gentle wave settle at week 0
    } else if (stage === 1) {
      this._route = 'microbes';
      this._routeChosen = true;
      this._spraying = true;
      this._startSweep(0, isSetup ? 2 : 6, isSetup ? 1.6 : 2.0);
    } else if (isSetup) {
      // q-l03-e01 cardBeat 2 (s3/s4): Pseudomonas digests slick to week 6
      this._route = 'microbes';
      this._routeChosen = true;
      this._spraying = true;
      this._startSweep(2, 6, 1.8);
    } else {
      // blk-l03-s05 beat 2: chemical dispersant scatters oil (96% lingers) & harms fish (25%)
      this._route = 'chemical';
      this._routeChosen = true;
      this._spraying = true;
      this._startSweep(0, 6, 2.0);
    }
    this.requestUiUpdate?.();
  }

  update(dt) {
    if (this._animElapsed < this._animDur) {
      this._animElapsed = Math.min(this._animDur, this._animElapsed + dt);
      const u = clamp01(this._animElapsed / Math.max(0.01, this._animDur));
      const eased = inOutSine(u);
      this._week = lerp(this._animFrom, this._animTo, eased);
      this._wavePhase = eased * 1.4;
      if (this._animElapsed >= this._animDur) {
        this._week = this._animTo;
        this.requestUiUpdate?.();
      }
    }
  }

  busy() {
    return this._animElapsed < this._animDur;
  }

  applyWorldParams(params, worldId) {
    if (!params) return;
    if (params.route === 'chemical' || params.route === 'microbes') {
      this._route = params.route;
    } else if (worldId === 'chemical' || worldId === 'microbes') {
      this._route = worldId;
    }
    this._routeChosen = true;
    const targetW = params.weeks !== undefined
      ? Math.max(0, Math.min(6, Number(params.weeks)))
      : 6;
    this._spraying = targetW > 0 || this._route === 'chemical' || this.stage > 0;
    this._startSweep(0, targetW, targetW > 0 ? 2.4 : 0.8);
    this.requestUiUpdate?.();
  }

  worldValues() {
    const m = oilMetrics(this._route, Math.round(this._week));
    return {
      ...super.worldValues(),
      route: m.route,
      weeks: m.weeks,
      oilRemaining: m.oilRemaining,
      oilBrokenDown: m.oilBrokenDown,
      fishSafe: m.fishSafe,
    };
  }

  getControlValue(id) {
    if (id === 'route') return this._route;
    if (id === 'weeks') return Math.round(this._animTo);
    return super.getControlValue(id);
  }

  onControlChange(id, v) {
    if (!this._guard(id)) return;
    if (id === 'route') {
      this._route = v === 'chemical' ? 'chemical' : 'microbes';
      this._routeChosen = true;
      this._spraying = this._week > 0;
      this._animFrom = this._week;
      this._animTo = this._week;
      this._animElapsed = this._animDur;
      this.animateFor(180);
    } else if (id === 'weeks') {
      const nextW = Math.max(0, Math.min(6, Number(v) || 0));
      this._week = nextW;
      this._routeChosen = true;
      this._spraying = nextW > 0;
      this._animFrom = nextW;
      this._animTo = nextW;
      this._animElapsed = this._animDur;
      this.animateFor(180);
    } else if (id === 'run') {
      this._routeChosen = true;
      this._spraying = true;
      this._startSweep(0, 6, 2.0);
    }
    this.requestUiUpdate?.();
  }

  // ---- Drawing ---------------------------------------------------------------

  draw(ctx, c) {
    const pal = bioPalette(c);
    const m = oilMetrics(this._route, this._week);
    const showMicrobes = (this._spraying || this._routeChosen) && this._route === 'microbes';
    const showChemical = (this._spraying || this._routeChosen) && this._route === 'chemical';
    const activeMicrobes = this._spraying && this._route === 'microbes';
    const activeChemical = this._spraying && this._route === 'chemical';
    const eatT = activeMicrobes ? m.frac : 0;
    const dispT = activeChemical ? m.frac : 0;

    drawBackdrop(ctx, c, 'water', { t: 0 });
    this._drawHeader(ctx, c, pal, m, showMicrobes, showChemical);
    this._drawRiverStage(ctx, c, pal, m, eatT, dispT, showMicrobes, showChemical, activeMicrobes);
    this._drawReadingsCard(ctx, c, pal, m, showMicrobes, showChemical, activeMicrobes, activeChemical);
  }

  _drawHeader(ctx, c, pal, m, showMicrobes, showChemical) {
    const title = showChemical
      ? 'Chemical dispersant'
      : (showMicrobes ? 'Pseudomonas spray' : 'River oil spill');
    const bg = showChemical
      ? (pal.day ? darken(c.bad, 0.1) : c.bad)
      : (showMicrobes ? (pal.day ? darken(c.good, 0.12) : c.good) : c.raised);
    const ink = (showChemical || showMicrobes) ? inkOn(c, bg) : c.label;
    pill(ctx, c, title, 16, 28, { align: 'left', bg, ink, size: 25 });

    const wkTxt = `Week ${Math.round(this._week)} of 6`;
    pill(ctx, c, wkTxt, W - 16, 28, { align: 'right', bg: c.bgSurface, ink: c.label, size: 25 });
  }

  _drawRiverStage(ctx, c, pal, m, eatT, dispT, showMicrobes, showChemical, activeMicrobes) {
    const rx = RIVER_BOX.x;
    const ry = RIVER_BOX.y;
    const rw = RIVER_BOX.w;
    const rh = RIVER_BOX.h;

    // Grassy riverbank & spray rig sky strip
    rr(ctx, rx, ry, rw, 86, 14);
    ctx.fillStyle = pal.day ? mix(c.setSkyLow, c.bgSurface, 0.45) : mix(c.bgDeep, c.bgSurface, 0.35);
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.45);
    ctx.lineWidth = 2;
    ctx.stroke();

    // Riverbank green verge along bottom of top strip
    ctx.fillStyle = pal.day ? mix(c.good, c.bgSurface, 0.52) : mix(c.good, c.bgDeep, 0.58);
    rr(ctx, rx + 2, ry + 62, rw - 4, 24, 6);
    ctx.fill();

    // Spray boom & mist when a route is selected or active
    this._drawSprayRig(ctx, c, pal, showMicrobes, showChemical, this._spraying, m.frac);

    // Main river cross-section using shared cast drawOilSlick
    const slickH = rh - 76;
    const slickCy = ry + 76 + slickH / 2;
    const slickRect = drawOilSlick(ctx, rx + rw / 2, slickCy, rw, {
      height: slickH,
      eatT,
      disperseT: dispT,
      waveT: this._wavePhase,
      microbes: activeMicrobes,
    }, c);

    // Subtle murky tint in chemical mode showing dispersant toxicity
    if (dispT > 0.05) {
      ctx.save();
      rr(ctx, slickRect.x + 2, slickRect.surfY, slickRect.w - 4, slickRect.y + slickRect.h - slickRect.surfY - 2, 10);
      ctx.fillStyle = alpha(c.bad, 0.14 * dispT);
      ctx.fill();
      ctx.restore();
    }

    // River fish icons inside lower water column
    this._drawFish(ctx, c, pal, slickRect, m.fishSafe, dispT);
  }

  _drawSprayRig(ctx, c, pal, showMicrobes, showChemical, spraying, frac) {
    const bx = RIVER_BOX.x + 14;
    const by = RIVER_BOX.y + 12;
    const nozzleX = RIVER_BOX.x + RIVER_BOX.w * 0.5;
    const nozzleY = RIVER_BOX.y + 42;

    if (!showMicrobes && !showChemical) {
      // Quiet standby badge
      pill(ctx, c, 'Pick a route & run', RIVER_BOX.x + RIVER_BOX.w / 2, RIVER_BOX.y + 34, {
        align: 'center',
        bg: c.bgSurface,
        ink: c.label,
        size: 24,
      });
      return;
    }

    const col = showMicrobes ? pal.bacterium : c.bad;
    // Pipe arm from left bank to spray nozzle
    cushionBody(ctx, bx, nozzleY - 12, nozzleX - bx, 12, 6, pal.steel, { lw: 2 });
    cushionBody(ctx, nozzleX - 18, nozzleY - 16, 36, 26, 8, col, { lw: 2.2 });

    // Mist cone when spraying
    if (spraying) {
      const mistAlpha = 0.25 + 0.35 * (1 - frac * 0.4);
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(nozzleX - 10, nozzleY + 10);
      ctx.lineTo(nozzleX - 78, nozzleY + 62);
      ctx.lineTo(nozzleX + 78, nozzleY + 62);
      ctx.lineTo(nozzleX + 10, nozzleY + 10);
      ctx.closePath();
      ctx.fillStyle = alpha(col, mistAlpha);
      ctx.fill();
      ctx.restore();
    }

    // Small cast bacterium icon beside Pseudomonas nozzle
    if (showMicrobes) {
      drawBacterium(ctx, nozzleX + 72, by + 26, 66, {
        plasmids: 1,
        flagellum: true,
        waveT: this._wavePhase,
      }, c);
    } else {
      // Warning bottle glyph for chemical dispersant
      cushionBody(ctx, nozzleX + 48, by + 8, 34, 42, 7, c.bad, { lw: 2.2 });
      cushionBody(ctx, nozzleX + 56, by + 2, 18, 9, 3, darken(c.bad, 0.3), { lw: 1.8 });
      ctx.font = font(c, 800, 22, true);
      ctx.fillStyle = inkOn(c, c.bad);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('!', nozzleX + 65, by + 31);
    }
  }

  _drawFish(ctx, c, pal, rect, fishSafe, dispT) {
    const harmedRatio = clamp01((95 - fishSafe) / 70);
    for (let i = 0; i < FISH_SEEDS.length; i++) {
      const f = FISH_SEEDS[i];
      const fx = rect.x + f.ux * rect.w;
      const baseFy = rect.y + f.uy * rect.h;
      // In chemical mode, 4 of 6 fish tilt and sink as fishSafe falls
      const isAffected = i < 4;
      const sink = isAffected ? harmedRatio * 14 : 0;
      const fy = Math.min(rect.y + rect.h - 16, baseFy + sink);
      const tilt = isAffected ? harmedRatio * 0.65 * f.dir : 0;
      const bodyCol = isAffected && harmedRatio > 0.35
        ? mix(c.gold, c.waste, harmedRatio * 0.7)
        : c.gold;
      const fishAlpha = isAffected ? (1 - harmedRatio * 0.45) : 1;

      ctx.save();
      ctx.globalAlpha = fishAlpha;
      ctx.translate(fx, fy);
      ctx.rotate(tilt);
      if (f.dir < 0) ctx.scale(-1, 1);

      // Tail fin
      ctx.beginPath();
      ctx.moveTo(-13, 0);
      ctx.lineTo(-24, -8);
      ctx.lineTo(-24, 8);
      ctx.closePath();
      ctx.fillStyle = darken(bodyCol, 0.14);
      ctx.fill();
      ctx.strokeStyle = darken(bodyCol, 0.45);
      ctx.lineWidth = 2;
      ctx.stroke();

      // Chunky cushioned fish body
      ctx.beginPath();
      ctx.ellipse(0, 0, 16, 8.5, 0, 0, TAU);
      ctx.fillStyle = bodyCol;
      ctx.fill();
      ctx.strokeStyle = darken(bodyCol, 0.45);
      ctx.lineWidth = 2.2;
      ctx.stroke();

      // Top highlight streak
      ctx.beginPath();
      ctx.ellipse(-2, -3, 8, 2.2, 0, 0, TAU);
      ctx.fillStyle = alpha(lighten(bodyCol, 0.45), 0.7);
      ctx.fill();

      // Natural tiny eye dot (no cartoon face)
      ctx.beginPath();
      ctx.arc(8, -2, 2, 0, TAU);
      ctx.fillStyle = pal.day ? darken(bodyCol, 0.68) : c.bgDeep;
      ctx.fill();
      ctx.restore();
    }
    void dispT;
  }

  _drawReadingsCard(ctx, c, pal, m, showMicrobes, showChemical, activeMicrobes, activeChemical) {
    drawCard(ctx, c, PANEL.x, PANEL.y, PANEL.w, PANEL.h, 1, {
      accent: showChemical ? c.bad : (showMicrobes ? c.good : c.water),
    });

    const lx = PANEL.x + 14;
    const bw = PANEL.w - 28;

    // 1. Oil left (%)
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.font = font(c, 700, 25, false);
    ctx.fillStyle = c.label;
    ctx.fillText('Oil left', lx, PANEL.y + 38);

    const oilCol = m.oilRemaining <= 25 ? c.good : (m.oilRemaining <= 65 ? c.s2 : c.bad);
    ctx.font = font(c, 800, 30, true);
    ctx.fillStyle = pal.day ? darken(oilCol, 0.18) : lighten(oilCol, 0.15);
    ctx.fillText(`${m.oilRemaining}%`, lx, PANEL.y + 74);

    drawMeter(ctx, c, lx, PANEL.y + 86, bw, 16, m.oilRemaining / 100, { fill: oilCol });

    // 2. Fish safety (%)
    ctx.font = font(c, 700, 25, false);
    ctx.fillStyle = c.label;
    ctx.fillText('Fish safety', lx, PANEL.y + 150);

    const fishCol = m.fishSafe >= 80 ? c.good : (m.fishSafe >= 50 ? c.s2 : c.bad);
    const fishWord = m.fishSafe >= 80 ? 'Safe' : (m.fishSafe >= 50 ? 'Stressed' : 'Harmed');
    ctx.font = font(c, 800, 26, true);
    ctx.fillStyle = pal.day ? darken(fishCol, 0.18) : lighten(fishCol, 0.15);
    ctx.fillText(`${fishWord} ${m.fishSafe}%`, lx, PANEL.y + 186);

    drawMeter(ctx, c, lx, PANEL.y + 198, bw, 16, m.fishSafe / 100, { fill: fishCol });

    // 3. Clean display-only 7-week progress dots (zero overlapping knob!)
    ctx.font = font(c, 700, 24, false);
    ctx.fillStyle = c.label;
    ctx.fillText(`Weeks: ${Math.round(this._week)}/6`, lx, PANEL.y + 252);

    const trackY = PANEL.y + 272;
    ctx.strokeStyle = c.track;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(lx + 8, trackY);
    ctx.lineTo(lx + bw - 8, trackY);
    ctx.stroke();

    const activeDotCol = activeChemical ? c.bad : c.good;
    for (let i = 0; i <= 6; i++) {
      const dx = lx + 8 + (i / 6) * (bw - 16);
      const reached = i <= Math.round(this._week);
      cushionDisc(ctx, dx, trackY, reached ? 7 : 5, reached ? activeDotCol : c.raised, {
        lw: 1.6,
        hi: false,
      });
    }

    // 4. Bottom outcome verdict pill (high contrast inkOn)
    let badgeTxt = 'Ready at week 0';
    let badgeBg = c.raised;
    let badgeInk = c.label;
    if (activeMicrobes && this._week >= 1) {
      badgeTxt = this._week >= 5 ? 'Oil digested' : 'Microbes eating';
      badgeBg = pal.day ? darken(c.good, 0.14) : c.good;
      badgeInk = inkOn(c, badgeBg);
    } else if (activeChemical && this._week >= 1) {
      badgeTxt = 'Oil still lingers';
      badgeBg = pal.day ? darken(c.bad, 0.1) : c.bad;
      badgeInk = inkOn(c, badgeBg);
    }
    pill(ctx, c, badgeTxt, PANEL.x + PANEL.w / 2, PANEL.y + PANEL.h - 26, {
      align: 'center',
      bg: badgeBg,
      ink: badgeInk,
      size: 24,
    });
  }

  testState() {
    const m = oilMetrics(this._route, Math.round(this._week));
    return {
      stage: this.stage,
      hostRole: this.hostRole ?? 'explain',
      route: m.route,
      weeks: m.weeks,
      oilRemaining: m.oilRemaining,
      oilBrokenDown: m.oilBrokenDown,
      fishSafe: m.fishSafe,
      spraying: this._spraying,
    };
  }
}
