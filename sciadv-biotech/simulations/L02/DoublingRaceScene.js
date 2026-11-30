// DoublingRaceScene.js - L02 blk-l02-s02 (explain, 3 beats), blk-l02-d01 (detour, 1 beat, no-limit),
// q-l02-g01 (predict-grid reveal: "worlds"), and q-l02-w01 (whatIf world: "no-limit").
// Shows animated binary fission (1 -> 2 -> 4 -> 8 -> 16.8M in 8 h vs 1 human cell),
// WORLDS switching (warm-bact, cool-bact, human-cell, no-limit), and Beat 2 DNA duplication + 5 properties.
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  mix, alpha, darken, lighten, pill, drawBackdrop, drawCard,
  drawShadow, clamp01, lerp, inOutSine, rr, font,
} from 'simulations/base/kit/SimLook.js';
import {
  TAU, bioPalette, cushionBody, cushionDisc,
  drawMicrobeDivision, drawDnaStrand, drawPlasmidRing, drawScaleBadge,
} from '../shared/index.js';

const W = 680;
const H = 340;

const BEAT_3 = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
];

const BEAT_2 = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
];

const BEAT_1 = [
  [{ idx: 1, dwellMs: null }],
];

const BEAT_DUR = [2.4, 3.6, 2.4];

const GROWTH_PROPS = [
  'Doubles every 20 min',
  'Plain sugar + nitrogen',
  'Millions in one drop',
];

const DNA_PROPS = [
  'Easy to edit DNA',
  'Copies DNA on split',
];

const u2 = (i, a) => {
  const s = i * a;
  return s - Math.floor(s);
};

function formatCells(gens) {
  if (gens <= 23) {
    const val = Math.pow(2, gens);
    return val.toLocaleString('en-IN');
  }
  if (gens === 24) return '1.68 crore (~16.8M)';
  const val = Math.pow(2, gens);
  const exp = Math.floor(Math.log10(val));
  const mant = (val / Math.pow(10, exp)).toFixed(1);
  return `${mant} \u00d7 10^${exp}`;
}

function formatClock(minutes) {
  const total = Math.max(0, Math.round(minutes));
  const hrs = Math.floor(total / 60);
  const mins = total % 60;
  return `${hrs} h ${String(mins).padStart(2, '0')} m`;
}

export class DoublingRaceScene extends SimScene {
  static WIDTH = W;
  static HEIGHT = H;
  static VISUAL_PROFILE = 'rich';
  static SETTING = 'lab';
  static CONTINUOUS = false;
  static CONTROLS_IN_SIGHT = true;
  static NOTE_STAGE = -1;
  static BEAT_STEP_MAP = BEAT_3;
  static BEAT_MAPS = {
    1: BEAT_1,
    2: BEAT_2,
    3: BEAT_3,
    [Number.MAX_SAFE_INTEGER]: BEAT_1,
  };
  static ARIA_LABEL = 'Animated doubling race comparing a bacterium dividing every 20 minutes to reach 1.68 crore cells in 8 hours against one slow human cell, with world presets and a DNA copying view.';

  static CONTROLS = [
    { type: 'slider', id: 'timeMin', label: 'Time (min)', min: 0, max: 480, step: 20, value: 0 },
    { type: 'button', id: 'replay', label: 'Replay' },
  ];

  static WORLDS = {
    'warm-bact': {
      label: { en: 'Warm bacterium (20 min)' },
      params: { doublingMin: 20, limit: true },
    },
    'cool-bact': {
      label: { en: 'Cool bacterium (60 min)' },
      params: { doublingMin: 60, limit: true },
    },
    'human-cell': {
      label: { en: 'Human cell (24 h)' },
      params: { doublingMin: 1440, limit: true },
    },
    'no-limit': {
      label: { en: 'No limit (24 h)' },
      params: { doublingMin: 20, limit: false },
    },
  };

  static outcome(params = {}) {
    const dMin = Math.max(1, Number(params.doublingMin ?? 20));
    const lim = params.limit !== false;
    const endMin = params.timeMin !== undefined ? Number(params.timeMin) : (lim ? 480 : 1440);
    const gens = Math.floor(Math.max(0, endMin) / dMin);
    return {
      doublings: gens,
      cellsAt120: Math.pow(2, Math.floor(120 / dMin)),
      cellsAtEnd: gens <= 48 ? Math.pow(2, gens) : Number(Math.pow(2, gens).toPrecision(3)),
    };
  }

