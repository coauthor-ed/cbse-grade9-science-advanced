// NthSecondScene.js - Indoor lab strobe strip read backwards from two 1-second gaps
// (3 m and 5 m) to recover a = 2 m/s² and u = 2 m/s, separate the 2nd-second gap (5 m)
// from the 2-second total (8 m), and highlight whole-number n (blk-l03-s06 + q01-strobe-chain).
// Canvas SimScene (680x440), SEEKABLE = true, deep-link honest, zero performance.now(), zero g.
// Focus IDs: strip-gaps, accel-card, start-speed-card, bracket-nth, bracket-total, whole-n-row.
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  W, mix, alpha, darken, luma, inkOn, font, rr, clamp, clamp01, lerp, outBack,
} from 'simulations/base/kit/SimLook.js';
import { reducedMotion } from 'simulations/base/kit/SimAnim.js';
import {
  strobeStripSpec, drawStrobeStrip, drawStrobeDots, drawGapBrackets,
} from '../shared/FramesStrobe.js';
import { drawBadgePill } from '../shared/FramesArrows.js';

const STAGE_W = W;
const STAGE_H = 440;
const SQ = '\u00b2';
const MINUS = '\u2212';
const TIMES = '\u2717';

const MARKS_M = [0, 3, 8];
const TIME_LABELS = ['0 s', '1 s', '2 s'];

const S_B0 = 0;
const S_B1 = 1;
const S_B2 = 2;
const S_SETUP0 = 3;

const MAP3 = [
  [{ idx: S_B0, dwellMs: null }],
  [{ idx: S_B1, dwellMs: null }],
  [{ idx: S_B2, dwellMs: null }],
];
const MAP_SETUP = [
  [{ idx: S_SETUP0, dwellMs: null }],
];

const DUR_MEASURE = 1.8;
const DUR_BRACKET = 0.85;
const DUR_ROW = 0.85;
const DUR_REPLAY = 1.25;

const WHOLE_ITEMS = [
  { n: 1, label: '1st', valid: true, gapText: '1st s: 3 m' },
  { n: 2, label: '2nd', valid: true, gapText: '2nd s: 5 m' },
  { n: 3, label: '3rd', valid: true, gapText: '3rd s: 7 m' },
  { n: 4, label: '4th', valid: true, gapText: '4th s: 9 m' },
  { n: 2.5, label: `2.5th ${TIMES}`, valid: false, gapText: '' },
];

const easeOutCubic = (u) => 1 - (1 - clamp01(u)) ** 3;
const easeInOut = (u) => {
  const x = clamp01(u);
  return x * x * (3 - 2 * x);
};

export class NthSecondScene extends SimScene {
  static WIDTH = STAGE_W;
  static HEIGHT = STAGE_H;
  static CONTINUOUS = false;
  static CONTROLS_IN_SIGHT = true;
  static SEEKABLE = true;
  static SETTING = 'none';
  static IRIS = false;
  static BEAT_STEP_MAP = MAP3;
  static BEAT_MAPS = {
    0: MAP_SETUP,
    1: MAP_SETUP,
    3: MAP3,
    [Number.MAX_SAFE_INTEGER]: MAP_SETUP,
  };
  static FOCUS_IDS = [
    'strip-gaps',
    'accel-card',
    'start-speed-card',
    'bracket-nth',
    'bracket-total',
    'whole-n-row',
  ];
  static CONTROLS = [
    { type: 'button', id: 'measure', label: 'Measure' },
  ];
  static ARIA_LABEL =
    'A lab strobe strip marked at 0 m, 3 m, and 8 m for 0 s, 1 s, and 2 s. A caliper measures the 3 m and 5 m gaps to reveal a equals 2 m/s squared and u equals 2 m/s, then brackets compare the 2nd-second 5 m gap with the 2-second 8 m total above a whole-number seconds row.';

  constructor(container, config) {
    super(container, config);
    this._anim = null;        // { kind: 'measure'|'bracket'|'row'|'replay', t, dur }
    this._seekMode = false;
    this._setupBeat = 0;      // 0: bare gaps, 1: diff + a/u cards, 2: brackets + cards
    this._pickedWhole = 2;    // 2nd lit by default in Beat 2
    this._chipBoxes = [];
    this._gapZones = [];
    this._narr = null;
  }

