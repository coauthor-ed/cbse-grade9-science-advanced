// ThreeStainsBoardScene.js - L03 s03 (3-beat worked example):
// Cast cloth swatches (egg white, rice starch, curry grease) + cast catalytic enzymes
// animating stain cleavage on match and bounce on mismatch; compact fruit-juice note on Beat 1
// showing juice failing to fit all 3 dimmed pockets; heater 40 -> 30 C with energy drop on Beat 2.
// Clean host CONTROLS (enzyme selector + 40/30 C heater + Run wash), >= 25 design px text.
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  alpha, mix, inkOn, pill, drawBackdrop, drawCard,
  clamp01, lerp, inOutSine, rr, font,
} from 'simulations/base/kit/SimLook.js';
import {
  bioPalette, cushionBody, cushionDisc, drawCatalyticEnzyme, drawClothSwatch,
} from '../shared/index.js';

const W = 680;
const H = 450;

const SWATCHES = [
  { id: 'egg', name: 'Egg white', stainKind: 'protein', match: 'protease', okTag: 'Protein cut', badTag: 'Protein intact' },
  { id: 'rice', name: 'Rice starch', stainKind: 'starch', match: 'amylase', okTag: 'Starch cut', badTag: 'Starch intact' },
  { id: 'curry', name: 'Curry grease', stainKind: 'fat', match: 'lipase', okTag: 'Fat split', badTag: 'Fat intact' },
];

const ENZYMES = [
  { id: 'protease', name: 'Protease', colKey: 'protease' },
  { id: 'amylase', name: 'Amylase', colKey: 'amylase' },
  { id: 'lipase', name: 'Lipase', colKey: 'lipase' },
];

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
];

const WASH_DUR = 2.4;
const FRUIT_DUR = 2.2;

export class ThreeStainsBoardScene extends SimScene {
  static WIDTH = W;
  static HEIGHT = H;
  static VISUAL_PROFILE = 'rich';
  static SETTING = 'lab';
  static CONTINUOUS = false;
  static CONTROLS_IN_SIGHT = true;
  static NOTE_STAGE = -1;
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static BEAT_MAPS = { 3: BEAT_STEP_MAP };
  static ARIA_LABEL = 'Interactive bio-enzyme wash board showing egg white, rice starch, and curry grease cloth swatches with protease, amylase, and lipase enzymes, a fruit-juice no-match note, a 40 or 30 degree Celsius heater, and a heater energy bar.';
  static CONTROLS = [
    {
      type: 'segmented',
      id: 'enzyme',
      label: 'Enzyme',
      options: [
        { value: 'matched', label: 'All 3' },
        { value: 'protease', label: 'Protease' },
        { value: 'amylase', label: 'Amylase' },
        { value: 'lipase', label: 'Lipase' },
      ],
      value: 'matched',
    },
    {
      type: 'segmented',
      id: 'tempC',
      label: 'Heater',
      options: [
        { value: '40', label: '40 \u00b0C' },
        { value: '30', label: '30 \u00b0C' },
      ],
      value: '40',
    },
    { type: 'button', id: 'run', label: 'Run wash' },
  ];

  constructor(container, config) {
    super(container, config);
    this._enzymeChoice = 'matched';
    this._tempC = 40;
    this._prevTempC = 40;
    this._animT = 0;
    this._animDur = WASH_DUR;
    this._userRan = false;
  }

  noteRows() { return []; }

  narrParts() {
    return {
      'picker': [14, 12, 652, 74],
      'swatches': [14, 94, 438, 344],
      'heater': [464, 94, 202, 106],
      'energy': [464, 208, 202, 108],
      'fruit_note': [464, 324, 202, 114],
    };
  }

