// FermenterScaleScene.js - L06 s04 (blk-l06-s04): Seven fermenter designs from 1 L lab glass
// to 100,000 L industrial steel, while six shared biological jobs stay constant.
// Rebuilt on Canvas SimScene + shared Quill cast (drawFermenterTank, drawBubbles, drawBiotechPerson).
// Compact 680x460 frame so vessel, inline scale slider, 7 vessel pills, and 6 jobs sit above the fold.
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  W, rr, font, mix, alpha, lighten, darken, inkOn, clamp01, lerp,
  drawBackdrop, drawFloor, drawShadow,
} from 'simulations/base/kit/SimLook.js';
import {
  TAU, isDay, bioPalette, cushionBody, cushionDisc, focusGlow,
  drawFermenterTank, drawBubbles, drawBiotechPerson,
} from '../shared/index.js';

const H = 460;

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }], // B0: sweeping scale + 6 constant jobs
  [{ idx: 1, dwellMs: null }], // B1: 4 lab glass vessels (focus airlift/packed bed)
  [{ idx: 2, dwellMs: null }], // B2: 3 industrial steel vessels up to 100,000 L + human scale
];

// 7 designs: 4 lab glass (0..3) + 3 industrial steel (4..6).
// Never call non-stirred vessels "Stirrer" - show true mixing mechanism!
const VESSELS = [
  { id: 'benchtop', short: 'Bench', name: 'Benchtop', group: 'lab', litres: 1, pos: 0, mixHow: 'Bench stir bar', hasStirrer: false },
  { id: 'stirred', short: 'Stir', name: 'Stirred tank', group: 'lab', litres: 5, pos: 17, mixHow: 'Spinning blades', hasStirrer: true },
  { id: 'airlift', short: 'Airlift', name: 'Airlift', group: 'lab', litres: 20, pos: 34, mixHow: 'Rising air loop', hasStirrer: false },
  { id: 'packed', short: 'Bed', name: 'Packed bed', group: 'lab', litres: 50, pos: 50, mixHow: 'Flow over beads', hasStirrer: false },
  { id: 'large', short: 'Large', name: 'Large stirred', group: 'ind', litres: 5000, pos: 68, mixHow: '3-tier impeller', hasStirrer: true },
  { id: 'bubble', short: 'Bubble', name: 'Bubble column', group: 'ind', litres: 25000, pos: 84, mixHow: 'Rising bubbles', hasStirrer: false },
  { id: 'tower', short: 'Tower', name: 'Tower tank', group: 'ind', litres: 100000, pos: 100, mixHow: 'Stacked trays', hasStirrer: false },
];

// Six shared biological jobs - ALL stay lit at every scale!
const JOBS = ['Mix', 'Aerate', 'Cool', 'Feed', 'Harvest', 'Monitor'];

const SLIDER_RECT = { x: 26, y: 318, w: 628, h: 18 };
const PILLS_Y = 392;
const PILLS_H = 54;

function vesselForPos(p) {
  let best = 0;
  let bestDist = Infinity;
  for (let i = 0; i < VESSELS.length; i++) {
    const d = Math.abs(VESSELS[i].pos - p);
    if (d < bestDist) {
      bestDist = d;
      best = i;
    }
  }
  return best;
}

function fmtLitres(n) {
  return `${Math.round(n).toLocaleString('en-US')} L`;
}

export class FermenterScaleScene extends SimScene {
  static WIDTH = W;
  static HEIGHT = H;
  static CONTINUOUS = false;
  static CONTROLS_IN_SIGHT = true;
  static VISUAL_PROFILE = 'rich';
  static SETTING = 'lab';
  static IRIS = false;
  static NOTE_STAGE = -1;
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static CONTROLS = [];
  static ARIA_LABEL = 'Interactive fermenter scale explorer from 1 litre benchtop glass vessel to 100,000 litre steel tower tank. Four laboratory glass designs and three industrial steel designs share the same six biological jobs: mix, aerate, cool, feed, harvest, and monitor.';

  async setup() {
    this._pos = 17;
    this._vIdx = 1;
    this._sweepFrom = 0;
    this._sweepTo = 17;
    this._sweepDur = 2.0;
    this._animT = 0;
    this._motionDur = 2.4;
    this._dragging = false;
    this._pillRects = [];
    this._userPicked = false;
    await super.setup();
  }

