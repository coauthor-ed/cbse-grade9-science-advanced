// BucketVsFermenterScene.js - L06 s01: open plastic bucket vs sealed steel fermenter.
// Beats:
//   0: Inoculum drops splash into both vessels; both settle green (37 C, 80% O2, 0 stray).
//   1: Bucket drifts (Temp 37->44 C, O2 80->22%, stray microbes spread); tank stays green while
//      impeller turns & bubbles rise; bucket fixes (Stir by hand, Air tube, Cool tray) give brief dips.
//   2: Failing bucket bars pulse sequentially beside steady green tank gauges.
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  alpha, mix, lighten, darken, inkOn, pill, drawBackdrop, drawFloor, drawShadow,
  drawCard, drawMeter, mulberry32, clamp01, lerp, inOutSine, outBack, rr, font,
} from 'simulations/base/kit/SimLook.js';
import {
  TAU, bioPalette, cushionBody, cushionDisc,
  drawFermenterTank, drawBacterium, drawBubbles,
} from '../shared/index.js';

const W = 680;
const H = 480;
const FLOOR_Y = 286;

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
];

const BUCKET = { x: 176, w: 138, h: 156 };
const TANK = { x: 500, y: 174, size: 212 };
const LEFT_CARD = { x: 16, y: 302, w: 316, h: 164 };
const RIGHT_CARD = { x: 348, y: 302, w: 316, h: 164 };

const BEAT_DUR = [1.8, 2.6, 2.2];
const FIX_DUR = 2.4;

// Deterministic microbe positions inside bucket cutaway
const rng = mulberry32(41);
const GOOD_RODS = Array.from({ length: 6 }, () => ({
  u: 0.16 + rng() * 0.68,
  v: 0.22 + rng() * 0.64,
  ang: (rng() - 0.5) * 1.4,
}));
const STRAY_DOTS = Array.from({ length: 12 }, (_, idx) => ({
  u: 0.14 + rng() * 0.72,
  v: 0.14 + rng() * 0.72,
  r: 4.5 + rng() * 4.5,
  delay: idx * 0.055,
}));

export class BucketVsFermenterScene extends SimScene {
  static WIDTH = W;
  static HEIGHT = H;
  static VISUAL_PROFILE = 'rich';
  static SETTING = 'lab';
  static CONTINUOUS = false;
  static CONTROLS_IN_SIGHT = true;
  static NOTE_STAGE = -1;
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL = 'Side-by-side open plastic bucket and sealed steel fermenter. Both start at 37 degrees Celsius, 80 percent oxygen, and zero stray microbes. Bucket readings drift out of range while fermenter readings hold steady.';
  static CONTROLS = [
    { type: 'button', id: 'stir', label: 'Stir by hand' },
    { type: 'button', id: 'air', label: 'Air tube' },
    { type: 'button', id: 'cool', label: 'Cool tray' },
    { type: 'button', id: 'replay', label: 'Replay' },
  ];

  constructor(container, config) {
    super(container, config);
    this._animT = 0;
    this._animDur = BEAT_DUR[0];
    this._fixKind = null;
    this._fixT = 0;
  }

  noteRows() { return []; }

  narrParts() {
    return {
      'bucket': [86, 8, 184, 286],
      'tank': [402, 8, 200, 286],
      'bucket-bars': [8, 294, 332, 180],
      'tank-bars': [340, 294, 332, 180],
      'temp-bar': [12, 310, 324, 50],
      'o2-bar': [12, 360, 324, 50],
      'stray-bar': [12, 410, 324, 50],
    };
  }

  enter(stage) {
    this._animT = 0;
    this._animDur = BEAT_DUR[stage] ?? 2.0;
    this._fixKind = null;
    this._fixT = 0;
    this.animateFor(this._animDur * 1000 + 350);
  }

  update(d) {
    if (this._animT < this._animDur) {
      this._animT = Math.min(this._animDur, this._animT + d);
    }
    if (this._fixKind) {
      this._fixT += d;
      if (this._fixT >= FIX_DUR) {
        this._fixKind = null;
        this._fixT = 0;
      }
    }
  }

  busy() {
    return this._animT < this._animDur || this._fixKind !== null;
  }