  constructor(container, config) {
    super(container, config);
    this._worldId = 'warm-bact';
    this._doublingMin = 20;
    this._limit = true;
    this._timeMin = 0;
    this._animT = 0;
    this._animDur = BEAT_DUR[0];
    this._animMode = 'idle'; // idle | b0 | race | dna
    this._userScrubbed = false;
    this._worldApplied = false;
  }

  noteRows() { return []; }

  narrParts() {
    return {
      'bacterium': [14, 44, 320, 194],
      'human_cell': [346, 44, 320, 194],
      'counter': [14, 246, 652, 84],
      'dna': [346, 44, 320, 194],
    };
  }

  _maxMin() {
    return this._limit ? 480 : 1440;
  }

  _generations(tMin = this._timeMin) {
    return Math.floor(Math.max(0, tMin) / Math.max(1, this._doublingMin));
  }

  _cellCount(tMin = this._timeMin) {
    const g = this._generations(tMin);
    return g <= 48 ? Math.pow(2, g) : Number(Math.pow(2, g).toPrecision(3));
  }

  _startRace(dur = 3.6) {
    this._userScrubbed = false;
    this._animMode = 'race';
    this._animT = 0;
    this._animDur = dur;
    this._timeMin = 0;
    this.animateFor(dur * 1000 + 350);
  }

  enter(stage) {
    this._userScrubbed = false;
    // Setup mode (predict-grid / whatIf MCQ): hold spoiler-free t=0 until world applied or Replay pressed
    if (this.hostRole === 'setup' && !this._worldApplied) {
      this._animMode = 'idle';
      this._animT = 0;
      this._animDur = 0;
      this._timeMin = 0;
      return;
    }
    if (stage === 0) {
      if (!this._limit) {
        this._startRace(BEAT_DUR[1]);
        return;
      }
      // Beat 0: animate the first binary fission cycle (0 -> 40 min: 1 -> 2 -> 4) beside 1 human cell
      this._animMode = 'b0';
      this._animT = 0;
      this._animDur = BEAT_DUR[0];
      this._timeMin = 0;
      this.animateFor(this._animDur * 1000 + 350);
    } else if (stage === 1) {
      this._startRace(BEAT_DUR[1]);
    } else {
      // Beat 2: settled 8 h / 24 h counter + live DNA edit & plasmid self-copy animation
      this._timeMin = this._maxMin();
      this._animMode = 'dna';
      this._animT = 0;
      this._animDur = BEAT_DUR[2];
      this.animateFor(this._animDur * 1000 + 350);
    }
  }

  applyWorldParams(params, worldId) {
    if (!params) return;
    if (params.doublingMin !== undefined) this._doublingMin = Math.max(1, Number(params.doublingMin));
    if (params.limit !== undefined) this._limit = Boolean(params.limit);
    if (worldId) this._worldId = worldId;
    this._worldApplied = true;
    this._userScrubbed = false;
    this._startRace(this._limit ? 3.2 : 3.6);
    this.requestUiUpdate?.();
  }

  worldValues() {
    return {
      doublingMin: this._doublingMin,
      limit: this._limit,
      timeMin: Math.round(this._timeMin),
      doublings: this._generations(),
      cells: this._cellCount(),
    };
  }

  getControlValue(id) {
    if (id === 'timeMin') {
      const sliderVal = this._limit ? this._timeMin : this._timeMin / 3;
      return String(Math.round(Math.max(0, Math.min(480, sliderVal)) / 20) * 20);
    }
    return super.getControlValue(id);
  }

  onControlChange(id, v) {
    if (!this._guard(id)) return;
    if (id === 'timeMin') {
      const raw = Math.max(0, Math.min(480, Number(v)));
      this._timeMin = this._limit ? raw : raw * 3;
      this._userScrubbed = true;
      this._animMode = 'idle';
      this._animT = 0;
      this._animDur = 0;
      this.animateFor(150);
    } else if (id === 'replay') {
      this._worldApplied = true;
      if (this.stage === 2 && this.hostRole !== 'setup') {
        this._timeMin = this._maxMin();
        this._animMode = 'dna';
        this._animT = 0;
        this._animDur = BEAT_DUR[2];
        this.animateFor(this._animDur * 1000 + 350);
      } else {
        this._startRace(3.4);
      }
    }
    this.requestUiUpdate?.();
  }