  _stageClamped() {
    if (this.stage === Number.MAX_SAFE_INTEGER) return 0;
    return Math.max(0, Math.min(2, this.stage | 0));
  }

  enter() {
    const st = this._stageClamped();
    this._userPicked = false;
    this._animT = 0;
    this._motionDur = 2.4;
    if (st === 0) {
      // Hero large stirred tank spinning smoothly while scale marker eases into place
      this._vIdx = 4;
      this._sweepFrom = 58;
      this._sweepTo = VESSELS[4].pos;
      this._sweepDur = 1.4;
      this._pos = this._sweepFrom;
    } else if (st === 1) {
      // Lab glass Airlift vessel circulating broth via rising air bubbles (NO stirrer!)
      this._vIdx = 2;
      this._sweepFrom = 26;
      this._sweepTo = VESSELS[2].pos;
      this._sweepDur = 1.4;
      this._pos = this._sweepFrom;
    } else {
      // 100,000 L industrial Tower tank with stacked trays + human scale figure
      this._vIdx = 6;
      this._sweepFrom = 90;
      this._sweepTo = VESSELS[6].pos;
      this._sweepDur = 1.4;
      this._pos = this._sweepFrom;
    }
    if (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this._animT = this._motionDur;
      this._pos = this._sweepTo;
    } else {
      this.animateFor(this._motionDur * 1000 + 350);
    }
  }

  update(dt) {
    if (this._animT < this._motionDur) {
      this._animT = Math.min(this._motionDur, this._animT + dt);
      if (!this._userPicked && !this._dragging) {
        const u = clamp01(this._animT / Math.max(0.01, this._sweepDur));
        const eased = 1 - Math.pow(1 - u, 3);
        this._pos = lerp(this._sweepFrom, this._sweepTo, eased);
      }
    }
  }

  busy() {
    return this._dragging || this._animT < this._motionDur;
  }

  narrParts() {
    return {
      'scale-slider': [10, 296, 660, 82],
      'jobs-strip': [408, 128, 260, 158],
      'lab-vessels': [10, 382, 378, 70],
      'industrial-vessels': [392, 382, 278, 70],
    };
  }

  _setSliderFromX(px) {
    const u = clamp01((px - SLIDER_RECT.x) / SLIDER_RECT.w);
    this._pos = u * 100;
    this._vIdx = vesselForPos(this._pos);
    this._userPicked = true;
    this._animT = 0;
    this._motionDur = 2.0;
    this.animateFor(2300);
  }

  pointerDown(pt) {
    if (!pt) return false;
    // Check vessel selector pills
    for (let i = 0; i < this._pillRects.length; i++) {
      const box = this._pillRects[i];
      if (pt.x >= box.x && pt.x <= box.x + box.w && pt.y >= box.y - 6 && pt.y <= box.y + box.h + 6) {
        this._vIdx = i;
        this._pos = VESSELS[i].pos;
        this._userPicked = true;
        this._animT = 0;
        this._motionDur = 2.2;
        this.animateFor(2500);
        return true;
      }
    }
    // Check slider track (generous 72 design-px vertical hit zone)
    if (pt.y >= 292 && pt.y <= 376 && pt.x >= 8 && pt.x <= W - 8) {
      this._dragging = true;
      this._setSliderFromX(pt.x);
      return true;
    }
    return false;
  }

  pointerMove(pt) {
    if (!this._dragging || !pt) return false;
    this._setSliderFromX(pt.x);
    return true;
  }

  pointerUp() {
    if (!this._dragging) return;
    this._dragging = false;
    this._pos = VESSELS[this._vIdx].pos;
    this.animateFor(1800);
  }

