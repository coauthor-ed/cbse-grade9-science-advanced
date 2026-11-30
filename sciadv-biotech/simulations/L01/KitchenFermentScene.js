// KitchenFermentScene.js - L01 s01 (blk-l01-s01, 3 beats) & detour d01 (blk-l01-d01, 1 beat)
// Three Quill kitchen vessels (curd bowl, covered dough bowl, sunlit kanji jar) + zoomed-in
// microbe lens showing living bacteria & budding yeast vs boiled starter (0 live cells).
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  W, rr, font, mix, alpha, lighten, darken, inkOn, clamp, clamp01, lerp, inOutSine,
  drawBackdrop, drawBench, drawShadow, drawSunbeam,
} from 'simulations/base/kit/SimLook.js';
import {
  TAU, isDay, bioPalette, cushionBody, cushionDisc, focusGlow,
  drawBacterium, drawMicrobeDivision, drawYeast, drawBubbles, drawScaleBadge,
} from '../shared/index.js';

const H = 340;
const BENCH_Y = 262;
const ANIM_DUR = 2.4;
const SWEEP_DUR = 2.0;

const MAP_3 = [
  [{ idx: 0, dwellMs: null }], // B0: 0 h Evening setup at rest (sparse microbes)
  [{ idx: 1, dwellMs: null }], // B1: animates 0 -> 48 h (curd sets, dough doubles, kanji bubbles)
  [{ idx: 2, dwellMs: null }], // B2: contrasts live-starter vs boiled-starter (0 live cells, liquid milk)
];

const MAP_1 = [
  [{ idx: 0, dwellMs: null }], // d01 detour: single beat mounted in boiled-starter world
];

function fmtIndian(n) {
  const s = String(Math.max(0, Math.round(n)));
  if (s.length <= 3) return s;
  const last3 = s.slice(-3);
  const rest = s.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',');
  return `${rest},${last3}`;
}

function microbeCountAt(hours, starter) {
  if (starter === 'boiled') return 0;
  const u = clamp01(hours / 48);
  return Math.round(Math.pow(10, 3 + 4.5 * u));
}

function phaseLabel(hours) {
  if (hours < 4) return 'Evening';
  if (hours < 22) return 'Morning';
  return 'Day 2';
}

export class KitchenFermentScene extends SimScene {
  static WIDTH = W;
  static HEIGHT = H;
  static CONTINUOUS = false;
  static CONTROLS_IN_SIGHT = true;
  static VISUAL_PROFILE = 'rich';
  static SETTING = 'parchment';
  static IRIS = false;
  static NOTE_STAGE = -1;
  static BEAT_MAPS = {
    1: MAP_1,
    3: MAP_3,
    [Number.MAX_SAFE_INTEGER]: MAP_1,
  };
  static BEAT_STEP_MAP = MAP_3;
  static CONTROLS = [
    { type: 'slider', id: 'hours', label: 'Time (hours)', min: 0, max: 48, step: 2, value: 0 },
    { type: 'button', id: 'replay', label: 'Replay' },
  ];
  static WORLDS = {
    'live-starter': { label: { en: 'Live starter' }, params: { starter: 'live' } },
    'boiled-starter': { label: { en: 'Boiled starter' }, params: { starter: 'boiled' } },
  };
  static ARIA_LABEL = 'Three kitchen vessels on a counter: a warm milk bowl with curd starter, a dough bowl, and a glass kanji jar, plus a zoomed-in microbe lens. Sliding time from 0 to 48 hours shows live bacteria thickening curd, yeast rising dough, and kanji bubbling by day two, while boiled starter leaves zero living cells and runny milk.';

  async setup() {
    this._starter = 'live';
    this._worldPinned = null;
    this._hours = 0;
    this._fromHours = 0;
    this._toHours = 0;
    this._animElapsed = 0;
    this._animDur = 0;
    this._motionPhase = 0;
    await super.setup();
  }

