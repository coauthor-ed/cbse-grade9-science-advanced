// ColumnRunScene.js - L02 blk-l02-s03 (3-beat POE explain + worlds short-high/tall-high),
// q-l02-s03 (setup short-high + whatIf tall-high), AND q-l02-g01 (predict-grid@1 via WORLDS).
// Built on shared Quill cast: LabBackdrop('bench') + ChromatoColumn.
// WORLDS (all 3): short-low (height:'short', solventLevel:0.45), short-high (height:'short', solventLevel:0.95), tall-high (height:'tall', solventLevel:0.95).
// No duplicate Short/Tall button in CONTROLS (host 'Switch the world' bar handles it!); keeps Replay + draggable solvent-front handle.
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  alpha, mix, lighten, darken, inkOn, clamp01, inOutSine, rr, font,
} from 'simulations/base/kit/SimLook.js';
import { drawLabBackdrop, drawFocusHalo, isLightLab } from '../shared/LabBackdrop.js';
import { drawChromatoColumn } from '../shared/ChromatoColumn.js';

const W = 680;
const H = 390;
const BENCH_Y = 322;
const COL_RECT = { x: 46, y: 8, w: 300, h: 350 };

const PACK_SHORT = 0.54;
const PACK_TALL = 0.86;
const HANDLE_X = 326;
const PHASE_BOXES = {
  eluent: { x: 382, y: 37, w: 120, h: 38 },
  mobile: { x: 382, y: 129, w: 210, h: 38 },
  stationary: { x: 382, y: 221, w: 250, h: 38 },
};

const MAP_3 = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
];
const MAP_SETUP = [
  [{ idx: 3, dwellMs: null }],
];

function pigmentColors(t) {
  const mixGreen = darken(mix(t.good, t.s3, 0.45), 0.24);
  const colA = darken(mix(t.good, t.gold, 0.34), 0.28); // deep olive-green (strongest grip, top)
  const colB = mix(t.good, t.s3, 0.36);                // bright green (medium grip, middle)
  const colC = mix(t.gold, lighten(t.good, 0.32), 0.36); // pale yellow-green (weakest grip, leaves first)
  return { mixGreen, colA, colB, colC };
}

function drawBadge(ctx, t, text, x, y, opts = {}) {
  const light = isLightLab(t);
  const size = opts.size ?? 26;
  const align = opts.align ?? 'left';
  const bg = opts.bg ?? (light ? t.bgSurface : mix(t.bgSurface, t.stroke, 0.22));
  const rim = opts.rim ?? alpha(t.stroke, light ? 0.72 : 0.84);
  ctx.save();
  ctx.font = font(t, 700, size, false);
  const padX = 14;
  const bh = size + 12;
  const bw = Math.ceil(ctx.measureText(text).width + padX * 2);
  const rx = align === 'center' ? Math.round(x - bw / 2)
    : align === 'right' ? Math.round(x - bw)
    : Math.round(x);
  const ry = Math.round(y - bh / 2);
  rr(ctx, rx, ry, bw, bh, 11);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.strokeStyle = rim;
  ctx.lineWidth = opts.lit ? 3.5 : 2.3;
  ctx.stroke();
  ctx.fillStyle = opts.fg ?? (opts.bg ? inkOn(t, bg) : t.label);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, rx + bw / 2, ry + bh / 2 + 1);
  ctx.restore();
  return { x: rx, y: ry, w: bw, h: bh };
}

export class ColumnRunScene extends SimScene {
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
  static ARIA_LABEL = 'A gravity-fed chromatography column with draggable solvent front: bands a (top, strongest grip), b (middle), and c (bottom, weakest grip) travel downward so c drips into the flask first. Switching between short and tall packing widens the gap between b and c without flipping the order.';
  static CONTROLS = [
    { type: 'button', id: 'replay', label: 'Replay' },
  ];
  static WORLDS = {
    'short-low':  { label: { en: 'Short, low solvent' }, params: { height: 'short', solventLevel: 0.45 } },
    'short-high': { label: { en: 'Short packing' },      params: { height: 'short', solventLevel: 0.95 } },
    'tall-high':  { label: { en: 'Tall packing' },       params: { height: 'tall',  solventLevel: 0.95 } },
  };