  _bucketMetrics() {
    const u = clamp01(this._animT / Math.max(0.01, this._animDur));
    let drift = 0;
    if (this.stage === 1) drift = inOutSine(u);
    else if (this.stage >= 2) drift = 1;

    let tempC = lerp(37, 44, drift);
    let o2 = lerp(80, 22, drift);
    let stray = drift;

    if (this._fixKind) {
      const fu = clamp01(this._fixT / FIX_DUR);
      const env = Math.sin(Math.PI * fu); // brief partial dip, then drifts back
      if (this._fixKind === 'stir') {
        o2 = Math.min(82, o2 + 18 * env);
      } else if (this._fixKind === 'air') {
        o2 = Math.min(84, o2 + 26 * env);
      } else if (this._fixKind === 'cool') {
        tempC = Math.max(36.8, tempC - 3.0 * env);
      }
    }
    return { tempC, o2, stray, drift, u };
  }

  testState() {
    const m = this._bucketMetrics();
    return {
      stage: this.stage,
      bucketTempC: Math.round(m.tempC * 10) / 10,
      bucketO2: Math.round(m.o2),
      bucketStray: Math.round(m.stray * 100) / 100,
      tankTempC: 37,
      tankO2: 80,
      tankStray: 0,
      activeFix: this._fixKind,
    };
  }

  draw(ctx, c) {
    const pal = bioPalette(c);
    const m = this._bucketMetrics();
    const u = m.u;

    drawBackdrop(ctx, c, 'lab', { t: 0 });
    drawFloor(ctx, c, FLOOR_Y);

    // Vessel titles (>= 26 design px for crisp 390px readability)
    ctx.font = font(c, 700, 26, true);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Open bucket', BUCKET.x, 28);
    ctx.fillText('Sealed fermenter', TANK.x, 28);

    // Cast steel fermenter on the right: impeller turns & bubbles rise smoothly
    const spinCycles = this.stage === 0 ? 1.5 : (this.stage === 1 ? 3.0 : 2.0);
    const spinAngle = inOutSine(u) * TAU * spinCycles;
    const bubbleT = u * (this.stage === 1 ? 2.6 : 1.5);
    const coolantT = u * (this.stage === 1 ? 2.4 : 1.2);
    const fillLevel = this.stage === 0 ? lerp(0.56, 0.74, inOutSine(clamp01((u - 0.25) / 0.65))) : 0.74;

    drawFermenterTank(ctx, TANK.x, TANK.y, TANK.size, {
      spinAngle,
      bubbleT,
      coolantT,
      level: fillLevel,
      turbidity: 0.42,
      bubbles: true,
      tempHot: false,
    }, c);

    // Open plastic bucket on the left
    this._drawBucket(ctx, c, pal, m, fillLevel);

    // Stage 0: inoculum drops splashing into both vessels
    if (this.stage === 0 && u < 0.78) {
      this._drawInoculumDrops(ctx, c, pal, u);
    }

    // Gauge cards below vessels (smooth sequential pulse on beat 2, zero step cliffs)
    this._drawGaugeCard(ctx, c, pal, LEFT_CARD, true, m, u);
    this._drawGaugeCard(ctx, c, pal, RIGHT_CARD, false, { tempC: 37, o2: 80, stray: 0 }, 0);
  }