  _isReducedMotion() {
    return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  _stageClamped() {
    if (this.stage === Number.MAX_SAFE_INTEGER) return 0;
    return Math.max(0, Math.min(2, this.stage | 0));
  }

  _syncHostWorld(worldId) {
    if (this.currentWorld?.() !== worldId) {
      this.worldChanged?.(worldId, { starter: worldId === 'boiled-starter' ? 'boiled' : 'live' });
    }
  }

  _startSweep(fromH, toH, durSec) {
    this._fromHours = clamp(fromH, 0, 48);
    this._toHours = clamp(toH, 0, 48);
    this._animDur = Math.max(0.01, durSec);
    this._animElapsed = 0;
    this._hours = this._fromHours;
    if (this._isReducedMotion()) {
      this._animElapsed = this._animDur;
      this._hours = this._toHours;
      this._motionPhase = 1;
    } else {
      this._motionPhase = 0;
      this.animateFor(this._animDur * 1000 + 350);
    }
    this.requestUiUpdate?.();
  }

  enter() {
    const st = this._stageClamped();
    const singleBeat = this.beatCount <= 1 || this.beatCount === Number.MAX_SAFE_INTEGER;
    // Detour blk-l01-d01 mounts with 1 beat and world: "boiled-starter"
    if (singleBeat && this._worldPinned === 'boiled-starter') {
      this._starter = 'boiled';
      this._syncHostWorld('boiled-starter');
      this._startSweep(0, 16, SWEEP_DUR);
      return;
    }
    this._worldPinned = null;
    if (st === 0) {
      this._starter = 'live';
      this._syncHostWorld('live-starter');
      this._fromHours = 0;
      this._toHours = 0;
      this._hours = 0;
      this._animDur = 0;
      this._animElapsed = 0;
      this._motionPhase = 0;
      this.requestUiUpdate?.();
    } else if (st === 1) {
      this._starter = 'live';
      this._syncHostWorld('live-starter');
      this._startSweep(0, 40, ANIM_DUR);
    } else {
      this._starter = 'boiled';
      this._syncHostWorld('boiled-starter');
      this._startSweep(0, 18, SWEEP_DUR);
    }
  }

  getControlValue(id) {
    if (id === 'hours') return Math.round(this._toHours);
    return super.getControlValue(id);
  }

  onControlChange(id, value) {
    if (!this._guard(id)) return;
    if (id === 'hours') {
      const target = clamp(Number(value) || 0, 0, 48);
      this._startSweep(this._hours, target, 0.55);
    } else if (id === 'replay') {
      const dest = this._starter === 'boiled' ? 18 : 48;
      this._startSweep(0, dest, ANIM_DUR);
    }
  }

  applyWorldParams(params, worldId) {
    const nextStarter = params?.starter === 'boiled' ? 'boiled' : 'live';
    this._starter = nextStarter;
    this._worldPinned = worldId || (nextStarter === 'boiled' ? 'boiled-starter' : 'live-starter');
    const targetH = nextStarter === 'boiled' ? 18 : 48;
    this._startSweep(0, targetH, SWEEP_DUR);
  }

  worldValues() {
    const live = this._starter === 'live';
    const curdProgress = live ? clamp01(this._hours / 14) : 0;
    const doughScale = live ? Number((1 + clamp01(this._hours / 14)).toFixed(2)) : 1;
    const kanjiBubbles = live ? Number(clamp01((this._hours - 18) / 24).toFixed(2)) : 0;
    return {
      ...super.worldValues(),
      starter: this._starter,
      hours: Math.round(this._hours),
      microbes: microbeCountAt(this._hours, this._starter),
      curdState: curdProgress >= 0.8 ? 'thick-curd' : 'runny-milk',
      doughScale,
      kanjiBubbles,
    };
  }

  update(dt) {
    if (this._animDur > 0 && this._animElapsed < this._animDur) {
      this._animElapsed = Math.min(this._animDur, this._animElapsed + dt);
      const u = clamp01(this._animElapsed / this._animDur);
      const eased = inOutSine(u);
      this._hours = lerp(this._fromHours, this._toHours, eased);
      this._motionPhase = u;
    }
  }

  busy() {
    return this._animDur > 0 && this._animElapsed < this._animDur;
  }

  narrParts() {
    return {
      'curd-bowl': [20, 140, 188, 190],
      'dough-bowl': [224, 120, 206, 210],
      'kanji-jar': [456, 142, 196, 188],
      'microbe-lens': [434, 6, 234, 134],
    };
  }

  testState() {
    const wv = this.worldValues();
    return {
      stage: this._stageClamped(),
      starter: this._starter,
      hours: wv.hours,
      microbes: wv.microbes,
      curdState: wv.curdState,
      doughScale: wv.doughScale,
      kanjiBubbles: wv.kanjiBubbles,
      appliances: 0,
    };
  }

  _solidStyle(c, col) {
    const day = isDay(c);
    const bg = day ? darken(col, col === c.accent ? 0.1 : 0.34) : col;
    const fg = day ? c.bgSurface : inkOn(c, bg);
    return { bg, fg };
  }

  _drawPill(ctx, c, text, cx, cy, bg, fg, px = 26, padX = 14, h = 38) {
    ctx.save();
    ctx.font = font(c, 700, px, true);
    const tw = ctx.measureText(text).width;
    const pw = tw + padX * 2;
    const x = cx - pw / 2;
    const y = cy - h / 2;
    rr(ctx, x, y, pw, h, h / 2);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.strokeStyle = darken(bg, 0.34);
    ctx.lineWidth = 2.2;
    ctx.stroke();
    ctx.fillStyle = fg;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, cx, cy + 1);
    ctx.restore();
    return { x, y, w: pw, h };
  }