  draw(ctx, c) {
    const st = this._stageClamped();
    const vessel = VESSELS[this._vIdx];
    const day = isDay(c);
    const pal = bioPalette(c);
    const animSec = this._animT;

    drawBackdrop(ctx, c, 'dots', { t: animSec });

    // Hero stage panel (left/center) with clean floor
    const stageX = 14, stageY = 12, stageW = 382, stageH = 276;
    rr(ctx, stageX, stageY, stageW, stageH, 16);
    ctx.fillStyle = day ? mix(c.bgSurface, vessel.group === 'ind' ? c.s8 : c.s1, 0.06) : mix(c.bgSurface, c.bgDeep, 0.2);
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.65);
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Clipped stage floor + animated vessel drawing
    ctx.save();
    rr(ctx, stageX, stageY, stageW, stageH, 16);
    ctx.clip();
    const floorY = stageY + stageH - 36;
    drawFloor(ctx, c, floorY, {
      col: vessel.group === 'ind'
        ? (day ? mix(c.bgSurface, c.waste, 0.24) : mix(c.bgDeep, c.waste, 0.3))
        : (day ? mix(c.bgSurface, c.s1, 0.14) : mix(c.bgDeep, c.s1, 0.22)),
      seams: vessel.group === 'ind',
    });

    const cx = vessel.id === 'tower' ? stageX + 162 : stageX + stageW * 0.5;
    this._drawVessel(ctx, c, pal, vessel, cx, floorY + 12, animSec);

    // Human scale figure beside 100,000 L industrial tower (and industrial steel tanks)
    if (vessel.group === 'ind') {
      const personH = vessel.id === 'tower' ? 68 : vessel.id === 'bubble' ? 84 : 104;
      const personX = vessel.id === 'tower' ? stageX + 306 : stageX + 318;
      drawBiotechPerson(ctx, personX, floorY + 14, personH, {
        role: 'worker',
        pose: 'stand',
        facing: -1,
        i: 2,
      }, c);
      // Scale tag above person
      ctx.font = font(c, 800, 24);
      ctx.fillStyle = c.label;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText('1.7 m', personX, floorY + 10 - personH - 4);
    }
    ctx.restore();

    // Group badge top-left inside stage
    const badgeBg = vessel.group === 'lab'
      ? (day ? darken(c.s1, 0.24) : c.s1)
      : (day ? darken(c.s8, 0.24) : c.s8);
    const badgeTxt = vessel.group === 'lab' ? 'Lab glass' : 'Steel plant';
    ctx.font = font(c, 800, 24);
    const bw = ctx.measureText(badgeTxt).width + 24;
    rr(ctx, stageX + 12, stageY + 10, bw, 34, 17);
    ctx.fillStyle = badgeBg;
    ctx.fill();
    ctx.fillStyle = inkOn(c, badgeBg);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(badgeTxt, stageX + 12 + bw / 2, stageY + 28);

    // Right column: Vessel info card + 6 constant biological jobs card
    this._drawInfoAndJobs(ctx, c, vessel, animSec, st);