  update(d) {
    if (this._animMode === 'idle' || this._animDur <= 0) return;
    if (this._animT < this._animDur) {
      this._animT = Math.min(this._animDur, this._animT + d);
      const u = clamp01(this._animT / this._animDur);
      if (this._animMode === 'b0') {
        // First 20 min of warm doubling (1 -> 2 full binary fission) so Beat 0 shows one clean division
        this._timeMin = lerp(0, 20, inOutSine(u));
      } else if (this._animMode === 'race') {
        const endM = this._maxMin();
        // Spend first 46% of animation walking 0 -> 60 min (1->2->4->8) then accelerate smoothly to endM
        if (this._doublingMin <= 60) {
          const splitU = 0.46;
          const kneeMin = this._doublingMin === 20 ? 60 : 120;
          if (u <= splitU) {
            this._timeMin = lerp(0, kneeMin, u / splitU);
          } else {
            const tail = (u - splitU) / (1 - splitU);
            this._timeMin = lerp(kneeMin, endM, tail * tail);
          }
        } else {
          this._timeMin = lerp(0, endM, inOutSine(u));
        }
      }
      if (this._animT >= this._animDur) {
        if (this._animMode === 'b0') this._timeMin = 20;
        else if (this._animMode === 'race') this._timeMin = this._maxMin();
        this._animMode = 'idle';
      }
    }
  }

  busy() {
    return this._animMode !== 'idle' && this._animT < this._animDur;
  }

  testState() {
    return {
      stage: this.stage,
      world: this._worldId,
      doublingMin: this._doublingMin,
      limit: this._limit,
      timeMin: Math.round(this._timeMin),
      doublings: this._generations(),
      cells: this._cellCount(),
      humanCells: 1,
      setupMode: this.hostRole === 'setup',
    };
  }

  draw(ctx, c) {
    const pal = bioPalette(c);
    drawBackdrop(ctx, c, 'lab', { t: 0 });

    const showDnaView = this.stage === 2 && !this._userScrubbed && this._animMode !== 'race' && this.hostRole !== 'setup';
    this._drawHeader(ctx, c, pal, showDnaView);

    if (showDnaView) {
      this._drawBeat2Properties(ctx, c, pal);
    } else {
      this._drawRacePanels(ctx, c, pal);
    }

    this._drawCounterStrip(ctx, c, pal);
  }

  _drawHeader(ctx, c, pal, showDnaView) {
    const title = showDnaView
      ? 'Five factory properties'
      : (!this._limit
        ? 'No limit: 24-hour doubling'
        : (this._doublingMin === 60
          ? 'Cool bacterium (60 min)'
          : (this._doublingMin >= 1440 ? 'Human cell (24 h)' : '8-hour doubling race')));

    const titleBg = pal.day ? mix(c.accent, c.bgSurface, 0.84) : c.raised;
    pill(ctx, c, title, 14, 20, {
      align: 'left',
      bg: titleBg,
      ink: c.label,
      size: 24,
    });

    drawScaleBadge(ctx, W - 14, 20, 22, {
      label: showDnaView ? 'zoomed in' : 'not to scale',
      align: 'right',
    }, c);
  }

  _drawRacePanels(ctx, c, pal) {
    const leftBox = { x: 14, y: 44, w: 320, h: 194 };
    const rightBox = { x: 346, y: 44, w: 320, h: 194 };

    // Left panel: active world subject (warm bacterium, cool bacterium, or unlimited crowd)
    const isHumanWorld = this._doublingMin >= 1440;
    drawCard(ctx, c, leftBox.x, leftBox.y, leftBox.w, leftBox.h, 1, {
      accent: !isHumanWorld ? c.s3 : undefined,
    });

    const leftLabel = this._doublingMin >= 1440
      ? 'Human cell (24 h)'
      : (this._doublingMin === 60 ? 'Cool bacterium' : 'Bacterium');
    pill(ctx, c, leftLabel, leftBox.x + leftBox.w / 2, leftBox.y + 20, {
      align: 'center',
      bg: c.raised,
      ink: c.label,
      size: 24,
    });

    if (isHumanWorld) {
      // Human-cell world: left panel shows the slow human cell itself (1 cell across 8 h)
      this._drawHumanCell(ctx, c, pal, leftBox.x + leftBox.w / 2, leftBox.y + 114, 46);
    } else {
      this._drawBacteriumDish(ctx, c, pal, leftBox);
    }

    // Right panel: reference human cell (1 cell in 8 h) OR linear-vs-doubling comparison in no-limit mode
    drawCard(ctx, c, rightBox.x, rightBox.y, rightBox.w, rightBox.h, 1, {
      accent: !this._limit ? pal.warm : undefined,
    });

    if (!this._limit) {
      this._drawNoLimitPanel(ctx, c, pal, rightBox);
    } else {
      pill(ctx, c, 'Human cell', rightBox.x + rightBox.w / 2, rightBox.y + 20, {
        align: 'center',
        bg: c.raised,
        ink: c.label,
        size: 24,
      });
      const hx = rightBox.x + rightBox.w / 2;
      const hy = rightBox.y + 106;
      drawShadow(ctx, c, hx, hy + 46, 42);
      this._drawHumanCell(ctx, c, pal, hx, hy, 44);

      ctx.font = font(c, 700, 24);
      ctx.fillStyle = c.labelMuted;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('Still 1 cell (24 h/split)', hx, rightBox.y + rightBox.h - 18);
    }
  }