  _drawLabEchoShelf(ctx, c, day) {
    // Subtle background shelf showing kitchen & lab share the same biology (no clutter/text)
    const tint = day ? mix(c.bgSurface, c.stroke, 0.24) : mix(c.bgSurface, c.labelMuted, 0.22);
    const rim = alpha(tint, 0.55);
    ctx.save();
    ctx.globalAlpha = 0.45;
    // Shelf bar
    rr(ctx, 26, 114, 368, 8, 4);
    ctx.fillStyle = tint;
    ctx.fill();
    // Three quiet glass vessel silhouettes
    const xs = [88, 196, 304];
    for (let i = 0; i < xs.length; i++) {
      const fx = xs[i];
      ctx.beginPath();
      ctx.moveTo(fx - 9, 72);
      ctx.lineTo(fx - 9, 88);
      ctx.lineTo(fx - 22, 111);
      ctx.lineTo(fx + 22, 111);
      ctx.lineTo(fx + 9, 88);
      ctx.lineTo(fx + 9, 72);
      ctx.closePath();
      ctx.fillStyle = alpha(c.glass, 0.26);
      ctx.fill();
      ctx.strokeStyle = rim;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawCurdBowl(ctx, c, pal, curdT, boiled, activeFocus) {
    const cx = 114;
    const baseY = BENCH_Y;
    ctx.save();
    if (activeFocus) {
      focusGlow(ctx, () => {
        ctx.beginPath();
        ctx.ellipse(cx, baseY - 30, 70, 38, 0, 0, TAU);
      }, c.accent, 8);
    }
    drawShadow(ctx, c, cx, baseY + 4, 72, 12, 0.72);

    // Liquid milk vs set creamy curd top surface
    const bowlTopY = baseY - 56;
    const milkCol = pal.riceWhite;
    const curdCol = mix(pal.riceWhite, c.gold, 0.32);
    const fillCol = boiled ? milkCol : mix(milkCol, curdCol, curdT);

    // Spoon resting inside milk (lies flat when runny, stands upright in thick set curd)
    const spoonTilt = boiled ? 0.56 : lerp(0.56, 0.14, curdT);
    ctx.save();
    ctx.translate(cx + 22, bowlTopY + 4);
    ctx.rotate(spoonTilt);
    cushionBody(ctx, -6, -54, 12, 64, 5, pal.steel, { side: true, lw: 2 });
    ctx.restore();

    // Bowl contents dome
    ctx.beginPath();
    ctx.ellipse(cx, bowlTopY + 4, 62, 16 + curdT * 6, 0, Math.PI, TAU);
    ctx.fillStyle = fillCol;
    ctx.fill();
    ctx.strokeStyle = darken(fillCol, 0.28);
    ctx.lineWidth = 2;
    ctx.stroke();

    // Creamy set-curd scoops when thick, or liquid ripple lines when runny
    if (!boiled && curdT > 0.35) {
      const moundA = clamp01((curdT - 0.35) / 0.55);
      ctx.save();
      ctx.globalAlpha = moundA;
      cushionDisc(ctx, cx - 22, bowlTopY + 2, 16, curdCol, { lw: 1.8, shade: 0.12 });
      cushionDisc(ctx, cx + 8, bowlTopY - 2, 20, curdCol, { lw: 1.8, shade: 0.12 });
      cushionDisc(ctx, cx + 32, bowlTopY + 3, 14, curdCol, { lw: 1.8, shade: 0.12 });
      ctx.restore();
    } else {
      ctx.strokeStyle = alpha(c.water, 0.45);
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(cx - 4, bowlTopY + 3, 34, 6, 0, 0, TAU);
      ctx.stroke();
    }

    // Ceramic Quill bowl body (clipped cushion hemisphere)
    ctx.beginPath();
    ctx.moveTo(cx - 68, bowlTopY + 2);
    ctx.bezierCurveTo(cx - 68, baseY + 6, cx + 68, baseY + 6, cx + 68, bowlTopY + 2);
    ctx.closePath();
    ctx.fillStyle = pal.ceramic;
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = darken(pal.ceramic, 0.18);
    ctx.fillRect(cx + 12, bowlTopY, 64, 82);
    ctx.fillStyle = alpha(lighten(pal.ceramic, 0.46), 0.7);
    rr(ctx, cx - 54, bowlTopY + 12, 14, 34, 6);
    ctx.fill();
    ctx.restore();
    ctx.beginPath();
    ctx.moveTo(cx - 68, bowlTopY + 2);
    ctx.bezierCurveTo(cx - 68, baseY + 6, cx + 68, baseY + 6, cx + 68, bowlTopY + 2);
    ctx.closePath();
    ctx.strokeStyle = darken(pal.ceramic, 0.42);
    ctx.lineWidth = 2.6;
    ctx.stroke();

    // Bowl rim
    cushionBody(ctx, cx - 72, bowlTopY - 6, 144, 14, 7, lighten(pal.ceramic, 0.18), { lw: 2.2 });

    // Status tag above bowl (26 px bold, crisp contrast in both light & dark)
    const stateTxt = boiled ? 'Runny' : (curdT >= 0.72 ? 'Thick curd' : 'Warm milk');
    const tagSt = boiled
      ? this._solidStyle(c, c.bad)
      : (curdT >= 0.72 ? this._solidStyle(c, c.good) : { bg: c.bgSurface, fg: c.label });
    this._drawPill(ctx, c, stateTxt, cx, bowlTopY - 46, tagSt.bg, tagSt.fg, 26, 13, 36);

    // Vessel name on counter front
    this._drawPill(ctx, c, 'Curd bowl', cx, BENCH_Y + 40, c.bgSurface, c.label, 26, 14, 38);
    ctx.restore();
  }

  _drawDoughBowl(ctx, c, pal, doughT, boiled, activeFocus) {
    const cx = 330;
    const baseY = BENCH_Y;
    const rise = boiled ? 0 : doughT;
    const bowlTopY = baseY - 54;
    const domeH = lerp(20, 56, rise);
    const domeRx = lerp(52, 72, rise);
    const doughCol = mix(pal.riceWhite, c.s2, 0.24);
    const bowlCol = mix(c.s5, c.s7, 0.35);

    ctx.save();
    if (activeFocus) {
      focusGlow(ctx, () => {
        ctx.beginPath();
        ctx.ellipse(cx, baseY - 46, 74, 52, 0, 0, TAU);
      }, c.s2, 8);
    }
    drawShadow(ctx, c, cx, baseY + 4, 74, 13, 0.72);

    // Rising dough dome
    ctx.beginPath();
    ctx.ellipse(cx, bowlTopY + 4, domeRx, domeH, 0, Math.PI, TAU);
    ctx.closePath();
    ctx.fillStyle = doughCol;
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = darken(doughCol, 0.14);
    ctx.fillRect(cx + 12, bowlTopY - domeH - 4, domeRx, domeH + 14);
    // Airy gas pits appear as dough rises
    if (rise > 0.25) {
      const pitA = clamp01((rise - 0.25) / 0.65);
      const pits = [
        [-32, -16, 6], [-8, -32, 7.5], [18, -22, 6.5],
        [-22, -42, 5.5], [6, -50, 6], [34, -12, 5],
      ];
      ctx.fillStyle = alpha(darken(doughCol, 0.34), pitA * 0.72);
      for (const [dx, dy, r] of pits) {
        ctx.beginPath();
        ctx.ellipse(cx + dx, bowlTopY + dy * rise, r * (0.7 + 0.3 * rise), r * 0.75, 0, 0, TAU);
        ctx.fill();
      }
    }
    // Highlight arc
    ctx.fillStyle = alpha(lighten(doughCol, 0.5), 0.72);
    ctx.beginPath();
    ctx.ellipse(cx - domeRx * 0.32, bowlTopY - domeH * 0.58, domeRx * 0.26, domeH * 0.16, -0.3, 0, TAU);
    ctx.fill();
    ctx.restore();
    ctx.beginPath();
    ctx.ellipse(cx, bowlTopY + 4, domeRx, domeH, 0, Math.PI, TAU);
    ctx.closePath();
    ctx.strokeStyle = darken(doughCol, 0.38);
    ctx.lineWidth = 2.4;
    ctx.stroke();

    // Soft rising CO2 bubbles from yeast as dough rises
    if (rise > 0.15) {
      const bubbleRect = { x: cx - 50, y: bowlTopY - domeH - 48, w: 100, h: 46 };
      drawBubbles(ctx, bubbleRect, this._hours * 0.08 + this._motionPhase * 1.4, {
        count: 6,
        seed: 41,
        minR: 4,
        maxR: 8,
        alpha: clamp01(rise * 0.9),
      }, c);
    }

    // Bowl body
    ctx.beginPath();
    ctx.moveTo(cx - 68, bowlTopY + 2);
    ctx.bezierCurveTo(cx - 68, baseY + 6, cx + 68, baseY + 6, cx + 68, bowlTopY + 2);
    ctx.closePath();
    ctx.fillStyle = bowlCol;
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = darken(bowlCol, 0.18);
    ctx.fillRect(cx + 12, bowlTopY, 64, 82);
    ctx.fillStyle = alpha(lighten(bowlCol, 0.44), 0.65);
    rr(ctx, cx - 54, bowlTopY + 12, 14, 32, 6);
    ctx.fill();
    ctx.restore();
    ctx.beginPath();
    ctx.moveTo(cx - 68, bowlTopY + 2);
    ctx.bezierCurveTo(cx - 68, baseY + 6, cx + 68, baseY + 6, cx + 68, bowlTopY + 2);
    ctx.closePath();
    ctx.strokeStyle = darken(bowlCol, 0.42);
    ctx.lineWidth = 2.6;
    ctx.stroke();
    cushionBody(ctx, cx - 72, bowlTopY - 5, 144, 13, 6, lighten(bowlCol, 0.16), { lw: 2.2 });

    // Status pill
    const stateTxt = rise >= 0.72 ? '2x risen' : 'Flat';
    const tagSt = rise >= 0.72 ? this._solidStyle(c, c.good) : { bg: c.bgSurface, fg: c.label };
    this._drawPill(ctx, c, stateTxt, cx, bowlTopY - domeH - 26, tagSt.bg, tagSt.fg, 26, 13, 36);

    // Vessel name on counter front
    this._drawPill(ctx, c, 'Dough', cx, BENCH_Y + 40, c.bgSurface, c.label, 26, 14, 38);
    ctx.restore();
  }

  _drawKanjiJar(ctx, c, pal, kanjiT, boiled, activeFocus) {
    const cx = 552;
    const baseY = BENCH_Y;
    const jarW = 100;
    const jarH = 74;
    const jarX = cx - jarW / 2;
    const jarY = baseY - jarH;
    const activeBub = boiled ? 0 : kanjiT;
    const brineCol = mix(c.s4, c.s6, 0.45);
    const carrotCol = c.s1;

    ctx.save();
    if (activeFocus) {
      focusGlow(ctx, () => rr(ctx, jarX - 2, jarY - 2, jarW + 4, jarH + 4, 22), c.s4, 8);
    }
    drawShadow(ctx, c, cx, baseY + 4, 58, 12, 0.72);

    // Glass jar body
    rr(ctx, jarX, jarY, jarW, jarH, 20);
    ctx.fillStyle = alpha(c.glass, 0.34);
    ctx.fill();

    // Brine + carrot/beetroot sticks clipped inside jar
    ctx.save();
    rr(ctx, jarX + 4, jarY + 18, jarW - 8, jarH - 22, 16);
    ctx.clip();
    ctx.fillStyle = alpha(brineCol, 0.78);
    ctx.fillRect(jarX + 4, jarY + 24, jarW - 8, jarH - 24);

    // Carrot & beetroot pieces
    const pieces = [
      { x: cx - 28, y: baseY - 48, w: 14, h: 36, a: -0.24, col: carrotCol },
      { x: cx - 4, y: baseY - 56, w: 15, h: 42, a: 0.16, col: darken(brineCol, 0.25) },
      { x: cx + 22, y: baseY - 46, w: 14, h: 34, a: 0.28, col: carrotCol },
      { x: cx - 16, y: baseY - 26, w: 28, h: 12, a: 0.08, col: lighten(carrotCol, 0.12) },
    ];
    for (const p of pieces) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.a);
      cushionBody(ctx, -p.w / 2, -p.h / 2, p.w, p.h, 5, p.col, { lw: 1.8 });
      ctx.restore();
    }

    // Rising bubbles ONLY after Morning (Day 2: hours > 18) in live-starter!
    if (activeBub > 0.04) {
      drawBubbles(ctx, { x: jarX + 10, y: jarY + 24, w: jarW - 20, h: jarH - 30 }, this._hours * 0.07 + this._motionPhase * 1.6, {
        count: Math.max(4, Math.round(14 * activeBub)),
        seed: 73,
        minR: 3.5,
        maxR: 7.5,
        foam: activeBub > 0.45,
        alpha: clamp01(0.45 + activeBub * 0.55),
      }, c);
    }
    ctx.restore();

    // Glass rim + specular highlight
    rr(ctx, jarX, jarY, jarW, jarH, 20);
    ctx.strokeStyle = darken(c.glass, 0.45);
    ctx.lineWidth = 2.6;
    ctx.stroke();
    ctx.fillStyle = alpha(lighten(c.glass, 0.65), 0.72);
    rr(ctx, jarX + 10, jarY + 14, 9, jarH - 32, 4);
    ctx.fill();

    // Cloth/lid cap on jar mouth
    cushionBody(ctx, cx - 40, jarY - 12, 80, 16, 7, pal.steel, { lw: 2.2 });

    // Status pill (still at Morning, bubbling by Day 2 — clear of microbe lens card above)
    const stateTxt = activeBub >= 0.4 ? 'Bubbling' : 'Still';
    const tagSt = activeBub >= 0.4 ? this._solidStyle(c, c.good) : { bg: c.bgSurface, fg: c.label };
    this._drawPill(ctx, c, stateTxt, cx, jarY - 29, tagSt.bg, tagSt.fg, 26, 13, 34);

    // Vessel name on counter front
    this._drawPill(ctx, c, 'Kanji jar', cx, BENCH_Y + 40, c.bgSurface, c.label, 26, 14, 38);
    ctx.restore();
  }