  get isSetupMount() {
    return this.hostRole === 'setup'
      || this.config?.role === 'setup'
      || this.stage === S_SETUP0;
  }

  // Active visual tier:
  // 'setup0' = bare 0,3,8 m + 3 m & 5 m gaps only (zero spoiler for q01 cold start)
  // 'b0'     = gaps + 5-3=2 + a=2 m/s², u=2 m/s cards
  // 'b1'     = gaps + BOTH comparison brackets (5 m vs 8 m) + cards
  // 'b2'     = gaps + BOTH brackets + compact cards + whole-number n row
  _viewTier() {
    if (this._seekMode) {
      if (this._setupBeat <= 0) return 'setup0';
      if (this._setupBeat === 1) return 'b0';
      return 'b1';
    }
    if (this.isSetupMount) return 'setup0';
    if (this.stage === S_B1) return 'b1';
    if (this.stage === S_B2) return 'b2';
    return 'b0';
  }

  enter(stage) {
    this._seekMode = false;
    this._pickedWhole = 2;
    const still = reducedMotion();
    if (stage === S_SETUP0 || this.config?.role === 'setup') {
      this._setupBeat = 0;
      this._startAnim('measure', DUR_MEASURE, still);
    } else if (stage === S_B0) {
      this._startAnim('measure', DUR_MEASURE, still);
    } else if (stage === S_B1) {
      this._startAnim('bracket', DUR_BRACKET, still);
    } else {
      this._startAnim('row', DUR_ROW, still);
    }
  }

  // SEEKABLE support for q01-strobe-chain (cardBeat 0, 1, 2)
  seek(beat, ms = 0) {
    const b = clamp(Math.trunc(Number.isFinite(beat) ? beat : 0), 0, 2);
    this._seekMode = true;
    this._setupBeat = b;
    const dur = b === 0 ? DUR_MEASURE : b === 1 ? DUR_MEASURE : DUR_BRACKET;
    const kind = b === 2 ? 'bracket' : 'measure';
    if (reducedMotion()) {
      this._anim = null;
    } else {
      const tInit = Number.isFinite(ms) && ms > 0 ? Math.min(dur, ms / 1000) : 0;
      this._anim = tInit >= dur ? null : { kind, t: tInit, dur };
      this.animateFor?.(Math.ceil((dur - tInit) * 1000) + 300);
    }
    this.requestUiUpdate?.();
  }

  _startAnim(kind, dur, instant = false) {
    if (instant) {
      this._anim = null;
      return;
    }
    this._anim = { kind, t: 0, dur };
    this.animateFor?.(Math.ceil(dur * 1000) + 350);
  }

  onControlChange(id) {
    if (id === 'measure') {
      this._startAnim('replay', DUR_REPLAY, reducedMotion());
      this.requestUiUpdate?.();
    }
  }

  pointerDown(p) {
    // Beat 2: tapping whole-number chips 1st..4th highlights that interval
    if (this._viewTier() === 'b2') {
      for (const box of this._chipBoxes) {
        if (p.x >= box.x0 && p.x <= box.x0 + box.w && p.y >= box.y0 && p.y <= box.y0 + box.h) {
          if (box.valid) {
            this._pickedWhole = box.n;
            this.animateFor?.(350);
            return true;
          }
          // Pulse invalid 2.5th chip briefly
          this._startAnim('row', 0.55, reducedMotion());
          return true;
        }
      }
    }
    // Tapping either gap replays the caliper sweep cleanly
    for (const z of this._gapZones) {
      if (p.x >= z.x0 && p.x <= z.x1 && p.y >= z.y0 && p.y <= z.y1) {
        this._startAnim('replay', DUR_REPLAY, reducedMotion());
        return true;
      }
    }
    return false;
  }

  narrationFocus(f) {
    if (f?.narrated) {
      this._narr = { on: new Set(f.on || []), held: new Set(f.held || []) };
    } else {
      this._narr = null;
    }
    this.animateFor?.(350);
  }