  enter(stage) {
    this._userRan = false;
    this._enzymeChoice = 'matched';
    if (stage === 2) {
      this._prevTempC = 40;
      this._tempC = 30;
      this._animDur = WASH_DUR;
    } else if (stage === 1) {
      this._prevTempC = 40;
      this._tempC = 40;
      this._animDur = FRUIT_DUR;
    } else {
      this._prevTempC = 40;
      this._tempC = 40;
      this._animDur = WASH_DUR;
    }
    this._animT = 0;
    this.animateFor(Math.ceil(this._animDur * 1000) + 350);
    this.requestUiUpdate?.();
  }

  getControlValue(id) {
    if (id === 'enzyme') return this._enzymeChoice;
    if (id === 'tempC') return String(this._tempC);
    return super.getControlValue(id);
  }

  onControlChange(id, v) {
    if (!this._guard(id)) return;
    if (id === 'enzyme') {
      if (v === 'matched' || v === 'protease' || v === 'amylase' || v === 'lipase') {
        this._enzymeChoice = v;
        this._userRan = true;
        this._prevTempC = this._tempC;
        this._animDur = WASH_DUR;
        this._animT = 0;
        this.animateFor(Math.ceil(WASH_DUR * 1000) + 350);
      }
    } else if (id === 'tempC') {
      const nextT = Number(v) === 30 ? 30 : 40;
      this._prevTempC = this._tempC;
      this._tempC = nextT;
      this._userRan = true;
      this._animDur = WASH_DUR;
      this._animT = 0;
      this.animateFor(Math.ceil(WASH_DUR * 1000) + 350);
    } else if (id === 'run') {
      this._userRan = true;
      this._prevTempC = this._tempC;
      this._animDur = WASH_DUR;
      this._animT = 0;
      this.animateFor(Math.ceil(WASH_DUR * 1000) + 350);
    }
    this.requestUiUpdate?.();
  }

  update(d) {
    if (this._animT < this._animDur) {
      this._animT = Math.min(this._animDur, this._animT + d);
    }
  }

  busy() {
    return this._animT < this._animDur;
  }

  _assignedFor(row) {
    return this._enzymeChoice === 'matched' ? row.match : this._enzymeChoice;
  }

  _displayTemp() {
    const u = inOutSine(clamp01(this._animT / 0.85));
    return lerp(this._prevTempC, this._tempC, u);
  }

  _energyUnits(tempVal) {
    return Math.round(tempVal - 20);
  }

  testState() {
    const tempVal = this._displayTemp();
    const lifted = {};
    for (const row of SWATCHES) {
      lifted[row.id] = this._assignedFor(row) === row.match;
    }
    return {
      stage: this.stage,
      enzyme: this._enzymeChoice,
      tempC: Math.round(tempVal),
      energyUnits: this._energyUnits(tempVal),
      lifted,
      fruitFits: false,
    };
  }

  draw(ctx, c) {
    const pal = bioPalette(c);
    drawBackdrop(ctx, c, 'lab', { t: 0 });

    const fruitFocus = this.stage === 1 && !this._userRan;
    this._drawPickerLegend(ctx, c, pal, fruitFocus);
    this._drawSwatchesPanel(ctx, c, pal, fruitFocus);
    this._drawHeaterCard(ctx, c, pal);
    this._drawEnergyCard(ctx, c, pal);
    this._drawFruitNoteCard(ctx, c, pal, fruitFocus);
  }

  _drawPickerLegend(ctx, c, pal, dimmed) {
    const box = { x: 14, y: 12, w: 652, h: 74 };
    drawCard(ctx, c, box.x, box.y, box.w, box.h, dimmed ? 0.62 : 1, {});

    const slotW = 202;
    const gap = 12;
    const startX = box.x + 11;
    for (let i = 0; i < ENZYMES.length; i++) {
      const en = ENZYMES[i];
      const active = this._enzymeChoice === 'matched' || this._enzymeChoice === en.id;
      const col = pal[en.colKey];
      const sx = startX + i * (slotW + gap);
      const sy = box.y + 10;

      rr(ctx, sx, sy, slotW, 54, 12);
      ctx.fillStyle = active ? alpha(col, pal.day ? 0.18 : 0.28) : c.raised;
      ctx.fill();
      ctx.strokeStyle = active ? col : alpha(c.stroke, 0.4);
      ctx.lineWidth = active ? 2.6 : 1.6;
      ctx.stroke();

      drawCatalyticEnzyme(ctx, sx + 34, sy + 27, 40, {
        kind: en.id,
        workT: 0,
        unfoldT: 0,
        showSubstrate: false,
      }, c);

      ctx.font = font(c, 700, 25, true);
      ctx.fillStyle = c.label;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(en.name, sx + 64, sy + 28);
    }
  }