  _drawMicrobeLens(ctx, c, pal, live, hours, activeFocus) {
    const x = 434;
    const y = 6;
    const w = 234;
    const h = 132;
    const cx = x + w / 2;
    const lensCy = y + 73;
    const lensRx = 94;
    const lensRy = 30;

    ctx.save();
    if (activeFocus) {
      focusGlow(ctx, () => rr(ctx, x, y, w, h, 18), c.accent, 6);
    }

    // Outer card shell
    rr(ctx, x, y, w, h, 18);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.strokeStyle = activeFocus ? c.accent : darken(c.stroke, 0.15);
    ctx.lineWidth = activeFocus ? 3.2 : 2.2;
    ctx.stroke();

    // Scale badge ("zoomed in", 26 design px, crisp light/dark contrast) at top
    const scaleSt = this._solidStyle(c, c.s1);
    drawScaleBadge(ctx, cx, y + 20, 26, { label: 'zoomed in', align: 'center', bg: scaleSt.bg, ink: scaleSt.fg }, c);

    // Circular/oval microscope field
    const fieldBg = pal.day ? mix(c.s7, c.bgDeep, 0.82) : darken(c.bgDeep, 0.25);
    ctx.beginPath();
    ctx.ellipse(cx, lensCy, lensRx, lensRy, 0, 0, TAU);
    ctx.fillStyle = fieldBg;
    ctx.fill();

    ctx.save();
    ctx.beginPath();
    ctx.ellipse(cx, lensCy, lensRx - 2, lensRy - 2, 0, 0, TAU);
    ctx.clip();

    if (live) {
      const growth = clamp01(hours / 48);
      const splitU = clamp01((hours % 14) / 14);
      const budU = clamp01(hours / 18);
      // Always at least 2 bacteria + 1 yeast; multiplying rods fill lens as hours rise
      drawBacterium(ctx, cx - 44, lensCy - 6, 48, { angle: -0.22, plasmids: 1, waveT: hours * 0.35 }, c);
      drawYeast(ctx, cx + 48, lensCy + 6, 36, { budT: budU, angle: 0.2 }, c);
      if (hours >= 2) {
        drawMicrobeDivision(ctx, cx + 4, lensCy - 10, 44, { splitT: splitU, angle: 0.12 }, c);
      }
      if (growth >= 0.2) {
        drawBacterium(ctx, cx - 56, lensCy + 18, 40, { angle: 0.32, plasmids: 1, waveT: hours * 0.4 + 1 }, c);
        drawMicrobeDivision(ctx, cx + 10, lensCy + 18, 40, { splitT: (splitU + 0.45) % 1, angle: -0.18 }, c);
      }
      if (growth >= 0.55) {
        drawBacterium(ctx, cx - 16, lensCy - 24, 36, { angle: 0.08, plasmids: 1, waveT: hours * 0.45 + 2 }, c);
        drawYeast(ctx, cx - 22, lensCy + 16, 30, { budT: 0.85, angle: -0.3 }, c);
        drawBacterium(ctx, cx + 52, lensCy - 18, 36, { angle: -0.35, plasmids: 1, waveT: hours * 0.3 }, c);
      }
    } else {
      // Boiled starter: empty sterile liquid field with subtle crossed mark
      ctx.strokeStyle = alpha(c.bad, 0.55);
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx - 18, lensCy - 16);
      ctx.lineTo(cx + 18, lensCy + 16);
      ctx.moveTo(cx + 18, lensCy - 16);
      ctx.lineTo(cx - 18, lensCy + 16);
      ctx.stroke();
    }
    ctx.restore();