  _focusOn(id) {
    return Boolean(this._narr && this._narr.on.has(id));
  }

  update(d) {
    if (!this._anim) return;
    this._anim.t = Math.min(this._anim.dur, this._anim.t + d);
    if (this._anim.t >= this._anim.dur) {
      this._anim = null;
    }
  }

  busy() {
    return Boolean(this._anim);
  }

  draw(ctx, c) {
    const tier = this._viewTier();
    this._drawLabBackdrop(ctx, c, tier);

    // Strip vertical anchor tailored per tier so hero fills stage cleanly with zero overlap
    const stripY = tier === 'setup0' ? 196 : tier === 'b0' ? 162 : tier === 'b1' ? 104 : 90;
    const gapLift = tier === 'b2' ? 54 : tier === 'b1' ? 58 : 64;
    const spec = strobeStripSpec({ from: 0, to: 8, x0: 54, x1: 626, y0: stripY, slopeDeg: 0 });
    this._gapZones = [
      { x0: spec.toPx(0), x1: spec.toPx(3), y0: stripY - 82, y1: stripY + 38 },
      { x0: spec.toPx(3), x1: spec.toPx(8), y0: stripY - 82, y1: stripY + 38 },
    ];

    // Animation progress values (when settled at rest, all progress = 1)
    const an = this._anim;
    const isMeasure = an && (an.kind === 'measure' || an.kind === 'replay');
    const uM = isMeasure ? clamp01(an.t / an.dur) : 1;

    // 1. Strobe track (0..8 m)
    drawStrobeStrip(ctx, c, spec, { kind: 'track', every: 1, unit: 'm', size: 26, ticks: true });

    // 2. Strobe dots (0, 3, 8 m for 0 s, 1 s, 2 s) with pop-in on measure entry
    const dotsToDraw = [];
    for (let i = 0; i < MARKS_M.length; i++) {
      const appearAt = an?.kind === 'measure' ? i * 0.14 : 0;
      if (uM < appearAt) continue;
      const pop = an?.kind === 'measure' ? outBack(clamp01((uM - appearAt) / 0.18)) : 1;
      dotsToDraw.push({ i, tMark: i, pos: MARKS_M[i], pop });
    }
    drawStrobeDots(ctx, c, spec, dotsToDraw, {
      tone: 'annot',
      size: 26,
      lift: 0,
      r: 9,
      timeLabels: TIME_LABELS,
    });

    // 3. Upper gap brackets (3 m and 5 m) + animated caliper sweep
    const g1Rev = isMeasure ? easeOutCubic(clamp01((uM - 0.22) / 0.28)) : 1;
    const g2Rev = isMeasure ? easeOutCubic(clamp01((uM - 0.50) / 0.28)) : 1;
    if (g1Rev > 0.02) {
      drawGapBrackets(ctx, c, spec, [0, 3], {
        mode: 'interval',
        lift: gapLift,
        tone: 3,
        size: 26,
        reveal: g1Rev,
        labels: ['3 m'],
      });
    }
    if (g2Rev > 0.02) {
      drawGapBrackets(ctx, c, spec, [3, 8], {
        mode: 'interval',
        lift: gapLift,
        tone: 3,
        size: 26,
        reveal: g2Rev,
        labels: ['5 m'],
      });
    }

    // Caliper jaws sweeping Gap 1 then Gap 2 during active measurement run
    if (isMeasure && uM >= 0.18 && uM < 0.86) {
      this._drawCaliper(ctx, c, spec, uM);
    }

    // Focus halo on strip-gaps
    this._drawFocusHalo(
      ctx, c, 'strip-gaps',
      spec.toPx(0) - 10, Math.max(4, stripY - 90), spec.toPx(8) - spec.toPx(0) + 20, 104, 14,
    );

    // Cold setup Beat 0 (q01-strobe-chain before card moves): stop here — zero spoiler!
    if (tier === 'setup0') {
      drawBadgePill(ctx, c, '1st gap: 3 m    2nd gap: 5 m', STAGE_W / 2, 314, {
        bg: c.raised, ink: c.label, rim: c.stroke, size: 26,
      });
      drawBadgePill(ctx, c, 'Order the steps to find a and u', STAGE_W / 2, 372, {
        bg: c.bgSurface, ink: c.labelMuted, rim: c.stroke, size: 26,
      });
      return;
    }

    // 4. Comparison brackets (Beat 1 & Beat 2 & setup seek 2) directly below strip
    if (tier === 'b1' || tier === 'b2') {
      const bProg = an?.kind === 'bracket' ? clamp01(an.t / an.dur) : 1;
      const nthRev = easeOutCubic(clamp01(bProg / 0.55));
      const totRev = easeOutCubic(clamp01((bProg - 0.32) / 0.68));
      const nthY = tier === 'b1' ? 192 : 178;
      const totY = tier === 'b1' ? 250 : 232;

      this._drawVerticalGuides(ctx, c, spec, stripY + 56, totY);
      this._drawLowerBracket(ctx, c, {
        x0: spec.toPx(3),
        x1: spec.toPx(8),
        y: nthY,
        col: c.s2,
        text: 'In the 2nd second: 5 m',
        reveal: nthRev,
        focusId: 'bracket-nth',
      });
      this._drawLowerBracket(ctx, c, {
        x0: spec.toPx(0),
        x1: spec.toPx(8),
        y: totY,
        col: c.s1,
        text: 'Total in 2 seconds: 8 m',
        reveal: totRev,
        focusId: 'bracket-total',
      });
    }

    // 5. Readout cards (5 - 3 = 2, a = 2 m/s², u = 2 m/s)
    const cardPop = an?.kind === 'measure' ? easeOutCubic(clamp01((uM - 0.74) / 0.26)) : 1;
    if (cardPop > 0.02) {
      const cardY = tier === 'b0' ? 248 : tier === 'b1' ? 316 : 288;
      const cardH = tier === 'b0' ? 124 : tier === 'b1' ? 104 : 70;
      this._drawReadoutCards(ctx, c, cardY, cardH, cardPop, tier === 'b2');
    }

    // 6. Beat 2: Counted-seconds chip row (1st, 2nd [lit], 3rd, 4th, 2.5th ✗)
    if (tier === 'b2') {
      const rProg = an?.kind === 'row' ? easeOutCubic(clamp01(an.t / an.dur)) : 1;
      const pulse = an?.kind === 'row' ? Math.sin(clamp01((an.t / an.dur - 0.45) / 0.55) * Math.PI) : 0;
      this._drawWholeSecondsRow(ctx, c, 376 + (1 - rProg) * 28, rProg, pulse);
    }
  }