  _drawBacteriumDish(ctx, c, pal, box) {
    const dMin = Math.max(1, this._doublingMin);
    const contGen = Math.max(0, this._timeMin / dMin);
    const cx = box.x + box.w / 2;
    const cy = box.y + 116;

    if (contGen <= 1.001) {
      // Generation 0 -> 1: 1 rod smoothly elongates, pinches, and splits into 2 daughters at cx +/- 58
      const splitT = clamp01(contGen);
      drawMicrobeDivision(ctx, cx, cy, 98, {
        splitT,
        plasmids: 1,
        flagellum: true,
        glow: this._animMode !== 'idle' && splitT > 0.05 && splitT < 0.95,
      }, c);
    } else if (contGen <= 2.001) {
      // Generation 1 -> 2: the 2 daughters start right where gen 1 ended and smoothly split into 4
      const f = clamp01(contGen - 1);
      const sz = lerp(88, 66, f);
      drawMicrobeDivision(ctx, cx - 58, cy, sz, { splitT: f, plasmids: 1, flagellum: false, angle: Math.PI * 0.5 * f }, c);
      drawMicrobeDivision(ctx, cx + 58, cy, sz, { splitT: f, plasmids: 1, flagellum: false, angle: -Math.PI * 0.5 * f }, c);
    } else {
      // Generation 2+: smooth background colony scaling up while 4 hero rods divide into 8 and persist
      const f23 = clamp01(contGen - 2);
      const crowdAlpha = clamp01((contGen - 2.3) / 1.4);

      if (crowdAlpha > 0.02) {
        const maxCrowd = 64;
        const shownF = Math.min(maxCrowd, (contGen - 2.3) * 3.8);
        const shown = Math.ceil(shownF);
        const padX = 26;
        const topY = box.y + 54;
        const botY = box.y + box.h - 20;
        const rodLen = Math.max(20, Math.min(34, 38 - contGen * 0.72));
        const rodWid = rodLen * 0.45;
        const baseCol = pal.bacterium;
        const altCol = lighten(baseCol, 0.14);
        const rimCol = darken(baseCol, 0.4);
        const innerCol = pal.bacteriumInner;
        const hiCol = alpha(lighten(baseCol, 0.46), 0.7);

        ctx.save();
        rr(ctx, box.x + 8, box.y + 42, box.w - 16, box.h - 50, 12);
        ctx.clip();
        ctx.globalAlpha = crowdAlpha;
        for (let i = 0; i < shown; i++) {
          const s = clamp01(shownF - i);
          if (s <= 0.02) continue;
          const px = box.x + padX + u2(i + 1, 0.75487766) * (box.w - padX * 2);
          const py = topY + u2(i + 1, 0.56984091) * (botY - topY);
          const ang = (u2(i + 1, 0.381966) - 0.5) * 1.15;
          const w = rodLen * s;
          const h = rodWid * s;
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(ang);
          rr(ctx, -w / 2, -h / 2, w, h, h / 2);
          ctx.fillStyle = i % 5 === 0 ? altCol : baseCol;
          ctx.fill();
          ctx.strokeStyle = rimCol;
          ctx.lineWidth = 1.8;
          ctx.stroke();
          if (w > 14) {
            rr(ctx, -w * 0.34, -h * 0.28, w * 0.68, h * 0.56, h * 0.28);
            ctx.fillStyle = innerCol;
            ctx.fill();
            rr(ctx, -w * 0.34, -h * 0.38, w * 0.55, h * 0.18, h * 0.09);
            ctx.fillStyle = hiCol;
            ctx.fill();
          }
          ctx.restore();
        }
        ctx.restore();
      }

      // 4 hero dividing rods positioned right where gen 2 daughters landed (zero jump at contGen = 3.0!)
      const heroSz = lerp(54, 40, clamp01((contGen - 2) / 3));
      const heroPts = [
        [cx - 58, cy - 28, -0.18],
        [cx - 58, cy + 28, 0.18],
        [cx + 58, cy - 28, 0.18],
        [cx + 58, cy + 28, -0.18],
      ];
      const splitVal = clamp01(f23);
      for (const [hx, hy, hang] of heroPts) {
        drawMicrobeDivision(ctx, hx, hy, heroSz, { splitT: splitVal, plasmids: 1, flagellum: false, angle: hang }, c);
      }
    }
  }

