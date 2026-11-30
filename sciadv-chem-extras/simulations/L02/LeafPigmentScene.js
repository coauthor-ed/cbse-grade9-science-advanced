// LeafPigmentScene.js - L02 blk-l02-s01 (3-beat hook) AND blk-l02-s02 (poe-predict@1 setup, ZERO spoiler).
// Built on shared Quill cast: LabBackdrop('bench') + ChromatoColumn.
// s01 b0: Paper-strip recall jar on left beside beaker of uniform dark-green leaf extract + glass dropper (0.6s pulse -> droplet forms).
// s01 b1: Shared ChromatoColumn centre stage; 0.7s animation: dark-green drop lands atop white packing, clear solvent pours above.
// s01 b2: Stopcock opens; 0.9s downward gravity flow splits single green drop into 3 unlabelled green/yellow bands (0.30, 0.62, 0.92), pausing above stopcock. Replay re-runs.
// s02 setup (hostRole === 'setup' / beatCount === 0): ZERO SPOILER — single UNSEPARATED dark-green band at TOP of packing, clear solvent above, closed stopcock, empty flask, beside 3 neutral grip cards (a/b/c).
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  alpha, mix, lighten, darken, inkOn, clamp01, inOutSine, rr, font, drawShadow,
} from 'simulations/base/kit/SimLook.js';
import {
  glassBox, drawGlass, drawGlassFront, drawGlassLiquid,
} from 'simulations/base/kit/SimGlass.js';
import { drawLabBackdrop, isLightLab } from '../shared/LabBackdrop.js';
import { drawChromatoColumn } from '../shared/ChromatoColumn.js';

const W = 680;
const H = 390;
const BENCH_Y = 322;
const COL_CENTER = { x: 184, y: 10, w: 312, h: 344 };
const COL_SETUP = { x: 26, y: 10, w: 300, h: 344 };
const PAPER_BOX = { x: 56, y: 90, w: 176, h: 276 };
const EXTRACT_BOX = { x: 318, y: 38, w: 280, h: 306 };
const GRIP_BOX = { x: 342, y: 32, w: 322, h: 274 };

const MAP_3 = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
];
const MAP_SETUP = [
  [{ idx: 3, dwellMs: null }],
];

// Band resting fractions on s01 b2 (all strictly above stopcock, unlabelled)
const BAND_Y_TARGETS = [0.30, 0.62, 0.92];
const GRIP_ITEMS = [
  { name: 'Part a', label: 'strongest grip', dots: 3 },
  { name: 'Part b', label: 'medium grip', dots: 2 },
  { name: 'Part c', label: 'weakest grip', dots: 1 },
];

function leafColors(t) {
  const extract = darken(mix(t.good, t.s3, 0.45), 0.24);
  const olive = darken(mix(t.good, t.gold, 0.34), 0.28);
  const bright = mix(t.good, t.s3, 0.36);
  const paleYellow = mix(t.gold, lighten(t.good, 0.32), 0.36);
  return { extract, olive, bright, paleYellow };
}

function drawTag(ctx, t, text, x, y, opts = {}) {
  const light = isLightLab(t);
  const size = opts.size ?? 26;
  const align = opts.align ?? 'center';
  const bg = opts.bg ?? (light ? t.bgSurface : mix(t.bgSurface, t.stroke, 0.22));
  const rim = opts.rim ?? alpha(t.stroke, light ? 0.72 : 0.82);
  ctx.save();
  ctx.font = font(t, 700, size, false);
  const padX = 14;
  const th = size + 12;
  const tw = Math.ceil(ctx.measureText(text).width + padX * 2);
  const rx = align === 'left' ? x : align === 'right' ? x - tw : x - tw / 2;
  const ry = y - th / 2;
  rr(ctx, rx, ry, tw, th, 10);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.strokeStyle = rim;
  ctx.lineWidth = 2.2;
  ctx.stroke();
  ctx.fillStyle = opts.fg ?? (opts.bg ? inkOn(t, bg) : t.label);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, rx + tw / 2, ry + th / 2 + 1);
  ctx.restore();
  return { x: rx, y: ry, w: tw, h: th };
}