  _drawLabBackdrop(ctx, c, tier) {
    const day = luma(c.bgDeep) > 0.5;
    const wall = mix(c.bgSurface, c.bgDeep, day ? 0.18 : 0.42);
    const benchTop = tier === 'setup0' ? 210 : tier === 'b0' ? 176 : tier === 'b1' ? 130 : 122;
    const bench = mix(c.bgSurface, c.s8, day ? 0.08 : 0.14);

    ctx.save();
    ctx.fillStyle = wall;
    ctx.fillRect(0, 0, STAGE_W, STAGE_H);

    // Subtle lab grid lines on upper wall
    ctx.strokeStyle = alpha(c.stroke, day ? 0.25 : 0.18);
    ctx.lineWidth = 2;
    for (let x = 54; x <= 626; x += 71.5) {
      ctx.beginPath();
      ctx.moveTo(x, 12);
      ctx.lineTo(x, benchTop);
      ctx.stroke();
    }

    // Warm lab bench top panel
    ctx.fillStyle = bench;
    ctx.fillRect(0, benchTop, STAGE_W, STAGE_H - benchTop);
    ctx.fillStyle = darken(bench, day ? 0.08 : 0.2);
    ctx.fillRect(0, benchTop, STAGE_W, 5);
    ctx.restore();
  }