  _drawNoLimitPanel(ctx, c, pal, box) {
    pill(ctx, c, 'No limit: 3\u00d7 time', box.x + box.w / 2, box.y + 20, {
      align: 'center',
      bg: c.raised,
      ink: c.label,
      size: 24,
    });

    const gens = this._generations();
    const milestones = [
      { label: '8 h (24 dbl)', val: '1.68 crore', frac: clamp01(this._timeMin / 480), active: this._timeMin >= 480 },
      { label: '16 h (48 dbl)', val: '2.8 \u00d7 10^14', frac: clamp01((this._timeMin - 480) / 480), active: this._timeMin >= 960 },
      { label: '24 h (72 dbl)', val: '4.7 \u00d7 10^21', frac: clamp01((this._timeMin - 960) / 480), active: this._timeMin >= 1440 },
    ];

    milestones.forEach((m, idx) => {
      const ry = box.y + 54 + idx * 42;
      ctx.font = font(c, 700, 23);
      ctx.fillStyle = m.active ? c.label : c.labelMuted;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(m.label, box.x + 14, ry);

      ctx.font = font(c, 800, 23, true);
      ctx.fillStyle = m.active ? (pal.day ? darken(pal.warm, 0.18) : pal.warm) : c.labelMuted;
      ctx.textAlign = 'right';
      ctx.fillText(m.val, box.x + box.w - 14, ry);

      // Progress bar under each milestone
      const bx = box.x + 14;
      const by = ry + 14;
      const bw = box.w - 28;
      rr(ctx, bx, by, bw, 8, 4);
      ctx.fillStyle = c.track;
      ctx.fill();
      if (m.frac > 0.01) {
        rr(ctx, bx, by, Math.max(10, bw * m.frac), 8, 4);
        ctx.fillStyle = idx === 2 ? pal.warm : c.s3;
        ctx.fill();
      }
    });

    ctx.font = font(c, 700, 24);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const note = gens > 24 ? `+${gens - 24} extra doublings!` : 'Doubles every 20 min';
    ctx.fillText(note, box.x + box.w / 2, box.y + box.h - 15);
  }

  _drawBeat2Properties(ctx, c, pal) {
    const leftBox = { x: 14, y: 44, w: 320, h: 194 };
    const rightBox = { x: 346, y: 44, w: 320, h: 194 };

    // Left: 3 growth properties in clean stacked chips (zero overlap!)
    drawCard(ctx, c, leftBox.x, leftBox.y, leftBox.w, leftBox.h, 1, { accent: c.s3 });

    pill(ctx, c, '3 growth properties', leftBox.x + leftBox.w / 2, leftBox.y + 20, {
      align: 'center',
      bg: c.raised,
      ink: c.label,
      size: 24,
    });

    const u = this._animMode === 'dna' ? clamp01(this._animT / Math.max(0.01, this._animDur)) : 1;
    GROWTH_PROPS.forEach((label, idx) => {
      const cy = leftBox.y + 46 + idx * 47;
      const reveal = clamp01((u - idx * 0.1) / 0.25);
      ctx.save();
      ctx.globalAlpha = 0.25 + 0.75 * reveal;
      const chipBg = mix(c.s3, c.bgSurface, pal.day ? 0.8 : 0.76);
      cushionBody(ctx, leftBox.x + 14, cy, leftBox.w - 28, 39, 11, chipBg, {
        lw: 2,
        rimCol: darken(c.s3, 0.3),
        hi: false,
      });
      ctx.font = font(c, 700, 24);
      ctx.fillStyle = c.label;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, leftBox.x + leftBox.w / 2, cy + 20);
      ctx.restore();
    });

    // Right: zoomed-in DNA edit + self-copying animation + 2 clean DNA property chips
    drawCard(ctx, c, rightBox.x, rightBox.y, rightBox.w, rightBox.h, 1, { accent: c.s1 });