  constructor(container, config) {
    super(container, config);
    this._height = 'short';
    this._packFrom = PACK_SHORT;
    this._packTo = PACK_SHORT;
    this._uStart = 0;
    this._uTarget = 0.95;
    this._u = 0.95;
    this._animT = 0;
    this._animDur = 0.9;
    this._haloT = 0;
    this._haloDur = 0;
    this._dragging = false;
    this._worldApplied = false;
    this._lastCol = null;
    this._bandBoxes = {};
    this._handleBox = { x: HANDLE_X - 22, y: 120, w: 44, h: 44 };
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
    const pb = PHASE_BOXES;
    const hb = this._handleBox;
    const packBox = b ? [b.packing.x - 8, b.packing.y - 6, b.packing.w + 16, b.packing.h + 12] : [132, 96, 84, 134];
    const eluBox = b ? [b.eluent.x - 8, b.eluent.y - 6, b.eluent.w + 16, b.eluent.h + 12] : [132, 26, 84, 64];
    const flaskBox = b ? [b.flask.x - 8, b.flask.y - 6, b.flask.w + 16, b.flask.h + 12] : [114, 274, 102, 84];
    return {
      'band-a': this._bandBoxes.a ?? [132, 104, 118, 36],
      'band-b': this._bandBoxes.b ?? [132, 152, 118, 36],
      'band-c': this._bandBoxes.c ?? [132, 198, 118, 36],
      'collect-flask': flaskBox,
      'stationary-phase': this.stage === 1
        ? [pb.stationary.x - 6, pb.stationary.y - 6, pb.stationary.w + 12, pb.stationary.h + 12]
        : packBox,
      'mobile-phase': [pb.mobile.x - 6, pb.mobile.y - 6, pb.mobile.w + 12, pb.mobile.h + 12],
      'eluent-top': this.stage === 1
        ? [pb.eluent.x - 6, pb.eluent.y - 6, pb.eluent.w + 12, pb.eluent.h + 12]
        : eluBox,
      'solvent-handle': [hb.x - 8, hb.y - 8, hb.w + 16, hb.h + 16],
    };
  }

  worldValues() {
    return {
      ...super.worldValues(),
      height: this._height,
      solventLevel: Number(this._u.toFixed(2)),
    };
  }

  _currentPackFrac() {
    const p = this._animDur > 0 ? clamp01(this._animT / Math.min(0.32, this._animDur)) : 1;
    return this._packFrom + (this._packTo - this._packFrom) * inOutSine(p);
  }

  _runTo(height, targetU, durSec, notifyId = null) {
    const nextH = height === 'tall' ? 'tall' : 'short';
    this._packFrom = this._currentPackFrac();
    this._height = nextH;
    this._packTo = nextH === 'tall' ? PACK_TALL : PACK_SHORT;
    this._uStart = 0;
    this._uTarget = clamp01(targetU);
    this._u = 0;
    this._animDur = durSec;
    this._animT = 0;
    this._haloT = 0;
    this._haloDur = 0;
    this.animateFor(Math.ceil(durSec * 1000) + 160);
    if (notifyId) {
      this.worldChanged?.(notifyId, { height: nextH, solventLevel: this._uTarget }, 'beat');
    }
    this.requestUiUpdate?.();
  }

  applyWorldParams(params) {
    if (!params) return;
    const h = params.height === 'tall' ? 'tall' : (params.height === 'short' ? 'short' : this._height);
    const lvl = typeof params.solventLevel === 'number' ? clamp01(params.solventLevel) : this._uTarget;
    this._worldApplied = true;
    this._runTo(h, lvl, 0.75, null);
  }

  setWorld(id, opts = {}) {
    return super.setWorld(id, opts);
  }