  _drawCaliper(ctx, c, spec, uM) {
    let xA, xB, fade = 1;
    if (uM < 0.50) {
      const k = easeInOut(clamp01((uM - 0.18) / 0.28));
      xA = spec.toPx(0);
      xB = lerp(spec.toPx(0.3), spec.toPx(3), k);
    } else {
      const k = easeInOut(clamp01((uM - 0.50) / 0.28));
      xA = spec.toPx(3);
      xB = lerp(spec.toPx(3.4), spec.toPx(8), k);
      if (uM > 0.78) fade = clamp01(1 - (uM - 0.78) / 0.08);
    }
    const y = spec.y0;
    const col = c.accent;
    ctx.save();
    ctx.globalAlpha = fade;
    ctx.strokeStyle = darken(col, 0.35);
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    // Top slide beam
    ctx.beginPath();
    ctx.moveTo(xA, y - 34);
    ctx.lineTo(xB, y - 34);
    ctx.stroke();
    // Jaws
    ctx.strokeStyle = col;
    ctx.lineWidth = 4;
    for (const jx of [xA, xB]) {
      ctx.beginPath();
      ctx.moveTo(jx, y - 40);
      ctx.lineTo(jx, y + 14);
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawVerticalGuides(ctx, c, spec, yTop, yBot) {
    ctx.save();
    ctx.strokeStyle = alpha(c.labelMuted, 0.34);
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 5]);
    for (const m of MARKS_M) {
      const x = spec.toPx(m);
      ctx.beginPath();
      ctx.moveTo(x, yTop);
      ctx.lineTo(x, yBot);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.restore();
  }

  _drawLowerBracket(ctx, c, o) {
    const rev = clamp01(o.reveal ?? 1);
    if (rev <= 0.02) return;
    const x0 = o.x0;
    const x1 = lerp(o.x0, o.x1, rev);
    const y = o.y;
    const col = o.col;

    ctx.save();
    ctx.strokeStyle = col;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x0, y - 9);
    ctx.lineTo(x0, y);
    ctx.lineTo(x1, y);
    ctx.lineTo(x1, y - 9);
    ctx.stroke();
    ctx.restore();

    const midX = (o.x0 + o.x1) * 0.5;
    const pillBox = drawBadgePill(ctx, c, o.text, midX, y + 22, {
      bg: col,
      size: 26,
      alpha: rev,
    });
    if (o.focusId && pillBox) {
      const bx0 = Math.min(o.x0, pillBox.x0) - 6;
      const bx1 = Math.max(o.x1, pillBox.x0 + pillBox.w) + 6;
      this._drawFocusHalo(ctx, c, o.focusId, bx0, y - 12, bx1 - bx0, pillBox.y0 + pillBox.h - (y - 12) + 6, 12);
    }
  }

  _drawReadoutCards(ctx, c, y, h, pop, compact) {
    const cards = [
      {
        id: 'diff',
        x: 20,
        w: 168,
        rim: c.s6,
        title: 'Gap diff',
        val: `5 ${MINUS} 3 = 2`,
        sub: 'each is 1 s',
        focusId: null,
      },
      {
        id: 'accel',
        x: 200,
        w: 234,
        rim: c.s4,
        title: 'Acceleration',
        val: `a = 2 m/s${SQ}`,
        sub: 'adds 2 m/s per s',
        focusId: 'accel-card',
      },
      {
        id: 'start',
        x: 446,
        w: 214,
        rim: c.s7,
        title: 'Start speed',
        val: 'u = 2 m/s',
        sub: 'from 3 = u + 1',
        focusId: 'start-speed-card',
      },
    ];

    const dy = (1 - pop) * 14;
    for (const card of cards) {
      const cy = y + dy;
      ctx.save();
      ctx.globalAlpha = pop;
      // Lip + panel card
      rr(ctx, card.x, cy + 4, card.w, h, 14);
      ctx.fillStyle = darken(c.bgSurface, 0.25);
      ctx.fill();
      rr(ctx, card.x, cy, card.w, h, 14);
      ctx.fillStyle = c.raised;
      ctx.fill();
      ctx.strokeStyle = card.rim;
      ctx.lineWidth = 3;
      ctx.stroke();

      const cx = card.x + card.w / 2;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      if (compact) {
        ctx.font = font(c, 700, 26);
        ctx.fillStyle = c.labelMuted;
        ctx.fillText(card.title, cx, cy + 21);
        ctx.font = font(c, 800, 28, true);
        ctx.fillStyle = c.label;
        ctx.fillText(card.val, cx, cy + 52);
      } else {
        ctx.font = font(c, 700, 26);
        ctx.fillStyle = c.labelMuted;
        ctx.fillText(card.title, cx, cy + 24);
        ctx.font = font(c, 800, 30, true);
        ctx.fillStyle = c.label;
        ctx.fillText(card.val, cx, cy + h * 0.56);
        if (h >= 112) {
          ctx.font = font(c, 700, 26);
          ctx.fillStyle = c.labelMuted;
          ctx.fillText(card.sub, cx, cy + h - 22);
        }
      }
      ctx.restore();

      if (card.focusId) {
        this._drawFocusHalo(ctx, c, card.focusId, card.x - 4, cy - 4, card.w + 8, h + 8, 16);
      }
    }
  }