  _drawSwatchesPanel(ctx, c, pal, dimmed) {
    const panel = { x: 14, y: 94, w: 438, h: 344 };
    drawCard(ctx, c, panel.x, panel.y, panel.w, panel.h, dimmed ? 0.55 : 1, {});

    const rowH = 102;
    const t = this._animT;

    for (let i = 0; i < SWATCHES.length; i++) {
      const row = SWATCHES[i];
      const ry = panel.y + 11 + i * (rowH + 8);
      const rowCy = ry + rowH / 2;
      const assigned = this._assignedFor(row);
      const isMatch = assigned === row.match;

      // Subtle row band
      rr(ctx, panel.x + 10, ry, panel.w - 20, rowH, 12);
      ctx.fillStyle = c.raised;
      ctx.fill();
      ctx.strokeStyle = alpha(c.stroke, 0.35);
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Staggered animation progress per row (on beat 1 hold clean matched state)
      let localU = 1;
      if (!dimmed) {
        const delay = i * 0.34;
        localU = clamp01((t - delay) / 1.45);
      }

      const workT = isMatch ? inOutSine(localU) : 0;
      const breakT = isMatch ? inOutSine(clamp01((localU - 0.25) / 0.7)) : 0;

      // Cast cloth swatch on left
      drawClothSwatch(ctx, panel.x + 72, rowCy, 102, {
        height: 70,
        stainKind: row.stainKind,
        breakT,
      }, c);

      // Cast enzyme docking on match, or approaching & bouncing off on mismatch
      let enzX = panel.x + 178;
      let enzY = rowCy;
      if (isMatch) {
        enzX = lerp(panel.x + 188, panel.x + 148, Math.sin(workT * Math.PI));
      } else {
        const approach = localU < 0.45
          ? inOutSine(localU / 0.45)
          : 1 - inOutSine((localU - 0.45) / 0.55);
        enzX = lerp(panel.x + 190, panel.x + 150, approach);
        enzY = rowCy - Math.sin(localU * Math.PI) * 10;
      }

      drawCatalyticEnzyme(ctx, enzX, enzY, 56, {
        kind: assigned,
        workT,
        unfoldT: 0,
        showSubstrate: false,
        glow: !dimmed && isMatch && localU > 0.2 && localU < 0.9,
      }, c);

      // Stain title + outcome pill on right half of row
      ctx.font = font(c, 700, 25, true);
      ctx.fillStyle = c.label;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(row.name, panel.x + 228, rowCy - 18);

      const showResult = dimmed || localU > 0.55;
      const tagText = showResult ? (isMatch ? row.okTag : row.badTag) : 'Washing...';
      const tagBg = showResult ? (isMatch ? c.good : c.bad) : c.raised;
      const tagInk = showResult ? inkOn(c, tagBg) : c.label;
      pill(ctx, c, tagText, panel.x + 228, rowCy + 20, {
        align: 'left',
        size: 24,
        bg: tagBg,
        ink: tagInk,
      });
    }
  }