  _drawInoculumDrops(ctx, c, pal, u) {
    const dropU = clamp01(u / 0.45);
    const splashU = clamp01((u - 0.42) / 0.34);
    const targets = [
      { x: BUCKET.x, y0: 54, y1: FLOOR_Y - BUCKET.h + 44 },
      { x: TANK.x - 32, y0: 54, y1: 86 },
    ];
    for (const tg of targets) {
      if (dropU < 1) {
        const dy = lerp(tg.y0, tg.y1, dropU * dropU);
        cushionDisc(ctx, tg.x, dy, 9, pal.bacterium, { lw: 2 });
        cushionDisc(ctx, tg.x, dy - 16, 5.5, pal.bacterium, { lw: 1.5 });
      }
      if (splashU > 0 && splashU < 1) {
        const r = 8 + splashU * 26;
        ctx.save();
        ctx.strokeStyle = alpha(pal.bacterium, 1 - splashU);
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(tg.x, tg.y1, r, r * 0.34, 0, 0, TAU);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  _drawBucket(ctx, c, pal, m, fillLevel) {
    const { x, w, h } = BUCKET;
    const topY = FLOOR_Y - h;
    const plastic = mix(c.s1, c.bgSurface, pal.day ? 0.32 : 0.46);
    const rimCol = darken(plastic, 0.36);

    // Cool tray slides underneath when active
    if (this._fixKind === 'cool') {
      const fu = clamp01(this._fixT / FIX_DUR);
      const slide = outBack(clamp01(fu / 0.2)) * (1 - clamp01((fu - 0.82) / 0.18));
      const tw = (w + 48) * slide;
      if (tw > 12) {
        cushionBody(ctx, x - tw / 2, FLOOR_Y - 18, tw, 24, 8, pal.coolant, { lw: 2.2 });
      }
    }

    drawShadow(ctx, c, x, FLOOR_Y + 7, w * 0.56);

    // Tapered open plastic pail body
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x - w / 2, topY + 12);
    ctx.lineTo(x + w / 2, topY + 12);
    ctx.lineTo(x + w / 2 - 14, FLOOR_Y);
    ctx.lineTo(x - w / 2 + 14, FLOOR_Y);
    ctx.closePath();
    ctx.fillStyle = plastic;
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = darken(plastic, 0.16);
    ctx.fillRect(x + w * 0.14, topY, w, h + 10);
    ctx.fillStyle = alpha(lighten(plastic, 0.42), 0.6);
    ctx.fillRect(x - w / 2 + 10, topY + 18, 12, h - 24);
    ctx.restore();
    ctx.strokeStyle = rimCol;
    ctx.lineWidth = 3;
    ctx.stroke();

    // Open rim ellipse (no sealed lid -> stray microbes enter!)
    ctx.beginPath();
    ctx.ellipse(x, topY + 12, w / 2, 12, 0, 0, TAU);
    ctx.fillStyle = darken(plastic, 0.22);
    ctx.fill();
    ctx.strokeStyle = rimCol;
    ctx.lineWidth = 2.6;
    ctx.stroke();

    // Cutaway window inside bucket showing broth, microbes, and stray contaminants
    const winW = w - 34;
    const winH = h - 42;
    const winX = x - winW / 2;
    const winY = topY + 30;
    rr(ctx, winX, winY, winW, winH, 12);
    ctx.fillStyle = pal.day ? mix(c.bgSurface, plastic, 0.28) : darken(c.bgSurface, 0.18);
    ctx.fill();

    ctx.save();
    rr(ctx, winX, winY, winW, winH, 12);
    ctx.clip();
    const liqH = winH * fillLevel;
    const liqY = winY + winH - liqH;
    const warmShift = clamp01((m.tempC - 37) / 7);
    const brothCol = mix(pal.broth, pal.warm, warmShift * 0.45);
    ctx.fillStyle = brothCol;
    ctx.fillRect(winX, liqY, winW, liqH);
    ctx.fillStyle = darken(brothCol, 0.18);
    ctx.fillRect(winX, liqY + liqH * 0.65, winW, liqH * 0.35);
    ctx.fillStyle = alpha(lighten(brothCol, 0.42), 0.72);
    ctx.fillRect(winX, liqY, winW, 4);

    // Good starter bacteria
    const swirlDx = this._fixKind === 'stir' ? Math.sin(this._fixT * 10) * 8 : 0;
    for (const rod of GOOD_RODS) {
      const rx = winX + rod.u * winW + swirlDx;
      const ry = liqY + rod.v * liqH;
      drawBacterium(ctx, rx, ry, 24, { angle: rod.ang, flagellum: false, plasmids: 0 }, c);
    }

    // Spreading orange stray contaminants in bucket
    if (m.stray > 0.03) {
      const strayCol = mix(pal.warm, c.bad, 0.35);
      for (const dot of STRAY_DOTS) {
        const local = clamp01((m.stray - dot.delay) / 0.38);
        if (local <= 0) continue;
        const sx = winX + dot.u * winW;
        const sy = liqY + dot.v * liqH;
        cushionDisc(ctx, sx, sy, dot.r * outBack(local), strayCol, { lw: 1.6 });
      }
    }

    // Air tube bubbles when Air tube fix active
    if (this._fixKind === 'air') {
      drawBubbles(ctx, { x: winX + 8, y: liqY + 4, w: winW - 16, h: liqH - 8 }, this._fixT * 1.4, {
        count: 10, seed: 23, minR: 3, maxR: 6,
      }, c);
    }
    ctx.restore();

    // Cutaway border
    rr(ctx, winX, winY, winW, winH, 12);
    ctx.strokeStyle = rimCol;
    ctx.lineWidth = 2.4;
    ctx.stroke();

    // Stray microbes floating into open top during B1
    if (this.stage === 1 && m.u > 0.05 && m.u < 0.96) {
      const strayCol = mix(pal.warm, c.bad, 0.35);
      for (let k = 0; k < 3; k++) {
        const fall = clamp01((m.u * 1.5 - k * 0.22) % 1);
        const fx = x - 26 + k * 26 + Math.sin(fall * 6 + k) * 6;
        const fy = topY - 46 + fall * 58;
        cushionDisc(ctx, fx, fy, 5.2, strayCol, { lw: 1.5 });
      }
    }

    // Active stir rod visual
    if (this._fixKind === 'stir') {
      const sway = Math.sin(this._fixT * 11) * 14;
      ctx.strokeStyle = c.label;
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x + 14 + sway * 0.4, topY - 38);
      ctx.lineTo(x + sway, topY + 76);
      ctx.stroke();
    }

    // Active air tube visual
    if (this._fixKind === 'air') {
      ctx.strokeStyle = pal.water;
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(x - w / 2 - 28, topY - 8);
      ctx.lineTo(x - 16, topY - 8);
      ctx.lineTo(x - 8, topY + 96);
      ctx.stroke();
    }

    // Subtle heat waves above hot bucket
    if (m.tempC > 39.5) {
      const heatA = clamp01((m.tempC - 39.5) / 4.5) * 0.85;
      ctx.strokeStyle = alpha(pal.warm, heatA);
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      for (let k = -1; k <= 1; k++) {
        const hx = x + k * 24;
        const phase = m.u * 4 + k;
        ctx.beginPath();
        ctx.moveTo(hx, topY - 4);
        ctx.quadraticCurveTo(hx + Math.sin(phase) * 7, topY - 18, hx, topY - 30);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  _drawGaugeCard(ctx, c, pal, box, isBucket, m, beatU) {
    const accent = isBucket && m.stray > 0.4 ? c.bad : c.good;
    drawCard(ctx, c, box.x, box.y, box.w, box.h, 1, { accent });

    const tempRatio = clamp01((m.tempC - 30) / 18);
    const o2Ratio = clamp01(m.o2 / 100);
    const strayRatio = clamp01(m.stray);

    const rows = [
      {
        label: 'Temp',
        val: `${Math.round(m.tempC)} \u00b0C`,
        ratio: tempRatio,
        col: m.tempC > 39 ? c.bad : c.good,
      },
      {
        label: 'O\u2082',
        val: `${Math.round(m.o2)}%`,
        ratio: o2Ratio,
        col: m.o2 < 50 ? c.warning : c.good,
      },
      {
        label: 'Stray',
        val: m.stray < 0.1 ? '0' : (m.stray < 0.55 ? 'Rising' : 'High'),
        ratio: Math.max(0.05, strayRatio),
        col: m.stray > 0.25 ? c.bad : c.good,
      },
    ];

    rows.forEach((row, idx) => {
      const ry = box.y + 30 + idx * 51;
      const localU = clamp01(beatU * 3 - idx);
      const pulseStrength = (isBucket && this.stage === 2) ? Math.sin(Math.PI * localU) : 0;
      if (pulseStrength > 0.005) {
        ctx.save();
        rr(ctx, box.x + 6, ry - 20, box.w - 12, 40, 10);
        ctx.fillStyle = alpha(row.col, 0.16 * pulseStrength);
        ctx.fill();
        ctx.strokeStyle = alpha(row.col, 0.85 * pulseStrength);
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.restore();
      }

      ctx.font = font(c, 700, 24);
      ctx.fillStyle = c.label;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(row.label, box.x + 14, ry);

      drawMeter(ctx, c, box.x + 92, ry - 9, 120, 18, row.ratio, { col: row.col });

      ctx.font = font(c, 700, 24, true);
      ctx.fillStyle = row.col;
      ctx.textAlign = 'right';
      ctx.fillText(row.val, box.x + box.w - 14, ry);
    });

    if (isBucket && this._fixKind) {
      const tag = this._fixKind === 'stir' ? 'Brief O\u2082 lift'
        : this._fixKind === 'air' ? 'Air helps briefly'
          : 'Brief dip';
      pill(ctx, c, tag, BUCKET.x, 76, {
        align: 'center',
        bg: c.accent,
        ink: inkOn(c, c.accent),
        size: 24,
      });
    }
  }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'replay') {
      this._animT = 0;
      this._fixKind = null;
      this._fixT = 0;
      this.animateFor(this._animDur * 1000 + 350);
      this.requestUiUpdate?.();
      return;
    }
    if (id === 'stir' || id === 'air' || id === 'cool') {
      this._fixKind = id;
      this._fixT = 0;
      this.animateFor(FIX_DUR * 1000 + 350);
      this.requestUiUpdate?.();
    }
  }
}