  _drawWholeSecondsRow(ctx, c, y, alphaVal, pulse) {
    this._chipBoxes = [];
    const chipH = 48;
    const widths = [92, 96, 92, 92, 136];
    const gap = 12;
    const totalW = widths.reduce((a, b) => a + b, 0) + gap * (widths.length - 1);
    let x = Math.round((STAGE_W - totalW) / 2);

    ctx.save();
    ctx.globalAlpha = clamp01(alphaVal);
    for (let i = 0; i < WHOLE_ITEMS.length; i++) {
      const it = WHOLE_ITEMS[i];
      const w = widths[i];
      const lit = it.valid && it.n === this._pickedWhole;
      const bg = !it.valid ? c.raised : lit ? c.accent : c.raised;
      const rim = !it.valid ? c.bad : lit ? darken(c.accent, 0.42) : c.stroke;
      const ink = !it.valid ? c.bad : lit ? inkOn(c, c.accent) : c.label;
      const scaleOff = !it.valid ? pulse * 2.5 : 0;

      const bx = x - scaleOff;
      const by = y - scaleOff;
      const bw = w + scaleOff * 2;
      const bh = chipH + scaleOff * 2;

      rr(ctx, bx, by + 3.5, bw, bh, 14);
      ctx.fillStyle = darken(bg, 0.35);
      ctx.fill();
      rr(ctx, bx, by, bw, bh, 14);
      ctx.fillStyle = bg;
      ctx.fill();
      ctx.strokeStyle = rim;
      ctx.lineWidth = lit || !it.valid ? 3 : 2.5;
      ctx.stroke();

      ctx.font = font(c, 800, 26, true);
      ctx.fillStyle = ink;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(it.label, bx + bw / 2, by + bh / 2 + 1);

      if (!it.valid) {
        // Strike-through line across 2.5th
        ctx.strokeStyle = c.bad;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(bx + 14, by + bh / 2);
        ctx.lineTo(bx + bw - 34, by + bh / 2);
        ctx.stroke();
      }

      this._chipBoxes.push({ x0: bx, y0: by, w: bw, h: bh, n: it.n, valid: it.valid });
      x += w + gap;
    }
    ctx.restore();

    const rowX = Math.round((STAGE_W - totalW) / 2);
    this._drawFocusHalo(ctx, c, 'whole-n-row', rowX - 6, y - 6, totalW + 12, chipH + 12, 16);
  }

  _drawFocusHalo(ctx, c, id, x, y, w, h, r) {
    if (!this._focusOn(id)) return;
    ctx.save();
    rr(ctx, x, y, w, h, r);
    ctx.strokeStyle = alpha(c.accent, 0.45);
    ctx.lineWidth = 4;
    ctx.stroke();
    rr(ctx, x, y, w, h, r);
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.restore();
  }

  testState() {
    const tier = this._viewTier();
    return {
      stage: this.stage,
      tier,
      seekMode: this._seekMode,
      setupBeat: this._setupBeat,
      gaps: [3, 5],
      a: tier === 'setup0' ? null : 2,
      u: tier === 'setup0' ? null : 2,
      bracketsShown: tier === 'b1' || tier === 'b2',
      wholeRowShown: tier === 'b2',
      pickedWhole: this._pickedWhole,
      focusIds: NthSecondScene.FOCUS_IDS,
    };
  }
}
