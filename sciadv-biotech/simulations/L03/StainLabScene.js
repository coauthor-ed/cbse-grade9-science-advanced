// StainLabScene.js - L03 s01 (poe-predict@1 setup):
// Spoiler-free wash table: white school shirt with three cast cloth stain patches
// (egg white, oily curry, rice starch at breakT: 0), three identical neutral bottles A/B/C,
// and a wash dial parked at Hot. Zero enzyme/protein/bleach labels; handles setup/MAX_SAFE_INTEGER.
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  alpha, mix, darken, lighten, inkOn, pill, drawBackdrop, drawFloor, drawCard, drawShadow,
  rr, font,
} from 'simulations/base/kit/SimLook.js';
import {
  TAU, bioPalette, cushionBody, cushionDisc, cushionPath, drawClothSwatch,
} from '../shared/index.js';

const W = 620;
const H = 350;
const FLOOR_Y = 314;

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
];

const BOTTLES = ['A', 'B', 'C'];

export class StainLabScene extends SimScene {
  static WIDTH = W;
  static HEIGHT = H;
  static VISUAL_PROFILE = 'rich';
  static SETTING = 'lab';
  static CONTINUOUS = false;
  static CONTROLS_IN_SIGHT = true;
  static NOTE_STAGE = -1;
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static BEAT_MAPS = {
    1: BEAT_STEP_MAP,
    [Number.MAX_SAFE_INTEGER]: BEAT_STEP_MAP,
  };
  static ARIA_LABEL = 'A white school shirt on a wash table with three marks: egg white, oily curry, and rice starch. Beside it sit three identical unlabelled bottles A, B, and C, and a wash dial pointing to hot.';
  static CONTROLS = [];

  noteRows() { return []; }

  narrParts() {
    return {
      shirt: [14, 14, 336, 322],
      bottles: [362, 14, 244, 154],
      dial: [362, 178, 244, 158],
    };
  }

  enter() {
    // Static spoiler-free setup frame; lands at rest immediately.
  }

  busy() { return false; }

  testState() {
    return {
      setupMode: this.hostRole === 'setup',
      stains: ['egg white', 'oily curry', 'rice starch'],
      bottles: BOTTLES,
      dial: 'hot',
      spoilerFree: true,
    };
  }

  draw(ctx, c) {
    const pal = bioPalette(c);
    drawBackdrop(ctx, c, 'lab', { t: 0 });
    drawFloor(ctx, c, FLOOR_Y);

    this._drawShirtStation(ctx, c, pal);
    this._drawBottlesCard(ctx, c, pal);
    this._drawDialCard(ctx, c, pal);
  }

  _drawShirtStation(ctx, c, pal) {
    // Wash table board beneath shirt
    drawShadow(ctx, c, 182, 324, 154, 10, 0.75);
    const tableCol = mix(c.s4, c.bgSurface, pal.day ? 0.55 : 0.72);
    cushionBody(ctx, 18, 286, 328, 36, 10, tableCol, { lw: 2.4, shade: 0.2 });

    // Chunky Quill white school shirt spread flat on the wash table
    const clothCol = pal.day ? lighten(c.bgSurface, 0.2) : lighten(c.raised, 0.22);
    const sleeveCol = darken(clothCol, 0.08);
    const rimCol = darken(clothCol, pal.day ? 0.36 : 0.48);

    // Left and right sleeves
    const leftSleeve = () => {
      ctx.beginPath();
      ctx.moveTo(82, 46);
      ctx.lineTo(24, 90);
      ctx.lineTo(44, 152);
      ctx.lineTo(88, 128);
      ctx.closePath();
    };
    const rightSleeve = () => {
      ctx.beginPath();
      ctx.moveTo(282, 46);
      ctx.lineTo(340, 90);
      ctx.lineTo(320, 152);
      ctx.lineTo(276, 128);
      ctx.closePath();
    };
    cushionPath(ctx, leftSleeve, { x: 24, y: 46, w: 64, h: 106 }, sleeveCol, { lw: 2.5, rimCol });
    cushionPath(ctx, rightSleeve, { x: 276, y: 46, w: 64, h: 106 }, sleeveCol, { lw: 2.5, rimCol });

    // Shirt torso
    const torsoPath = () => {
      ctx.beginPath();
      ctx.moveTo(82, 42);
      ctx.quadraticCurveTo(182, 24, 282, 42);
      ctx.lineTo(286, 294);
      ctx.quadraticCurveTo(182, 308, 78, 294);
      ctx.closePath();
    };
    cushionPath(ctx, torsoPath, { x: 78, y: 28, w: 208, h: 278 }, clothCol, { lw: 2.6, shade: 0.1, rimCol });

    // Crisp folded collar
    const collarCol = mix(c.water, clothCol, 0.72);
    const collarPath = () => {
      ctx.beginPath();
      ctx.moveTo(140, 34);
      ctx.quadraticCurveTo(182, 68, 224, 34);
      ctx.lineTo(208, 24);
      ctx.quadraticCurveTo(182, 46, 156, 24);
      ctx.closePath();
    };
    cushionPath(ctx, collarPath, { x: 140, y: 24, w: 84, h: 46 }, collarCol, { lw: 2.2, rimCol });

    // Three cast cloth stain patches (breakT: 0) with high-contrast >=25px labels, staggered to avoid overlap
    const patchBg = c.raised;
    const patchInk = c.label;

    drawClothSwatch(ctx, 130, 96, 68, { height: 48, stainKind: 'protein', breakT: 0 }, c);
    pill(ctx, c, 'Egg white', 246, 96, { align: 'center', size: 25, bg: patchBg, ink: patchInk });

    drawClothSwatch(ctx, 232, 178, 68, { height: 48, stainKind: 'fat', breakT: 0 }, c);
    pill(ctx, c, 'Oily curry', 118, 178, { align: 'center', size: 25, bg: patchBg, ink: patchInk });

    drawClothSwatch(ctx, 128, 260, 68, { height: 48, stainKind: 'starch', breakT: 0 }, c);
    pill(ctx, c, 'Rice starch', 250, 260, { align: 'center', size: 25, bg: patchBg, ink: patchInk });
  }