    pill(ctx, c, '2 DNA properties', rightBox.x + rightBox.w / 2, rightBox.y + 20, {
      align: 'center',
      bg: c.raised,
      ink: c.label,
      size: 24,
    });

    // Animated DNA strand (editable gene) + plasmid duplicating into 2 copies
    const ease = inOutSine(u);
    const dnaY = rightBox.y + 72;
    drawDnaStrand(ctx, rightBox.x + 90, dnaY, 130, {
      height: 32,
      pairs: 8,
      geneRange: [0.3, 0.7],
      glow: u > 0.25,
    }, c);

    // Self-copying plasmid ring separating cleanly from 1 -> 2 rings
    const sep = lerp(0, 30, ease);
    const px = rightBox.x + 236;
    if (ease > 0.15) {
      drawPlasmidRing(ctx, px - sep * 0.55, dnaY - 4, 46, {
        recombinant: true,
        glow: false,
      }, c);
      drawPlasmidRing(ctx, px + sep * 0.68, dnaY + 5, 46, {
        recombinant: true,
        glow: ease > 0.6,
      }, c);
    } else {
      drawPlasmidRing(ctx, px, dnaY, 50, {
        recombinant: true,
        glow: true,
      }, c);
    }

    // Two clean DNA chips below (zero overlap with artwork)
    DNA_PROPS.forEach((label, idx) => {
      const cy = rightBox.y + 108 + idx * 41;
      const chipBg = mix(c.s1, c.bgSurface, pal.day ? 0.82 : 0.76);
      cushionBody(ctx, rightBox.x + 14, cy, rightBox.w - 28, 35, 10, chipBg, {
        lw: 2,
        rimCol: darken(c.s1, 0.3),
        hi: false,
      });
      ctx.font = font(c, 700, 24);
      ctx.fillStyle = c.label;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, rightBox.x + rightBox.w / 2, cy + 18);
    });
  }

  _drawHumanCell(ctx, c, pal, x, y, r) {
    const bodyCol = mix(c.s4, c.s6, 0.42);
    const innerCol = lighten(bodyCol, pal.day ? 0.34 : 0.18);
    const nucCol = darken(mix(c.s5, bodyCol, 0.4), pal.day ? 0.16 : 0.12);

    cushionDisc(ctx, x, y, r, bodyCol, { lw: 2.8, shade: 0.18 });

    ctx.beginPath();
    ctx.arc(x, y, r * 0.78, 0, TAU);
    ctx.fillStyle = innerCol;
    ctx.fill();
    ctx.strokeStyle = darken(bodyCol, 0.28);
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Nucleus + nucleolus (zero face)
    cushionDisc(ctx, x + r * 0.1, y - r * 0.04, r * 0.35, nucCol, { lw: 2 });
    ctx.beginPath();
    ctx.arc(x + r * 0.16, y - r * 0.06, r * 0.11, 0, TAU);
    ctx.fillStyle = darken(nucCol, 0.35);
    ctx.fill();
  }

  _drawCounterStrip(ctx, c, pal) {
    const box = { x: 14, y: 246, w: 652, h: 84 };
    const gens = this._generations();
    drawCard(ctx, c, box.x, box.y, box.w, box.h, 1, {
      accent: this._limit ? c.accent : pal.warm,
    });

    const cols = [
      { x: box.x + 104, label: 'Clock', val: formatClock(this._timeMin), col: c.label },
      { x: box.x + 340, label: 'Cells from 1 starter', val: formatCells(gens), col: pal.day ? darken(c.s3, 0.25) : c.s3 },
      { x: box.x + 566, label: 'Doublings', val: `${gens}`, col: c.label },
    ];

    if (!this._limit && gens > 24) {
      cols[1].col = pal.day ? darken(pal.warm, 0.2) : pal.warm;
    }

    // Vertical dividers
    ctx.strokeStyle = alpha(c.stroke, 0.45);
    ctx.lineWidth = 2;
    for (const dx of [box.x + 196, box.x + 486]) {
      ctx.beginPath();
      ctx.moveTo(dx, box.y + 12);
      ctx.lineTo(dx, box.y + box.h - 12);
      ctx.stroke();
    }

    cols.forEach((col) => {
      ctx.font = font(c, 700, 24);
      ctx.fillStyle = c.labelMuted;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(col.label, col.x, box.y + 24);

      ctx.font = font(c, 800, 28, true);
      ctx.fillStyle = col.col;
      ctx.fillText(col.val, col.x, box.y + 58);
    });
  }
}