  enter(stage) {
    this._dragging = false;
    this._handleBox = { x: HANDLE_X - 22, y: 120, w: 44, h: 44 };
    if (this._isSetup() || stage === 3) {
      if (!this._worldApplied) {
        this._packFrom = PACK_SHORT;
        const wp = ColumnRunScene.WORLDS[this.config?.world]?.params;
        this._runTo(wp?.height ?? 'short', wp?.solventLevel ?? 0.95, 0.7, null);
      }
    } else if (stage === 0) {
      this._worldApplied = false;
      this._packFrom = PACK_SHORT;
      this._runTo('short', 0.95, 0.9, 'short-high');
    } else if (stage === 1) {
      this._worldApplied = false;
      this._height = 'short';
      this._packFrom = PACK_SHORT;
      this._packTo = PACK_SHORT;
      this._uStart = 0.95;
      this._uTarget = 0.95;
      this._u = 0.95;
      this._animDur = 0;
      this._animT = 0;
      this._haloDur = 0.7;
      this._haloT = 0;
      this.animateFor(850);
      this.worldChanged?.('short-high', { height: 'short', solventLevel: 0.95 }, 'beat');
    } else {
      this._worldApplied = false;
      this._packFrom = PACK_SHORT;
      this._runTo('tall', 0.95, 0.8, 'tall-high');
    }
    this.requestUiUpdate?.();
  }

  update(dt) {
    if (this._animDur > 0 && this._animT < this._animDur) {
      this._animT = Math.min(this._animDur, this._animT + dt);
      const p = clamp01(this._animT / this._animDur);
      this._u = this._uStart + (this._uTarget - this._uStart) * inOutSine(p);
    }
    if (this._haloDur > 0 && this._haloT < this._haloDur) {
      this._haloT = Math.min(this._haloDur, this._haloT + dt);
    }
  }