function drawPointerLine(ctx, t, x0, y0, x1, y1) {
  ctx.save();
  ctx.strokeStyle = alpha(t.label, 0.65);
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
  ctx.fillStyle = alpha(t.label, 0.75);
  ctx.beginPath();
  ctx.arc(x1, y1, 3.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export class LeafPigmentScene extends SimScene {
  static WIDTH = W;
  static HEIGHT = H;
  static VISUAL_PROFILE = 'rich';
  static SETTING = 'lab';
  static CONTINUOUS = false;
  static CONTROLS_IN_SIGHT = true;
  static NOTE_STAGE = -1;
  static BEAT_STEP_MAP = MAP_3;
  static BEAT_MAPS = {
    3: MAP_3,
    1: MAP_SETUP,
    0: MAP_SETUP,
    [Number.MAX_SAFE_INTEGER]: MAP_SETUP,
  };
  static ARIA_LABEL = 'Column chromatography of green leaf extract: first recalling a paper strip beside a beaker of uniform dark-green leaf extract, then loading one drop atop a white packed glass column with clear solvent above a stopcock, and watching three unlabelled green and yellow bands separate downward under gravity.';
  static CONTROLS = [
    { type: 'button', id: 'replay', label: 'Replay' },
  ];

  constructor(container, config) {
    super(container, config);
    this._animT = 0;
    this._animDur = 0.6;
    this._lastCol = null;
  }

  noteRows() { return []; }

  _isSetup() {
    return this.hostRole === 'setup'
      || this.stage === 3
      || this.beatCount === 0
      || this.beatCount === 1
      || this.beatCount >= 999;
  }

  isControlHidden(id) {
    if (id === 'replay') return this._isSetup();
    return false;
  }

  narrParts() {
    const b = this._lastCol?.boxes;
    const pb = PAPER_BOX;
    const eb = EXTRACT_BOX;
    const gb = GRIP_BOX;
    const colBox = b ? [b.column.x - 6, b.column.y - 4, b.column.w + 12, b.column.h + 8] : [296, 18, 88, 224];
    const packTopY = b ? b.packing.y : 108;
    const packX = b ? b.packing.x : 308;
    const packW = b ? b.packing.w : 64;
    return {
      'paper-recall': [pb.x, pb.y, pb.w, pb.h],
      'leaf-extract': [eb.x, eb.y, eb.w, eb.h],
      'packed-column': b ? [b.packing.x - 8, b.packing.y - 6, b.packing.w + 16, b.packing.h + 12] : colBox,
      'mixture-band': [packX - 8, packTopY - 4, packW + 16, 40],
      'eluent-layer': b ? [b.eluent.x - 8, b.eluent.y - 6, b.eluent.w + 16, b.eluent.h + 12] : [304, 34, 72, 74],
      'stopcock': b ? [b.stopcock.x - 6, b.stopcock.y - 6, b.stopcock.w + 12, b.stopcock.h + 12] : [308, 212, 76, 42],
      'collect-flask': b ? [b.flask.x - 8, b.flask.y - 6, b.flask.w + 16, b.flask.h + 12] : [292, 268, 96, 86],
      'moving-bands': b ? [b.bands.x - 8, b.bands.y - 4, b.bands.w + 16, b.bands.h + 8] : [304, 108, 72, 118],
      'starting-band': [packX - 8, packTopY - 4, packW + 16, 42],
      'grip-cards': [gb.x, gb.y, gb.w, gb.h],
    };
  }

  _startAnim(durSec) {
    this._animDur = durSec;
    this._animT = 0;
    this.animateFor(Math.ceil(durSec * 1000) + 140);
  }

  enter(stage) {
    if (this._isSetup() || stage === 3) {
      this._animDur = 0.01;
      this._animT = 0.01;
      this._lastCol = null;
    } else if (stage === 0) {
      this._startAnim(0.6);
    } else if (stage === 1) {
      this._startAnim(0.7);
    } else {
      this._startAnim(0.9);
    }
    this.requestUiUpdate?.();
  }

  update(dt) {
    if (this._animT < this._animDur) {
      this._animT = Math.min(this._animDur, this._animT + dt);
    }
  }

  busy() {
    return this._animT < this._animDur;
  }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'replay') {
      if (this.stage === 0) this._startAnim(0.6);
      else if (this.stage === 1) this._startAnim(0.7);
      else this._startAnim(0.9);
    }
  }

  draw(ctx, t) {
    drawLabBackdrop(ctx, W, H, t, { mode: 'bench', benchY: BENCH_Y, seed: 23 });
    const p = this._animDur > 0 ? clamp01(this._animT / this._animDur) : 1;
    const ease = inOutSine(p);

    if (this._isSetup() || this.stage === 3) {
      this._drawSetup(ctx, t);
    } else if (this.stage === 0) {
      this._drawBeat0(ctx, t, ease);
    } else if (this.stage === 1) {
      this._drawBeat1(ctx, t, ease);
    } else {
      this._drawBeat2(ctx, t, ease);
    }
  }

  _drawBeat0(ctx, t, ease) {
    const light = isLightLab(t);
    const cols = leafColors(t);

    // Left: Paper-strip recall jar on lab bench
    const jarX = 76;
    const jarY = 128;
    const jarW = 136;
    const jarH = 204;
    const jar = glassBox('beaker', jarX, jarY, jarW, jarH, { wall: 4 });
    drawShadow(ctx, t, jarX + jarW / 2, jarY + jarH + 4, jarW * 0.5, 7, 0.7);
    drawGlass(ctx, t, jar);

    // Thin solvent pool at bottom of recall jar
    drawGlassLiquid(ctx, t, jar, { level: 0.16, fill: t.water, opacity: 0.55 });

    // Hanging filter-paper strip inside jar with 3 crawled stripes pulsing gently
    const stripW = 48;
    const stripX = jarX + (jarW - stripW) / 2;
    const stripTop = jarY + 18;
    const stripH = jarH - 34;
    const paperCol = light ? lighten(t.bgSurface, 0.06) : mix(t.label, t.bgSurface, 0.25);

    ctx.save();
    // Wooden/glass rod holding the strip
    rr(ctx, jarX - 6, jarY + 8, jarW + 12, 10, 5);
    ctx.fillStyle = mix(t.stroke, t.gold, 0.35);
    ctx.fill();
    ctx.strokeStyle = darken(t.stroke, 0.3);
    ctx.lineWidth = 2;
    ctx.stroke();

    // Filter paper rectangle
    rr(ctx, stripX, stripTop, stripW, stripH, 4);
    ctx.fillStyle = paperCol;
    ctx.fill();
    ctx.strokeStyle = alpha(t.stroke, 0.5);
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // 3 crawled colour bands rising gently during 0.6s animation
    const crawl = 0.55 + 0.45 * ease;
    const pulse = 1 + Math.sin(ease * Math.PI) * 0.16;
    const stripes = [
      { dy: 0.72, col: cols.olive },
      { dy: 0.48, col: cols.bright },
      { dy: 0.25, col: cols.paleYellow },
    ];
    for (const s of stripes) {
      const sy = stripTop + stripH - (1 - s.dy) * stripH * crawl;
      const sh = 13 * pulse;
      ctx.fillStyle = alpha(s.col, 0.9);
      rr(ctx, stripX + 4, sy - sh / 2, stripW - 8, sh, 4);
      ctx.fill();
    }
    ctx.restore();
    drawGlassFront(ctx, t, jar);
    drawTag(ctx, t, 'Paper strip', jarX + jarW / 2, 74);

    // Centre-right: Beaker of uniform dark-green leaf extract + leaf + glass dropper
    const bkrX = 352;
    const bkrY = 178;
    const bkrW = 166;
    const bkrH = 156;
    const bkr = glassBox('beaker', bkrX, bkrY, bkrW, bkrH, { wall: 4.5 });
    drawShadow(ctx, t, bkrX + bkrW / 2, bkrY + bkrH + 4, bkrW * 0.52, 8, 0.75);
    drawGlass(ctx, t, bkr);
    drawGlassLiquid(ctx, t, bkr, { level: 0.68, fill: cols.extract, opacity: 0.94, front: true });

    // Small fresh green leaf leaning beside the beaker on the bench
    ctx.save();
    const lx = bkrX + bkrW + 46;
    const ly = BENCH_Y + 6;
    drawShadow(ctx, t, lx, ly + 8, 34, 5, 0.5);
    ctx.translate(lx, ly);
    ctx.rotate(-0.35);
    ctx.beginPath();
    ctx.moveTo(-36, 4);
    ctx.quadraticCurveTo(-8, -28, 38, -2);
    ctx.quadraticCurveTo(-2, 24, -36, 4);
    ctx.closePath();
    ctx.fillStyle = mix(t.good, cols.extract, 0.45);
    ctx.fill();
    ctx.strokeStyle = darken(cols.extract, 0.28);
    ctx.lineWidth = 2.4;
    ctx.stroke();
    // Leaf midrib vein
    ctx.beginPath();
    ctx.moveTo(-30, 3);
    ctx.quadraticCurveTo(0, -1, 30, -2);
    ctx.strokeStyle = alpha(lighten(t.good, 0.35), 0.85);
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();

    // Glass dropper hovering above beaker, drawing up dark-green liquid + forming droplet over 0.6s
    const dropCx = bkrX + bkrW * 0.5;
    const dropLift = (1 - ease) * 18;
    const bulbTop = 36 - dropLift * 0.3;
    const tubeTop = bulbTop + 34;
    const tipY = tubeTop + 74;

    ctx.save();
    // Rubber squeeze bulb
    rr(ctx, dropCx - 14, bulbTop, 28, 38, 13);
    ctx.fillStyle = t.proton ?? t.accent;
    ctx.fill();
    ctx.strokeStyle = darken(t.proton ?? t.accent, 0.35);
    ctx.lineWidth = 2.4;
    ctx.stroke();

    // Glass pipette barrel + tapered tip
    ctx.beginPath();
    ctx.moveTo(dropCx - 9, tubeTop);
    ctx.lineTo(dropCx - 9, tipY - 22);
    ctx.lineTo(dropCx - 3, tipY);
    ctx.lineTo(dropCx + 3, tipY);
    ctx.lineTo(dropCx + 9, tipY - 22);
    ctx.lineTo(dropCx + 9, tubeTop);
    ctx.closePath();
    ctx.fillStyle = alpha(t.glass, 0.25);
    ctx.fill();

    // Green extract rising inside dropper barrel during 0.6s animation
    const fillH = 14 + ease * 36;
    ctx.save();
    ctx.clip();
    ctx.fillStyle = cols.extract;
    ctx.fillRect(dropCx - 10, tipY - fillH, 20, fillH + 2);
    ctx.restore();

    ctx.strokeStyle = darken(t.glass, light ? 0.2 : 0.08);
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Swelling green droplet at dropper tip
    const dr = 3.5 + ease * 5.8;
    const dropY = tipY + dr * 1.15 + ease * 8;
    ctx.beginPath();
    ctx.moveTo(dropCx, dropY - dr * 1.45);
    ctx.bezierCurveTo(dropCx + dr * 0.95, dropY - dr * 0.2, dropCx + dr, dropY + dr * 0.85, dropCx, dropY + dr);
    ctx.bezierCurveTo(dropCx - dr, dropY + dr * 0.85, dropCx - dr * 0.95, dropY - dr * 0.2, dropCx, dropY - dr * 1.45);
    ctx.closePath();
    ctx.fillStyle = cols.extract;
    ctx.fill();
    ctx.strokeStyle = darken(cols.extract, 0.32);
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();

    drawTag(ctx, t, 'Leaf extract', 566, 74);
  }

  _drawBeat1(ctx, t, ease) {
    const cols = leafColors(t);
    const dropPhase = clamp01(ease / 0.45);
    const pourPhase = clamp01((ease - 0.3) / 0.7);

    // Band appears on top of white packing as the green drop lands
    const bands = dropPhase > 0.4
      ? [{ yFrac: 0.04, thickness: 0.14 * clamp01((dropPhase - 0.35) / 0.65), color: cols.extract }]
      : [];

    const col = drawChromatoColumn(ctx, COL_CENTER, t, {
      packingHeight: 0.68,
      eluentLevel: 0.74 * pourPhase,
      topWool: true,
      bottomWool: true,
      bands,
      stopcockOpen: false,
      flaskFill: 0,
      showStand: true,
      labelSize: 32,
    });
    this._lastCol = col;

    // Falling green droplet into top of column during first 0.45 of animation
    if (dropPhase < 0.92) {
      const cx = col.tipPos.x;
      const startY = COL_CENTER.y + 8;
      const endY = col.boxes.packing.y + 4;
      const dy = startY + dropPhase * (endY - startY);
      ctx.save();
      ctx.fillStyle = cols.extract;
      ctx.strokeStyle = darken(cols.extract, 0.35);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, dy, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // 4 clean 26px labels (left and right of column, zero overlap)
    const b = col.boxes;
    const solvTag = drawTag(ctx, t, 'Solvent', 118, 44, { align: 'center' });
    drawPointerLine(ctx, t, solvTag.x + solvTag.w + 4, 44, b.eluent.x - 2, b.eluent.y + 10);

    drawTag(ctx, t, 'Mixture', 554, 108, { align: 'center' });
    drawPointerLine(ctx, t, 490, 108, b.packing.x + b.packing.w + 2, b.packing.y + 12);

    drawTag(ctx, t, 'Packing', 554, 178, { align: 'center' });
    drawPointerLine(ctx, t, 490, 178, b.packing.x + b.packing.w + 2, b.packing.y + b.packing.h * 0.56);

    drawTag(ctx, t, 'Stopcock', 554, 248, { align: 'center' });
    drawPointerLine(ctx, t, 480, 248, b.stopcock.x + b.stopcock.w + 2, b.stopcock.y + b.stopcock.h * 0.5);
  }

  _drawBeat2(ctx, t, ease) {
    const cols = leafColors(t);
    const splitBlend = clamp01(ease * 1.35);
    const bandColors = [
      mix(cols.extract, cols.olive, splitBlend),
      mix(cols.extract, cols.bright, splitBlend),
      mix(cols.extract, cols.paleYellow, splitBlend),
    ];
    // Downward gravity flow from yFrac 0.04 -> 0.30, 0.62, 0.92 (unlabelled!)
    const bands = BAND_Y_TARGETS.map((target, idx) => ({
      yFrac: 0.04 + (target - 0.04) * ease,
      thickness: 0.13,
      color: bandColors[idx],
    }));

    const stillFlowing = this._animT < this._animDur - 0.02;
    const col = drawChromatoColumn(ctx, COL_CENTER, t, {
      packingHeight: 0.72,
      eluentLevel: 0.76 - ease * 0.34,
      topWool: true,
      bottomWool: true,
      bands,
      stopcockOpen: stillFlowing,
      dropPhase: (ease * 2.4) % 1,
      dropColor: t.water,
      flaskFill: 0.16 * ease,
      flaskColor: t.water,
      showStand: true,
      labelSize: 32,
    });
    this._lastCol = col;

    // 3 concise labels (zero band letters a/b/c, zero spoiler!)
    const b = col.boxes;
    drawTag(ctx, t, '3 bands', 554, 146, { align: 'center' });
    drawPointerLine(ctx, t, 492, 146, b.packing.x + b.packing.w + 4, b.packing.y + b.packing.h * 0.52);

    // Downward gravity flow arrow beside column
    const ax = b.packing.x + b.packing.w + 22;
    const ay0 = b.packing.y + 12;
    const ay1 = b.packing.y + b.packing.h - 10;
    ctx.save();
    ctx.strokeStyle = t.water;
    ctx.fillStyle = t.water;
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(ax, ay0);
    ctx.lineTo(ax, ay1);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(ax - 7, ay1 - 10);
    ctx.lineTo(ax, ay1 + 2);
    ctx.lineTo(ax + 7, ay1 - 10);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    drawTag(ctx, t, 'Paused', 554, 248, { align: 'center' });
    drawPointerLine(ctx, t, 492, 248, b.stopcock.x + b.stopcock.w + 2, b.stopcock.y + b.stopcock.h * 0.5);
  }

  _drawSetup(ctx, t) {
    const light = isLightLab(t);
    const cols = leafColors(t);

    // ZERO SPOILER: ONLY one UNSEPARATED dark-green band at TOP of white packing, closed stopcock, empty flask!
    const col = drawChromatoColumn(ctx, COL_SETUP, t, {
      packingHeight: 0.70,
      eluentLevel: 0.72,
      topWool: true,
      bottomWool: true,
      bands: [
        { yFrac: 0.05, thickness: 0.14, color: cols.extract },
      ],
      stopcockOpen: false,
      flaskFill: 0,
      showStand: true,
      labelSize: 32,
    });
    this._lastCol = col;

    // Neutral label for starting drop on top of column
    const b = col.boxes;
    drawTag(ctx, t, '1 drop', 66, 98, { align: 'center' });
    drawPointerLine(ctx, t, 114, 98, b.packing.x - 2, b.packing.y + 12);

    // Right: 3 completely neutral grip cards (a: strongest, b: medium, c: weakest) — ZERO colour spoilers!
    const gx = 348;
    const gy = 38;
    const gw = 310;
    const cardH = 78;
    const gap = 14;

    const cardBg = light ? t.bgSurface : mix(t.bgSurface, t.stroke, 0.2);
    const cardRim = alpha(t.stroke, light ? 0.72 : 0.84);
    const dotFilled = light ? darken(t.stroke, 0.2) : lighten(t.labelMuted, 0.25);
    const dotEmpty = alpha(t.stroke, 0.28);

    ctx.save();
    for (let i = 0; i < GRIP_ITEMS.length; i++) {
      const item = GRIP_ITEMS[i];
      const cy = gy + i * (cardH + gap);

      rr(ctx, gx, cy + 3, gw, cardH, 14);
      ctx.fillStyle = alpha(darken(t.bgDeep, 0.4), light ? 0.14 : 0.35);
      ctx.fill();

      rr(ctx, gx, cy, gw, cardH, 14);
      ctx.fillStyle = cardBg;
      ctx.fill();
      ctx.strokeStyle = cardRim;
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Neutral letter pill on left
      rr(ctx, gx + 14, cy + 16, 46, 46, 12);
      ctx.fillStyle = mix(t.bgDeep, t.stroke, light ? 0.12 : 0.28);
      ctx.fill();
      ctx.strokeStyle = cardRim;
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.font = font(t, 800, 28, true);
      ctx.fillStyle = t.label;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(item.name.slice(-1), gx + 37, cy + 40);

      // Grip text (>= 26px)
      ctx.font = font(t, 700, 26, false);
      ctx.fillStyle = t.label;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(item.label, gx + 74, cy + 29);

      // 3 neutral grip-strength anchor dots (same neutral ink across all 3 cards)
      for (let d = 0; d < 3; d++) {
        ctx.beginPath();
        ctx.arc(gx + 84 + d * 24, cy + 58, 6.5, 0, Math.PI * 2);
        ctx.fillStyle = d < item.dots ? dotFilled : dotEmpty;
        ctx.fill();
      }
    }
    ctx.restore();
  }

  testState() {
    const setup = this._isSetup() || this.stage === 3;
    const p = this._animDur > 0 ? clamp01(this._animT / this._animDur) : 1;
    return {
      stage: this.stage,
      setup,
      bands: setup ? 1 : (this.stage === 0 ? 0 : this.stage === 1 ? 1 : 3),
      unseparated: setup || this.stage === 1,
      progress: Number(p.toFixed(2)),
    };
  }
}