    // Bottom inline scale slider + 7 clickable vessel selector pills
    this._drawSliderAndPills(ctx, c, vessel, st);
  }

  _drawVessel(ctx, c, pal, vessel, cx, groundY, animSec) {
    const id = vessel.id;
    const glassCol = isDay(c) ? lighten(c.glass, 0.35) : mix(c.glass, c.bgSurface, 0.45);
    const glassRim = darken(c.s1, 0.32);

    if (id === 'benchtop') {
      drawShadow(ctx, c, cx, groundY + 2, 54, 8, 0.7);
      // Benchtop glass flask with blue cap & magnetic stir bar spinning at bottom
      const fw = 94, fh = 112;
      const fx = cx - fw / 2, fy = groundY - fh;
      cushionBody(ctx, fx, fy + 20, fw, fh - 20, 22, glassCol, { lw: 2.6, rimCol: glassRim });
      // Red-amber broth inside
      const liqY = fy + 52, liqH = fh - 58;
      cushionBody(ctx, fx + 7, liqY, fw - 14, liqH, 14, mix(c.s6, c.s2, 0.35), { lw: 1.6, hi: false });
      drawBubbles(ctx, { x: fx + 12, y: liqY + 4, w: fw - 24, h: liqH - 12 }, animSec * 0.65, { count: 7, seed: 11, minR: 3, maxR: 5.5 }, c);
      // Spinning magnetic stir bar at bottom
      const barW = Math.max(8, Math.abs(Math.cos(animSec * 6.5)) * 24);
      cushionBody(ctx, cx - barW, groundY - 18, barW * 2, 8, 4, c.bgSurface, { lw: 1.6, rimCol: c.stroke });
      // Blue screw cap on neck
      cushionBody(ctx, cx - 22, fy, 44, 24, 6, c.s1, { lw: 2.2 });
    } else if (id === 'stirred') {
      drawShadow(ctx, c, cx, groundY + 2, 66, 9, 0.75);
      const vw = 112, vh = 152;
      const vx = cx - vw / 2, vy = groundY - vh;
      // Glass stirred-tank vessel
      cushionBody(ctx, vx, vy, vw, vh, 18, glassCol, { lw: 2.6, rimCol: glassRim });
      // Yellow-green broth
      const liqY = vy + 42, liqH = vh - 50;
      cushionBody(ctx, vx + 8, liqY, vw - 16, liqH, 12, mix(c.s2, c.s3, 0.38), { lw: 1.5, hi: false });
      drawBubbles(ctx, { x: vx + 14, y: liqY + 6, w: vw - 28, h: liqH - 18 }, animSec * 0.8, { count: 10, seed: 23, minR: 3, maxR: 5.5 }, c);
      // Top motor + shaft + 2 spinning impeller tiers
      cushionBody(ctx, cx - 20, vy - 28, 40, 28, 7, pal.steel, { lw: 2.2 });
      cushionBody(ctx, cx - 3.5, vy, 7, vh - 22, 2, pal.steel, { lw: 1.6 });
      for (let tIdx = 0; tIdx < 2; tIdx++) {
        const ty = vy + 78 + tIdx * 42;
        const bw = Math.max(6, Math.abs(Math.cos(animSec * 6 + tIdx * 0.8)) * 34);
        cushionBody(ctx, cx - bw, ty - 5, bw * 2, 10, 4, pal.steel, { lw: 1.8 });
      }
      // Sparger ring at bottom
      cushionBody(ctx, cx - 32, groundY - 18, 64, 7, 3.5, pal.steel, { lw: 1.6 });
    } else if (id === 'airlift') {
      drawShadow(ctx, c, cx, groundY + 2, 58, 9, 0.75);
      const vw = 104, vh = 192;
      const vx = cx - vw / 2, vy = groundY - vh;
      cushionBody(ctx, vx, vy, vw, vh, 18, glassCol, { lw: 2.6, rimCol: glassRim });
      // Blue-teal broth
      const liqY = vy + 26, liqH = vh - 34;
      cushionBody(ctx, vx + 7, liqY, vw - 14, liqH, 12, mix(pal.water, c.s3, 0.35), { lw: 1.5, hi: false });
      // Inner open draft tube (NO shaft or blades!)
      const dtW = 40, dtH = liqH - 36;
      const dtX = cx - dtW / 2, dtY = liqY + 18;
      ctx.strokeStyle = darken(glassRim, 0.1);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(dtX, dtY); ctx.lineTo(dtX, dtY + dtH);
      ctx.moveTo(dtX + dtW, dtY); ctx.lineTo(dtX + dtW, dtY + dtH);
      ctx.stroke();
      // Rising air bubble plume UP center draft tube
      drawBubbles(ctx, { x: dtX + 5, y: dtY - 4, w: dtW - 10, h: dtH + 8 }, animSec * 1.15, { count: 14, seed: 37, minR: 3.2, maxR: 6 }, c);
      // Animated downward broth circulation chevrons along outer annulus
      ctx.strokeStyle = inkOn(c, mix(pal.water, c.s3, 0.35));
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (const sideX of [vx + 19, vx + vw - 19]) {
        for (let k = 0; k < 3; k++) {
          const prog = ((animSec * 0.7 + k / 3) % 1);
          const cy = dtY + 8 + prog * (dtH - 16);
          ctx.beginPath();
          ctx.moveTo(sideX - 4, cy - 4);
          ctx.lineTo(sideX, cy + 3);
          ctx.lineTo(sideX + 4, cy - 4);
          ctx.stroke();
        }
      }
      // Bottom air sparger nozzle
      cushionBody(ctx, cx - 18, groundY - 16, 36, 7, 3.5, pal.steel, { lw: 1.6 });
    } else if (id === 'packed') {
      drawShadow(ctx, c, cx, groundY + 2, 54, 9, 0.75);
      const vw = 92, vh = 198;
      const vx = cx - vw / 2, vy = groundY - vh;
      cushionBody(ctx, vx, vy, vw, vh, 16, glassCol, { lw: 2.6, rimCol: glassRim });
      const liqY = vy + 24, liqH = vh - 32;
      cushionBody(ctx, vx + 7, liqY, vw - 14, liqH, 10, mix(c.s3, pal.water, 0.42), { lw: 1.5, hi: false });
      // Perforated support screens top & bottom of porous bead bed
      const bedTop = liqY + 26, bedBot = liqY + liqH - 24;
      ctx.strokeStyle = darken(pal.steel, 0.35);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(vx + 9, bedTop); ctx.lineTo(vx + vw - 9, bedTop);
      ctx.moveTo(vx + 9, bedBot); ctx.lineTo(vx + vw - 9, bedBot);
      ctx.stroke();
      // Porous beads holding attached microbes (NO stirrer!)
      const beadCol = mix(c.s2, c.s8, 0.35);
      const cols = 4, rows = 5;
      const stepX = (vw - 26) / cols;
      const stepY = (bedBot - bedTop - 10) / rows;
      for (let rIdx = 0; rIdx < rows; rIdx++) {
        for (let cIdx = 0; cIdx < cols; cIdx++) {
          const bx = vx + 16 + cIdx * stepX + (rIdx % 2 ? 4 : -2);
          const by = bedTop + 12 + rIdx * stepY;
          cushionDisc(ctx, bx, by, 7.5, beadCol, { lw: 1.5 });
        }
      }
      // Rising nutrient/aeration droplets percolating up through the bead bed
      drawBubbles(ctx, { x: vx + 12, y: liqY + 4, w: vw - 24, h: liqH - 8 }, animSec * 0.75, { count: 10, seed: 47, minR: 2.8, maxR: 4.8 }, c);
    } else if (id === 'large') {
      // Shared cast Fig 10.9 industrial stainless stirred-tank bioreactor!
      drawFermenterTank(ctx, cx, groundY - 106, 224, {
        spinAngle: animSec * 5.2,
        bubbleT: animSec * 0.85,
        coolantT: animSec * 0.65,
        level: 0.74,
        turbidity: 0.5,
      }, c);
    } else if (id === 'bubble') {
      drawShadow(ctx, c, cx, groundY + 2, 62, 10, 0.85);
      const vw = 104, vh = 224;
      const vx = cx - vw / 2, vy = groundY - vh;
      // Heavy stainless steel pressurized cylinder (NO impeller shaft!)
      cushionBody(ctx, vx, vy, vw, vh, 24, pal.steel, { lw: 2.8, side: true });
      // Cutaway sight-glass window showing strong bubbling broth
      const inX = vx + 14, inY = vy + 24, inW = vw - 28, inH = vh - 46;
      cushionBody(ctx, inX, inY, inW, inH, 12, pal.broth, { lw: 2, hi: false });
      drawBubbles(ctx, { x: inX + 6, y: inY + 6, w: inW - 12, h: inH - 18 }, animSec * 1.25, { count: 18, seed: 61, minR: 3.5, maxR: 7 }, c);
      // Perforated bottom sparger ring
      cushionBody(ctx, cx - 28, inY + inH - 12, 56, 8, 4, darken(pal.steel, 0.14), { lw: 1.8 });
      // Top exhaust dome pipe
      cushionBody(ctx, cx - 9, vy - 18, 18, 20, 4, darken(pal.steel, 0.12), { lw: 2 });
    } else {
      // 100,000 L Stacked-tray industrial tower fermenter (NO stirrer!)
      drawShadow(ctx, c, cx, groundY + 2, 66, 10, 0.9);
      const vw = 112, vh = 238;
      const vx = cx - vw / 2, vy = groundY - vh;
      cushionBody(ctx, vx, vy, vw, vh, 22, pal.steel, { lw: 2.8, side: true });
      const inX = vx + 13, inY = vy + 22, inW = vw - 26, inH = vh - 38;
      cushionBody(ctx, inX, inY, inW, inH, 10, pal.broth, { lw: 2, hi: false });
      // 4 perforated horizontal stacked trays inside the tower
      for (let tIdx = 0; tIdx < 4; tIdx++) {
        const ty = inY + 34 + tIdx * 38;
        cushionBody(ctx, inX + 4, ty, inW - 8, 8, 3, darken(pal.steel, 0.18), { lw: 1.6 });
        ctx.fillStyle = darken(pal.steel, 0.6);
        for (let hIdx = 0; hIdx < 4; hIdx++) {
          ctx.beginPath();
          ctx.arc(inX + 16 + hIdx * 18, ty + 4, 2.2, 0, TAU);
          ctx.fill();
        }
      }
      drawBubbles(ctx, { x: inX + 6, y: inY + 6, w: inW - 12, h: inH - 14 }, animSec * 1.05, { count: 16, seed: 73, minR: 3, maxR: 6 }, c);
      // Industrial exterior flange bands
      for (const fy of [vy + 54, vy + 126, vy + 196]) {
        cushionBody(ctx, vx - 4, fy, vw + 8, 7, 3, darken(pal.steel, 0.15), { lw: 1.6 });
      }
    }
  }

  _drawInfoAndJobs(ctx, c, vessel, animSec, st) {
    const day = isDay(c);
    const rx = 410, rw = 256;

    // Top vessel title + volume + mixing mechanism card
    rr(ctx, rx, 12, rw, 108, 14);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.7);
    ctx.lineWidth = 2.2;
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = font(c, 800, 26, true);
    ctx.fillStyle = c.label;
    ctx.fillText(vessel.name, rx + 14, 36);

    // Litres pill
    const volCol = vessel.group === 'lab'
      ? (day ? darken(c.s1, 0.24) : c.s1)
      : (day ? darken(c.s8, 0.24) : c.s8);
    const volStr = fmtLitres(vessel.litres);
    ctx.font = font(c, 800, 24, true);
    const vw = ctx.measureText(volStr).width + 24;
    rr(ctx, rx + 14, 54, vw, 30, 15);
    ctx.fillStyle = volCol;
    ctx.fill();
    ctx.fillStyle = inkOn(c, volCol);
    ctx.textAlign = 'center';
    ctx.fillText(volStr, rx + 14 + vw / 2, 70);

    // Mixing mechanism line (NEVER "Stirrer" on non-stirred vessels!)
    ctx.textAlign = 'left';
    ctx.font = font(c, 700, 24);
    ctx.fillStyle = c.label;
    ctx.fillText(vessel.mixHow, rx + 14, 102);

    // 6 Shared Biological Jobs card (always ALL LIT)
    const jx = rx, jy = 132, jw = rw, jh = 156;
    if (st === 0 && animSec < 2.2) {
      focusGlow(ctx, () => { rr(ctx, jx, jy, jw, jh, 14); }, c.good, 5);
    }
    rr(ctx, jx, jy, jw, jh, 14);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.strokeStyle = day ? darken(c.good, 0.25) : c.good;
    ctx.lineWidth = 2.6;
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = font(c, 800, 24, true);
    ctx.fillStyle = day ? darken(c.good, 0.34) : lighten(c.good, 0.16);
    ctx.fillText('6 constant jobs', jx + 14, jy + 22);

    const cellW = 112;
    const cellH = 34;
    const gapX = 10;
    const gapY = 8;
    const jobBg = day ? mix(c.bgSurface, c.good, 0.2) : mix(c.bgSurface, c.good, 0.3);
    const jobRim = day ? darken(c.good, 0.3) : c.good;
    for (let i = 0; i < JOBS.length; i++) {
      const colIdx = i % 2;
      const rowIdx = Math.floor(i / 2);
      const bx = jx + 12 + colIdx * (cellW + gapX);
      const by = jy + 40 + rowIdx * (cellH + gapY);
      rr(ctx, bx, by, cellW, cellH, 10);
      ctx.fillStyle = jobBg;
      ctx.fill();
      ctx.strokeStyle = jobRim;
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.font = font(c, 800, 24);
      ctx.fillStyle = c.label;
      ctx.textAlign = 'center';
      ctx.fillText(JOBS[i], bx + cellW / 2, by + cellH / 2 + 1);
    }
    ctx.textAlign = 'left';
  }

  _drawSliderAndPills(ctx, c, vessel, st) {
    const day = isDay(c);

    // Inline scale slider band (1 L -> 100,000 L)
    rr(ctx, 14, 298, W - 28, 76, 14);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.65);
    ctx.lineWidth = 2;
    ctx.stroke();

    // Lab vs Industrial split track
    const tx = SLIDER_RECT.x;
    const ty = SLIDER_RECT.y;
    const tw = SLIDER_RECT.w;
    const th = SLIDER_RECT.h;
    const splitX = tx + tw * 0.59;

    rr(ctx, tx, ty, tw, th, 9);
    ctx.fillStyle = day ? mix(c.bgDeep, c.stroke, 0.22) : mix(c.bgDeep, c.stroke, 0.4);
    ctx.fill();

    // Lab span tint
    rr(ctx, tx, ty, splitX - tx, th, 9);
    ctx.fillStyle = alpha(c.s1, st === 1 ? 0.55 : 0.32);
    ctx.fill();

    // Industrial span tint
    rr(ctx, splitX, ty, tx + tw - splitX, th, 9);
    ctx.fillStyle = alpha(c.s8, st === 2 ? 0.55 : 0.32);
    ctx.fill();

    // Divider notch between Lab & Industrial
    ctx.strokeStyle = c.label;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(splitX, ty - 5);
    ctx.lineTo(splitX, ty + th + 5);
    ctx.stroke();

    // 7 vessel stops on track
    for (let i = 0; i < VESSELS.length; i++) {
      const dx = tx + (VESSELS[i].pos / 100) * tw;
      ctx.beginPath();
      ctx.arc(dx, ty + th / 2, i === this._vIdx ? 8 : 5, 0, TAU);
      ctx.fillStyle = i === this._vIdx ? c.accent : c.bgSurface;
      ctx.fill();
      ctx.strokeStyle = c.stroke;
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // Chunky draggable thumb
    const thumbX = tx + (this._pos / 100) * tw;
    const thumbY = ty + th / 2;
    cushionDisc(ctx, thumbX, thumbY, 17, vessel.group === 'lab' ? c.s1 : c.s8, { lw: 2.6 });

    // Scale tick labels (>= 24px design -> >= 12px on 390px phone!)
    ctx.font = font(c, 800, 24);
    ctx.fillStyle = c.label;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillText('1 L', tx, 356);
    ctx.textAlign = 'center';
    ctx.fillText('Lab  |  Plant', splitX, 356);
    ctx.textAlign = 'right';
    ctx.fillText('100,000 L', tx + tw, 356);

    // 7 clickable vessel selector pills along bottom row
    const weights = [1.05, 0.82, 1.08, 0.82, 1.02, 1.15, 1.06];
    const sumW = weights.reduce((a, b) => a + b, 0);
    const gap = 6;
    const availW = W - 28 - gap * (VESSELS.length - 1);
    let curX = 14;
    this._pillRects = [];

    for (let i = 0; i < VESSELS.length; i++) {
      const v = VESSELS[i];
      const pw = Math.round((weights[i] / sumW) * availW);
      const active = i === this._vIdx;
      const inBeatGroup = (st === 1 && v.group === 'lab') || (st === 2 && v.group === 'ind');
      const tone = v.group === 'lab' ? c.s1 : c.s8;
      const fill = active
        ? (day ? darken(tone, 0.24) : tone)
        : inBeatGroup
          ? mix(c.bgSurface, tone, day ? 0.18 : 0.28)
          : c.bgSurface;
      const rim = active ? darken(tone, 0.42) : (inBeatGroup ? tone : alpha(c.stroke, 0.7));
      const ink = active ? inkOn(c, fill) : c.label;

      rr(ctx, curX, PILLS_Y + 3, pw, PILLS_H, 12);
      ctx.fillStyle = darken(rim, 0.25);
      ctx.fill();
      rr(ctx, curX, PILLS_Y, pw, PILLS_H, 12);
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.strokeStyle = rim;
      ctx.lineWidth = active ? 2.8 : 2;
      ctx.stroke();

      ctx.font = font(c, 800, 24);
      ctx.fillStyle = ink;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(v.short, curX + pw / 2, PILLS_Y + PILLS_H / 2 + 1);

      this._pillRects.push({ x: curX, y: PILLS_Y, w: pw, h: PILLS_H });
      curX += pw + gap;
    }
    ctx.textAlign = 'left';
  }

  testState() {
    const vessel = VESSELS[this._vIdx];
    return {
      stage: this._stageClamped(),
      vesselId: vessel.id,
      vesselName: vessel.name,
      group: vessel.group,
      litres: vessel.litres,
      mixHow: vessel.mixHow,
      jobsCount: JOBS.length,
    };
  }
}