    // Lens bezel ring
    ctx.beginPath();
    ctx.ellipse(cx, lensCy, lensRx, lensRy, 0, 0, TAU);
    ctx.strokeStyle = live ? c.good : c.bad;
    ctx.lineWidth = 3;
    ctx.stroke();

    // Count readout inside bottom of card (26 px bold)
    const count = microbeCountAt(hours, live ? 'live' : 'boiled');
    const countTxt = live ? `${fmtIndian(count)} cells` : '0 live cells';
    ctx.font = font(c, 700, 26, true);
    ctx.fillStyle = live ? c.label : c.bad;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(countTxt, cx, y + h - 18);
    ctx.restore();
  }

  draw(ctx, c) {
    const pal = bioPalette(c);
    const day = isDay(c);
    const live = this._starter === 'live';
    const st = this._stageClamped();

    drawBackdrop(ctx, c, 'parchment', { t: 0 });
    drawSunbeam(ctx, c, 24, 154, 120, 440, 0, BENCH_Y, day ? 0.55 : 0.24);
    this._drawLabEchoShelf(ctx, c, day);

    // Kitchen counter bench
    drawBench(ctx, c, 0, W, BENCH_Y, { thick: 22, h: H - BENCH_Y });

    // Top-left time + world status badges (clear of microbe lens)
    const hrLabel = `${Math.round(this._hours)} h · ${phaseLabel(this._hours)}`;
    const hrSt = this._solidStyle(c, c.accent);
    this._drawPill(ctx, c, hrLabel, 118, 26, hrSt.bg, hrSt.fg, 26, 15, 38);

    const worldLabel = live ? 'Live starter' : 'Boiled starter';
    const worldSt = this._solidStyle(c, live ? c.good : c.bad);
    this._drawPill(ctx, c, worldLabel, 316, 26, worldSt.bg, worldSt.fg, 26, 14, 38);

    const curdT = live ? clamp01(this._hours / 14) : 0;
    const doughT = live ? clamp01(this._hours / 14) : 0;
    const kanjiT = live ? clamp01((this._hours - 18) / 24) : 0;

    // Three vessels on counter
    this._drawCurdBowl(ctx, c, pal, curdT, !live, st === 2 || !live);
    this._drawDoughBowl(ctx, c, pal, doughT, !live, st === 1 && live);
    this._drawKanjiJar(ctx, c, pal, kanjiT, !live, st === 1 && live && this._hours >= 20);

    // Zoomed-in microbe lens top-right
    this._drawMicrobeLens(ctx, c, pal, live, this._hours, st === 2 || !live);
  }
}