  _drawBottlesCard(ctx, c, pal) {
    const card = { x: 364, y: 18, w: 240, h: 148 };
    drawCard(ctx, c, card.x, card.y, card.w, card.h, 1, {});

    // Shelf line inside card
    ctx.strokeStyle = alpha(c.stroke, 0.55);
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(card.x + 16, card.y + 132);
    ctx.lineTo(card.x + card.w - 16, card.y + 132);
    ctx.stroke();

    // Three 100% identical neutral bottles (zero color/highlight spoiler!)
    const bottleCol = mix(c.glass, c.bgSurface, pal.day ? 0.52 : 0.68);
    const capCol = mix(c.stroke, c.labelMuted, 0.45);
    const xs = [408, 484, 560];

    for (let i = 0; i < BOTTLES.length; i++) {
      const bx = xs[i];
      const by = card.y + 52;
      drawShadow(ctx, c, bx, card.y + 132, 26, 4.5, 0.6);
      // Cap
      cushionBody(ctx, bx - 13, by - 22, 26, 12, 4, capCol, { lw: 2 });
      // Neck
      cushionBody(ctx, bx - 10, by - 11, 20, 14, 3, bottleCol, { lw: 2 });
      // Body
      cushionBody(ctx, bx - 27, by + 2, 54, 76, 12, bottleCol, { lw: 2.4, shade: 0.14 });
      // Identical neutral paper label square
      rr(ctx, bx - 20, by + 18, 40, 42, 7);
      ctx.fillStyle = c.bgSurface;
      ctx.fill();
      ctx.strokeStyle = alpha(c.stroke, 0.7);
      ctx.lineWidth = 1.8;
      ctx.stroke();

      ctx.font = font(c, 800, 28, true);
      ctx.fillStyle = c.label;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(BOTTLES[i], bx, by + 40);
    }
  }

  _drawDialCard(ctx, c, pal) {
    const card = { x: 364, y: 178, w: 240, h: 156 };
    drawCard(ctx, c, card.x, card.y, card.w, card.h, 1, { accent: c.bad });

    // Top status pill ("Hot wash")
    pill(ctx, c, 'Hot wash', card.x + card.w / 2, card.y + 26, {
      align: 'center',
      size: 25,
      bg: c.bad,
      ink: inkOn(c, c.bad),
    });

    // Semicircular temperature gauge (qualitative only: Cold -> Hot, zero numbers)
    const cx = card.x + card.w / 2;
    const cy = card.y + 114;
    const rad = 54;

    // Track back
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(cx, cy, rad, Math.PI, TAU);
    ctx.strokeStyle = c.track;
    ctx.lineWidth = 16;
    ctx.stroke();

    // Cool left half
    ctx.beginPath();
    ctx.arc(cx, cy, rad, Math.PI, Math.PI * 1.48);
    ctx.strokeStyle = pal.water;
    ctx.lineWidth = 11;
    ctx.stroke();

    // Hot right half
    ctx.beginPath();
    ctx.arc(cx, cy, rad, Math.PI * 1.52, TAU);
    ctx.strokeStyle = c.bad;
    ctx.lineWidth = 11;
    ctx.stroke();

    // Bold pointer parked at the hot end
    const ang = -0.36;
    const tipX = cx + Math.cos(ang) * (rad - 8);
    const tipY = cy + Math.sin(ang) * (rad - 8);
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(tipX, tipY);
    ctx.strokeStyle = c.label;
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.stroke();

    cushionDisc(ctx, cx, cy, 10, c.label, { lw: 2, hi: false });

    // Qualitative end ticks (>= 25 design px)
    ctx.font = font(c, 700, 25, true);
    ctx.textBaseline = 'middle';
    ctx.fillStyle = c.label;
    ctx.textAlign = 'center';
    ctx.fillText('Cold', card.x + 48, card.y + 136);
    ctx.fillText('Hot', card.x + card.w - 46, card.y + 136);
  }
}
