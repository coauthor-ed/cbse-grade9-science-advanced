// PondDropScene.js - L03 blk-l03-s02 (poe-predict setup):
// Live unstained pond drop at 400× using SpecimenKit.drawPondProtozoa + OpticsKit.drawScaleField.
// Three genuinely faint translucent single-celled protists drift smoothly with fluttering cilia
// past pale pond weed strands. Setup mount: zero spoiler, zero controls, zero "animals" or "contrast".
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  alpha, mix, inkOn, rr, pill, font, mulberry32,
} from 'simulations/base/kit/SimLook.js';
import { drawLabBackdrop, drawScaleField } from '../shared/OpticsKit.js';
import { drawPondProtozoa, cheekFieldBg } from '../shared/SpecimenKit.js';

const TAU = Math.PI * 2;
const CX = 340, CY = 264, FIELD_R = 176;
const MAP_1 = [[{ idx: 0, dwellMs: null }]];

// Deterministic translucent pond weed strands anchored cleanly around the periphery and upper-left
const WEED_STRANDS = [
  { w: 7, a: 0.30, pts: [[-150, -108], [-98, -74], [-58, -118], [-22, -162]] },
  { w: 5.5, a: 0.24, pts: [[-160, 44], [-104, 18], [-72, 74], [-96, 146]] },
  { w: 6, a: 0.22, pts: [[84, -148], [116, -86], [148, -32], [164, 34]] },
  { w: 5, a: 0.20, pts: [[42, 148], [88, 102], [134, 90], [166, 60]] },
];

export class PondDropScene extends SimScene {
  static WIDTH = 680;
  static HEIGHT = 520;
  static BEAT_STEP_MAP = MAP_1;
  static BEAT_MAPS = { 1: MAP_1, [Number.MAX_SAFE_INTEGER]: MAP_1 };
  static NOTE_STAGE = -1;
  static CONTINUOUS = true; // live swimming protists IS the content
  static CONTROLS = [];
  static ARIA_LABEL = 'Live pond water drop at 400× without stain: three faint translucent single-celled protists swim smoothly with fluttering cilia past pale weed strands.';

  constructor(container, config) {
    super(container, config);
    const rnd = mulberry32(307);
    this._specks = Array.from({ length: 10 }, () => ({
      x: (rnd() - 0.5) * 2 * (FIELD_R - 36),
      y: (rnd() - 0.5) * 2 * (FIELD_R - 36),
      r: 1.4 + rnd() * 1.6,
      a: 0.08 + rnd() * 0.08,
      ph: rnd() * TAU,
    }));
  }

  noteRows() { return []; }

  narrParts() {
    return {
      protists: [CX - 118, CY - 96, 236, 196],
      weed: [CX - 156, CY - 156, 148, 128],
    };
  }

  enter() {}
  update() {}
  busy() { return true; }

  testState() {
    return {
      stage: this.stage,
      n: 3,
      tag: '400×',
      moving: true,
      faint: true,
      stain: false,
      glow: false,
    };
  }

  _drawWeed(g, c) {
    const weedCol = mix(c.s3, c.water, 0.48);
    g.save();
    g.lineCap = 'round';
    g.lineJoin = 'round';
    for (const st of WEED_STRANDS) {
      const p = st.pts;
      g.beginPath();
      g.moveTo(CX + p[0][0], CY + p[0][1]);
      for (let i = 1; i < p.length - 1; i++) {
        const mx = (p[i][0] + p[i + 1][0]) * 0.5;
        const my = (p[i][1] + p[i + 1][1]) * 0.5;
        g.quadraticCurveTo(CX + p[i][0], CY + p[i][1], CX + mx, CY + my);
      }
      const last = p[p.length - 1];
      g.lineTo(CX + last[0], CY + last[1]);
      g.strokeStyle = alpha(weedCol, st.a);
      g.lineWidth = st.w;
      g.stroke();

      // Delicate side shoot at the same faint opacity
      g.beginPath();
      g.moveTo(CX + p[1][0], CY + p[1][1]);
      g.quadraticCurveTo(CX + p[1][0] + 18, CY + p[1][1] - 12, CX + p[1][0] + 34, CY + p[1][1] - 26);
      g.strokeStyle = alpha(weedCol, st.a * 0.72);
      g.lineWidth = st.w * 0.55;
      g.stroke();
    }
    g.restore();
  }

  _drawSpecks(g, c, fieldInk) {
    const age = this.age;
    for (const sp of this._specks) {
      const sx = sp.x + 8 * Math.sin(age * 0.35 + sp.ph);
      const sy = ((sp.y + age * 4.2 + FIELD_R) % (2 * FIELD_R)) - FIELD_R;
      g.beginPath();
      g.arc(CX + sx, CY + sy, sp.r, 0, TAU);
      g.fillStyle = alpha(fieldInk, sp.a);
      g.fill();
    }
  }

  draw(ctx, c) {
    const fieldBg = mix(cheekFieldBg(c, 'bright', 1.04), c.water, 0.08);
    const fieldInk = inkOn(c, fieldBg);

    drawLabBackdrop(ctx, c, 680, 520, { variant: 'optics', benchY: 470 });

    drawScaleField(ctx, c, CX, CY, FIELD_R, {
      fieldMm: 0.2,
      showScaleBar: false,
      fieldBg,
      drawInside: (g) => {
        this._drawWeed(g, c);
        drawPondProtozoa(g, c, CX, CY, FIELD_R * 0.96, {
          t: this.age,
          mode: 'bright',
          contrast: 0.18,
        });
        this._drawSpecks(g, c, fieldInk);

        // Calibrated 50 µm scale bar matching 400× (200 µm view diameter)
        const barW = FIELD_R * 0.5;
        const bx0 = CX - barW / 2;
        const by = CY + FIELD_R - 46;
        const pillW = barW + 44;
        rr(g, CX - pillW / 2, by - 32, pillW, 46, 10);
        g.fillStyle = alpha(fieldBg, 0.84);
        g.fill();
        g.strokeStyle = alpha(fieldInk, 0.76);
        g.lineWidth = 3;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(bx0, by + 4); g.lineTo(bx0 + barW, by + 4);
        g.moveTo(bx0, by - 2); g.lineTo(bx0, by + 10);
        g.moveTo(bx0 + barW, by - 2); g.lineTo(bx0 + barW, by + 10);
        g.stroke();
        g.font = font(c, 700, 26, true);
        g.fillStyle = alpha(fieldInk, 0.84);
        g.textAlign = 'center';
        g.textBaseline = 'bottom';
        g.fillText('50 µm', CX, by - 4);
      },
    });

    // Clean >= 26 px neutral setup tags (zero spoiler, zero "animals", zero "contrast")
    pill(ctx, c, '400×', 20, 38, { align: 'left', size: 26, bg: c.bgSurface, ink: c.label });
    pill(ctx, c, 'No stain · Live', 660, 38, { align: 'right', size: 26, bg: c.bgSurface, ink: c.label });
    pill(ctx, c, 'Pond drop', CX, 488, { align: 'center', size: 26, bg: c.bgSurface, ink: c.label });
  }
}