  _drawHeaterCard(ctx, c, pal) {
    const card = { x: 464, y: 94, w: 202, h: 106 };
    const tempVal = this._displayTemp();
    const coolFrac = clamp01((40 - tempVal) / 10);
    const accentCol = mix(pal.warm, c.good, coolFrac);
    drawCard(ctx, c, card.x, card.y, card.w, card.h, 1, { accent: accentCol });

    ctx.font = font(c, 700, 25, true);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Heater', card.x + card.w / 2, card.y + 22);

    ctx.font = font(c, 800, 34, true);
    ctx.fillStyle = c.label;
    ctx.fillText(`${Math.round(tempVal)} \u00b0C`, card.x + card.w / 2, card.y + 56);

    // Mini heater bar
    const bx = card.x + 20;
    const by = card.y + 82;
    const bw = card.w - 40;
    cushionBody(ctx, bx, by, bw, 14, 7, c.track, { lw: 2, hi: false });
    const frac = clamp01((tempVal - 20) / 30);
    cushionBody(ctx, bx + 2, by + 2, Math.max(12, (bw - 4) * frac), 10, 5, accentCol, { lw: 1.5 });
  }

  _drawEnergyCard(ctx, c, pal) {
    const card = { x: 464, y: 208, w: 202, h: 108 };
    const tempVal = this._displayTemp();
    const units = this._energyUnits(tempVal);
    const frac = clamp01((tempVal - 20) / 20); // 40 C -> 1.0 (20 units), 30 C -> 0.5 (10 units)
    const barCol = mix(c.good, pal.warm, clamp01((frac - 0.5) / 0.5));

    drawCard(ctx, c, card.x, card.y, card.w, card.h, 1, { accent: barCol });

    ctx.font = font(c, 700, 25, true);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Heater energy', card.x + card.w / 2, card.y + 22);

    // Energy fill bar
    const bx = card.x + 20;
    const by = card.y + 44;
    const bw = card.w - 40;
    const bh = 22;
    cushionBody(ctx, bx, by, bw, bh, 11, c.track, { lw: 2.2, hi: false });
    cushionBody(ctx, bx + 3, by + 3, Math.max(14, (bw - 6) * frac), bh - 6, 8, barCol, { lw: 1.6 });

    ctx.font = font(c, 800, 26, true);
    ctx.fillStyle = c.label;
    ctx.fillText(`${units} / 20 units`, card.x + card.w / 2, card.y + 88);
  }

  _drawFruitNoteCard(ctx, c, pal, focused) {
    const card = { x: 464, y: 324, w: 202, h: 114 };
    const berryCol = mix(c.s6, c.s1, 0.42);
    drawCard(ctx, c, card.x, card.y, card.w, card.h, focused ? 1 : 0.78, {
      accent: focused ? berryCol : undefined,
    });

    ctx.font = font(c, 700, 25, true);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Fruit juice', card.x + card.w / 2, card.y + 20);

    // Three dimmed miniature enzyme pockets on left
    ctx.save();
    ctx.globalAlpha *= focused ? 0.55 : 0.42;
    const kinds = ['protease', 'amylase', 'lipase'];
    for (let i = 0; i < 3; i++) {
      drawCatalyticEnzyme(ctx, card.x + 42 + i * 26, card.y + 54, 26, {
        kind: kinds[i],
        workT: 0,
        unfoldT: 0,
        showSubstrate: false,
      }, c);
    }
    ctx.restore();

    // Berry fruit-juice drop approaching and bouncing off all 3 pockets on Beat 1
    let dropX = card.x + 158;
    let dropY = card.y + 54;
    if (focused) {
      const u = clamp01(this._animT / FRUIT_DUR);
      const bounce = Math.abs(Math.sin(u * Math.PI * 2));
      dropX = lerp(card.x + 162, card.x + 116, bounce);
      dropY = card.y + 54 - Math.sin(u * Math.PI * 2) * 7;
    }
    cushionDisc(ctx, dropX, dropY, 14, berryCol, { lw: 2.2 });

    // Bottom concise pill
    const pillBg = focused ? berryCol : c.raised;
    pill(ctx, c, 'No fit \u00b7 soap', card.x + card.w / 2, card.y + 92, {
      align: 'center',
      size: 24,
      bg: pillBg,
      ink: focused ? inkOn(c, pillBg) : c.label,
    });
  }
}