  busy() {
    return (this._animDur > 0 && this._animT < this._animDur)
      || (this._haloDur > 0 && this._haloT < this._haloDur)
      || this._dragging;
  }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'replay') {
      if (this.stage === 1) {
        this._haloDur = 0.7;
        this._haloT = 0;
        this.animateFor(850);
      } else {
        this._runTo(this._height, this._uTarget, 0.85, null);
      }
    }
  }

  _setUFromPointerY(py) {
    const b = this._lastCol?.boxes?.packing;
    if (!b || b.h <= 4) return;
    const raw = clamp01((py - b.y) / b.h);
    this._u = raw;
    this._uTarget = raw;
    this._uStart = raw;
    this._animDur = 0;
    this._animT = 0;
    this.animateFor(360);
  }

  pointerDown(pt) {
    if (this._isSetup() || this.stage === 1) return false;
    const hb = this._handleBox;
    const nearHandle = pt.x >= hb.x - 16 && pt.x <= hb.x + hb.w + 18
      && pt.y >= hb.y - 20 && pt.y <= hb.y + hb.h + 20;
    const pack = this._lastCol?.boxes?.packing;
    const inTrack = pack && pt.x >= HANDLE_X - 28 && pt.x <= HANDLE_X + 28
      && pt.y >= pack.y - 14 && pt.y <= pack.y + pack.h + 14;
    if (nearHandle || inTrack) {
      this._dragging = true;
      this._setUFromPointerY(pt.y);
      return true;
    }
    return false;
  }

  pointerMove(pt) {
    if (!this._dragging) return false;
    this._setUFromPointerY(pt.y);
    return true;
  }

  pointerUp() {
    this._dragging = false;
  }

  _computeBands(t, u, isTall) {
    const cols = pigmentColors(t);
    if (u < 0.22) {
      return [
        { yFrac: 0.04 + u * 0.50, thickness: 0.16, color: cols.mixGreen, label: '' },
      ];
    }
    // Continuous, strictly monotonic downward trajectories from yFrac = 0.15 at u = 0.22.
    // Tall packing spreads a, b, c cleanly apart while order (a above b above c) never flips.
    const r = (u - 0.22) / 0.73; // 0 at u=0.22, ~0.315 at u=0.45, 1.0 at u=0.95
    const s = clamp01((u - 0.22) / 0.38);
    const yA = Math.min(0.98, 0.15 + (isTall ? 0.05 : 0.12) * r);
    const yB = Math.min(0.98, 0.15 + (isTall ? 0.41 : 0.57) * r);
    const yC = Math.min(0.98, 0.15 + 0.81 * r);
    const thick = 0.13 - 0.01 * s;
    return [
      { yFrac: yA, thickness: thick, color: mix(cols.mixGreen, cols.colA, s), label: 'a' },
      { yFrac: yB, thickness: thick, color: mix(cols.mixGreen, cols.colB, s), label: 'b' },
      { yFrac: yC, thickness: thick, color: mix(cols.mixGreen, cols.colC, s), label: 'c' },
    ];
  }

  draw(ctx, t) {
    const light = isLightLab(t);
    const cols = pigmentColors(t);
    const u = this._u;
    const isTall = this._height === 'tall';
    const packFrac = this._currentPackFrac();
    const bands = this._computeBands(t, u, isTall);

    // 1. Shared indoor lab bench backdrop
    drawLabBackdrop(ctx, W, H, t, { mode: 'bench', benchY: BENCH_Y, seed: 31 });

    // 2. Shared gravity-fed ChromatoColumn
    const cDripping = u >= 0.84;
    const animating = this._animDur > 0 && this._animT < this._animDur;
    const flaskLevel = cDripping ? clamp01((u - 0.80) / 0.18) * 0.42 : 0;

    // Beat 1 smooth 0.7s sequential halo weights (stationary -> mobile -> eluent) — eased, no 1-frame pop
    const haloWeights = [0, 0, 0];
    if (this.stage === 1 && this._haloDur > 0 && this._haloT < this._haloDur) {
      const hf = this._haloT / this._haloDur;
      // Order: index 2 (stationary) 0..0.42, index 1 (mobile) 0.28..0.72, index 0 (eluent) 0.56..1.0
      const wins = [
        [0.56, 1.00], // eluent
        [0.28, 0.72], // mobile
        [0.00, 0.44], // stationary
      ];
      for (let i = 0; i < 3; i++) {
        const [a0, a1] = wins[i];
        if (hf > a0 && hf < a1) {
          haloWeights[i] = Math.sin(((hf - a0) / (a1 - a0)) * Math.PI);
        }
      }
    }

    const col = drawChromatoColumn(ctx, COL_RECT, t, {
      packingHeight: packFrac,
      eluentLevel: Math.max(0.22, 0.86 - u * 0.50),
      topWool: true,
      bottomWool: true,
      bands,
      stopcockOpen: cDripping || (animating && u > 0.2),
      dropPhase: ((this._animT * 2.2) + (this._haloT * 1.4) + u * 3.1) % 1,
      dropColor: cDripping ? cols.colC : t.water,
      flaskFill: flaskLevel,
      flaskColor: cols.colC,
      flaskLabel: flaskLevel > 0.12 ? 'c' : '',
      showStand: true,
      focusId: null,
      labelSize: 33,
    });
    this._lastCol = col;

    // Smooth eased column-part halo on beat 1
    if (this.stage === 1) {
      const targetBoxes = [col.boxes.eluent, col.boxes.bands, col.boxes.packing];
      for (let i = 0; i < 3; i++) {
        const hw = haloWeights[i];
        if (hw > 0.02) {
          ctx.save();
          ctx.globalAlpha = hw;
          drawFocusHalo(ctx, t, targetBoxes[i].x, targetBoxes[i].y, targetBoxes[i].w, targetBoxes[i].h, 12);
          ctx.restore();
        }
      }
    }

    // Record exact band bounding boxes for narrParts()
    const pb = col.boxes.packing;
    if (bands.length >= 3) {
      const ya = col.bandY(bands[0].yFrac);
      const yb = col.bandY(bands[1].yFrac);
      const yc = col.bandY(bands[2].yFrac);
      this._bandBoxes = {
        a: [pb.x - 6, ya - 18, pb.w + 90, 36],
        b: [pb.x - 6, yb - 18, pb.w + 90, 36],
        c: [pb.x - 6, yc - 18, pb.w + 90, 36],
      };
    }

    // 3. Draggable solvent-front track & handle right of the column (interactive on lesson beats)
    const frontY = pb.y + u * pb.h;
    this._drawSolventHandle(ctx, t, pb, frontY, light);

    // 4. Right-hand beat-specific clean info panel (zero overlap, >= 26px text)
    if (this.stage === 1 && !this._isSetup()) {
      this._drawPhaseLabels(ctx, t, col, haloWeights);
    } else {
      this._drawRunSummary(ctx, t, isTall, u, cDripping, cols, light);
    }
  }

  _drawSolventHandle(ctx, t, packBox, frontY, light) {
    const x0 = packBox.x + 2;
    const x1 = packBox.x + packBox.w - 2;

    ctx.save();
    // Dashed solvent-front line inside the column + leader to handle
    ctx.strokeStyle = alpha(t.water, 0.9);
    ctx.lineWidth = 2.4;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(x0, frontY);
    ctx.lineTo(x1, frontY);
    ctx.stroke();
    ctx.setLineDash([]);

    // Vertical drag rail right of band pills (shown on interactive drag beats 0 & 2, hidden on beat 1 naming diagram)
    if (!this._isSetup() && this.stage !== 1) {
      const trackTop = packBox.y;
      const trackBot = packBox.y + packBox.h;
      ctx.strokeStyle = alpha(t.stroke, 0.36);
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(HANDLE_X, trackTop);
      ctx.lineTo(HANDLE_X, trackBot);
      ctx.stroke();

      // Filled travelled portion
      ctx.strokeStyle = t.water;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(HANDLE_X, trackTop);
      ctx.lineTo(HANDLE_X, frontY);
      ctx.stroke();

      // Draggable circular knob (large 32px diameter visual, >= 44px hit target)
      const r = this._dragging ? 17 : 15;
      ctx.fillStyle = light ? t.bgSurface : mix(t.bgSurface, t.stroke, 0.25);
      ctx.strokeStyle = t.accent;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(HANDLE_X, frontY, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Downward chevron inside knob
      ctx.strokeStyle = t.accent;
      ctx.lineWidth = 2.8;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(HANDLE_X - 5, frontY - 2);
      ctx.lineTo(HANDLE_X, frontY + 4);
      ctx.lineTo(HANDLE_X + 5, frontY - 2);
      ctx.stroke();
    }
    this._handleBox = { x: HANDLE_X - 22, y: frontY - 22, w: 44, h: 44 };
    ctx.restore();
  }

  _drawPhaseLabels(ctx, t, col, haloWeights) {
    const b = col.boxes;
    const x = 384;
    // Draw a crisp downward mobile-phase flow arrow cleanly between band pills and right tags
    const arrowX = 332;
    const arrowY0 = b.packing.y + 8;
    const arrowY1 = b.packing.y + b.packing.h - 6;
    const mobLit = haloWeights[1] ?? 0;
    ctx.save();
    ctx.strokeStyle = mobLit > 0.05 ? mix(t.water, t.annot ?? t.accent, mobLit) : t.water;
    ctx.fillStyle = ctx.strokeStyle;
    ctx.lineWidth = 4 + mobLit * 1.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(arrowX, arrowY0);
    ctx.lineTo(arrowX, arrowY1);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(arrowX - 8, arrowY1 - 11);
    ctx.lineTo(arrowX, arrowY1 + 2);
    ctx.lineTo(arrowX + 8, arrowY1 - 11);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    const items = [
      { key: 'eluent', text: 'Eluent', y: 56, ty: b.eluent.y + b.eluent.h * 0.45, tx: b.eluent.x + b.eluent.w + 4 },
      { key: 'mobile', text: 'Mobile phase', y: 148, ty: (arrowY0 + arrowY1) * 0.5, tx: arrowX + 10 },
      { key: 'stationary', text: 'Stationary phase', y: 244, ty: b.packing.y + b.packing.h - 10, tx: b.packing.x + b.packing.w + 4, elbowY: b.packing.y + b.packing.h + 10 },
    ];

    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      const hw = haloWeights[i] ?? 0;
      const box = drawBadge(ctx, t, it.text, x, it.y, {
        align: 'left',
        size: 26,
        lit: hw > 0.3,
        rim: hw > 0.05 ? mix(t.stroke, t.annot ?? t.accent, hw) : undefined,
      });
      if (hw > 0.02) {
        ctx.save();
        ctx.globalAlpha = hw;
        drawFocusHalo(ctx, t, box.x, box.y, box.w, box.h, 11);
        ctx.restore();
      }
      ctx.save();
      ctx.strokeStyle = hw > 0.05 ? mix(alpha(t.label, 0.55), t.annot ?? t.accent, hw) : alpha(t.label, 0.55);
      ctx.lineWidth = 2.4 + hw * 1.2;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(box.x - 4, it.y);
      if (it.elbowY) {
        // Route cleanly below the c pill so zero leader line crosses any band label
        ctx.lineTo(arrowX + 14, it.y);
        ctx.lineTo(it.tx, it.ty);
      } else {
        ctx.lineTo(it.tx, it.ty);
      }
      ctx.stroke();
      ctx.restore();
    }
  }

  _drawRunSummary(ctx, t, isTall, u, cDripping, cols, light) {
    const cardX = 376;
    const cardY = 44;
    const cardW = 282;
    const cardH = 228;
    const cardBg = light ? t.bgSurface : mix(t.bgSurface, t.stroke, 0.2);

    ctx.save();
    rr(ctx, cardX, cardY + 3, cardW, cardH, 16);
    ctx.fillStyle = alpha(darken(t.bgDeep, 0.45), light ? 0.14 : 0.35);
    ctx.fill();

    rr(ctx, cardX, cardY, cardW, cardH, 16);
    ctx.fillStyle = cardBg;
    ctx.fill();
    ctx.strokeStyle = alpha(t.stroke, light ? 0.7 : 0.85);
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Header pill: Short packing / Tall packing
    const modeLabel = isTall ? 'Tall packing' : 'Short packing';
    drawBadge(ctx, t, modeLabel, cardX + 16, cardY + 34, {
      align: 'left',
      size: 26,
      bg: isTall ? t.accent : mix(t.bgDeep, t.stroke, light ? 0.16 : 0.32),
      fg: isTall ? inkOn(t, t.accent) : t.label,
    });

    // Concise status rows (>= 26px)
    ctx.font = font(t, 700, 26, false);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = t.label;
    ctx.fillText('Leaves: c, b, a', cardX + 18, cardY + 96);

    const gapText = u < 0.60 ? 'Gap: partly split'
      : isTall ? 'Gap: wide, clean'
      : 'Gap: narrow';
    ctx.fillStyle = t.label;
    ctx.fillText(gapText, cardX + 18, cardY + 144);

    // Flask status dot + text
    const flaskText = cDripping ? 'Flask: c first' : 'Flask: none yet';
    ctx.beginPath();
    ctx.arc(cardX + 28, cardY + 192, 9, 0, Math.PI * 2);
    ctx.fillStyle = cDripping ? cols.colC : alpha(t.stroke, 0.3);
    ctx.fill();
    ctx.strokeStyle = alpha(t.stroke, 0.75);
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = t.label;
    ctx.fillText(flaskText, cardX + 48, cardY + 192);
    ctx.restore();
  }

  testState() {
    const isTall = this._height === 'tall';
    return {
      stage: this.stage,
      height: this._height,
      solventLevel: Number(this._u.toFixed(2)),
      bands: this._u < 0.22 ? 1 : 3,
      cInFlask: this._u >= 0.84,
      order: 'a,b,c',
      wideGap: isTall && this._u >= 0.85,
    };
  }
}
