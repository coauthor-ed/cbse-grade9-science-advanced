// FrontiersScene.js - L05 blk-l05-s04 (3 beats): digital camera sharing vs super-resolution
// fluorescence (switched dyes in living cells, ~20 nm, no vacuum) & remaining trade-offs.
// Rebuilt on SimScene + OpticsKit (grounded lab bench filling full 680x520 stage, zero tap trap,
// CONTROLS_IN_SIGHT = true, CONTINUOUS = false, >= 28 design px labels everywhere).
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  alpha, mix, lighten, darken, inkOn, clamp01, lerp, inOutSine, rr, pill, font,
} from 'simulations/base/kit/SimLook.js';
import {
  TONES, quillBody, quillDisc, softGlow, drawLabBackdrop, drawCompoundMicroscope,
} from '../shared/OpticsKit.js';

const TAU = Math.PI * 2;
const BENCH_Y = 330;

// Layout boxes (680 x 360 design px, aspect 1.89 so 390 phone stays full-width >= 340 px)
const EYE_BOX = { x: 16, y: 12, w: 196, h: 118 };
const MAIN_BOX = { x: 232, y: 12, w: 432, h: 222 };
const TRADE_BOX = { x: 232, y: 244, w: 432, h: 104 };

const FLOW_DUR = 0.6;
const FLASH_DUR = 0.7;
const TRADE_DUR = 0.5;

const MODES = ['plain', 'digital', 'super-res'];

// Four close fluorophores (2 tight pairs < 0.2 µm) inside the living cell display
const DYE_PTS = [
  { ux: -0.26, uy: -0.18, set: 0 },
  { ux: -0.05, uy: -0.12, set: 1 },
  { ux: 0.14, uy: 0.16, set: 0 },
  { ux: 0.34, uy: 0.22, set: 1 },
];

export class FrontiersScene extends SimScene {
  static WIDTH = 680;
  static HEIGHT = 360;
  static BEAT_STEP_MAP = [
    [{ idx: 0, dwellMs: null }],
    [{ idx: 1, dwellMs: null }],
    [{ idx: 2, dwellMs: null }],
  ];
  static NOTE_STAGE = -1;
  static CONTINUOUS = false;
  static CONTROLS_IN_SIGHT = true;
  static ARIA_LABEL = 'Lab bench with a compound microscope and digital camera feeding classroom screens: ordinary light keeps points closer than 0.2 µm merged even on digital screens, super-resolution flashes switchable fluorescent dyes in turns inside a living cell to pinpoint centres down to 20 nm, and trade-off chips list special dyes, higher cost, and 0.1 nm TEM interiors.';

  static CONTROLS = [
    {
      type: 'segmented',
      id: 'mode',
      label: 'Mode',
      value: 'digital',
      options: [
        { value: 'plain', label: 'Plain' },
        { value: 'digital', label: 'Digital' },
        { value: 'super-res', label: 'Super-res' },
      ],
    },
  ];

  constructor(container, config) {
    super(container, config);
    this._mode = 'digital';
    this._flowT = 1;
    this._flashT = 1;
    this._tradeT = 0;
    this._showTrade = false;
    this._found = false;
  }

  noteRows() { return []; }

  narrParts() {
    return {
      'digital-feed': [MAIN_BOX.x, MAIN_BOX.y, MAIN_BOX.w, MAIN_BOX.h],
      'light-blur': [EYE_BOX.x, EYE_BOX.y, EYE_BOX.w, EYE_BOX.h],
      'switch-dyes': [MAIN_BOX.x, MAIN_BOX.y, MAIN_BOX.w, MAIN_BOX.h],
      'tradeoff-panel': [TRADE_BOX.x, TRADE_BOX.y, TRADE_BOX.w, TRADE_BOX.h],
    };
  }

  enter(stage) {
    if (stage === 0) {
      this._mode = 'digital';
      this._flowT = 0;
      this._flashT = 1;
      this._showTrade = false;
      this._tradeT = 0;
      this.animateFor(900);
    } else if (stage === 1) {
      this._mode = 'super-res';
      this._flowT = 1;
      this._flashT = 0;
      this._showTrade = false;
      this._tradeT = 0;
      this.animateFor(1000);
    } else {
      this._mode = 'super-res';
      this._flowT = 1;
      this._flashT = 1;
      this._showTrade = true;
      this._tradeT = 0;
      this.animateFor(850);
    }
    this.requestUiUpdate?.();
  }

  onControlChange(id, v) {
    if (!this._guard(id)) return;
    if (id !== 'mode') return;
    const next = String(v);
    if (!MODES.includes(next)) return;
    this._mode = next;
    if (next === 'digital') {
      this._flowT = 0;
      this._flashT = 1;
      this.animateFor(900);
    } else if (next === 'super-res') {
      this._flowT = 1;
      this._flashT = 0;
      if (!this._found) {
        this._found = true;
        this.celebrate(MAIN_BOX.x + MAIN_BOX.w * 0.56, MAIN_BOX.y + MAIN_BOX.h * 0.48, 20);
      }
      this.animateFor(1000);
    } else {
      this._flowT = 0;
      this._flashT = 1;
      this.animateFor(600);
    }
    this.requestUiUpdate?.();
  }

  getControlValue(id) {
    if (id === 'mode') return this._mode;
    return super.getControlValue(id);
  }

  update(d) {
    if (this._mode === 'digital' && this._flowT < 1) {
      this._flowT = Math.min(1, this._flowT + d / FLOW_DUR);
    }
    if (this._mode === 'super-res' && this._flashT < 1) {
      this._flashT = Math.min(1, this._flashT + d / FLASH_DUR);
    }
    if (this._showTrade && this._tradeT < 1) {
      this._tradeT = Math.min(1, this._tradeT + d / TRADE_DUR);
    }
  }

  busy() {
    return (this._mode === 'digital' && this._flowT < 1)
      || (this._mode === 'super-res' && this._flashT < 1)
      || (this._showTrade && this._tradeT < 1);
  }

  draw(ctx, c) {
    const T = TONES(c);
    drawLabBackdrop(ctx, c, 680, 360, { variant: 'bench', benchY: BENCH_Y, tileWall: true });
    this._drawMicroscopeAndCamera(ctx, c, T);
    this._drawEyepieceBlurCard(ctx, c, T);
    this._drawSignalLink(ctx, c, T);
    this._drawDisplayWall(ctx, c, T);
    this._drawBottomPanel(ctx, c, T);
  }

  _drawMicroscopeAndCamera(ctx, c, T) {
    const beamP = this._mode === 'digital' ? inOutSine(this._flowT) : 1;
    drawCompoundMicroscope(ctx, c, 118, BENCH_Y, 0.68, {
      activeObj: 2,
      beamProgress: beamP,
      lampOn: true,
    });

    // Mounted digital camera module atop the optical head when in digital or super-res mode
    if (this._mode !== 'plain') {
      const camX = 104, camY = 154, camW = 42, camH = 24;
      quillBody(ctx, camX, camY, camW, camH, 5, T.darkMetal, { lw: 2 });
      quillBody(ctx, camX + 11, camY - 6, 20, 8, 3, T.brass, { lw: 1.5 });
      const ledCol = this._mode === 'super-res' ? T.fluorGlow : c.good;
      quillDisc(ctx, camX + 33, camY + 10, 4, ledCol, { lw: 1.2 });
    }
  }

  _drawMergedBlur(ctx, c, T, cx, cy, r, scale = 1) {
    // Honest ordinary-light diffraction blur: two close sub-0.2 µm dots merged into one fuzzy blob
    const glowCol = T.lampGlow;
    const dx = 11 * scale;
    const br = 24 * scale;
    for (const side of [-1, 1]) {
      const gx = cx + side * dx;
      const grad = ctx.createRadialGradient(gx, cy, 0, gx, cy, br);
      grad.addColorStop(0, alpha(lighten(glowCol, 0.35), 0.92));
      grad.addColorStop(0.52, alpha(glowCol, 0.45));
      grad.addColorStop(1, alpha(glowCol, 0));
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(gx, cy, br, 0, TAU);
      ctx.fill();
    }
    void r;
  }

  _drawEyepieceBlurCard(ctx, c, T) {
    const { x, y, w, h } = EYE_BOX;
    quillBody(ctx, x, y, w, h, 12, c.bgSurface, { lw: 2.2, shade: 0.1 });

    // Circular dark diffraction view
    const cx = x + w / 2;
    const cy = y + 44;
    const r = 32;
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, TAU);
    ctx.fillStyle = T.vacuum;
    ctx.fill();
    ctx.clip();
    this._drawMergedBlur(ctx, c, T, cx, cy, r, 0.78);
    ctx.restore();

    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, TAU);
    ctx.strokeStyle = T.darkMetal;
    ctx.lineWidth = 3;
    ctx.stroke();

    // >= 26 px crisp label under view
    ctx.save();
    ctx.font = font(c, 800, 26);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('< 0.2 µm blur', cx, y + 98);
    ctx.restore();
  }

  _drawSignalLink(ctx, c, T) {
    if (this._mode === 'plain') return;
    const activeCol = this._mode === 'super-res' ? T.fluorGlow : c.s1;
    const x0 = 146, y0 = 166, x1 = MAIN_BOX.x;
    ctx.save();
    ctx.strokeStyle = alpha(activeCol, 0.72);
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.bezierCurveTo(x0 + 32, y0, x1 - 32, 148, x1, 148);
    ctx.stroke();

    // Animated signal pulse travelling from camera to classroom screens during flow tween
    if (this._mode === 'digital') {
      const f = inOutSine(this._flowT);
      const px = lerp(x0, x1, f);
      const py = lerp(y0, 148, f);
      softGlow(ctx, (g) => { g.beginPath(); g.arc(px, py, 6, 0, TAU); }, activeCol, 3);
      quillDisc(ctx, px, py, 6, lighten(activeCol, 0.3), { lw: 1.5 });
    }
    ctx.restore();
  }

  _drawDisplayWall(ctx, c, T) {
    const { x, y, w, h } = MAIN_BOX;
    quillBody(ctx, x, y, w, h, 14, T.darkMetal, { lw: 2.6, shade: 0.18 });

    const pad = 10;
    const ix = x + pad, iy = y + pad, iw = w - pad * 2, ih = h - pad * 2;
    const mode = this._mode;

    ctx.save();
    rr(ctx, ix, iy, iw, ih, 8);
    ctx.fillStyle = mode === 'plain' ? darken(T.darkMetal, 0.28) : T.vacuum;
    ctx.fill();
    ctx.clip();

    if (mode === 'plain') {
      ctx.font = font(c, 800, 30);
      ctx.fillStyle = alpha(inkOn(c, darken(T.darkMetal, 0.28)), 0.85);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('Screens off', ix + iw / 2, iy + ih * 0.4);
      ctx.font = font(c, 700, 28);
      ctx.fillText('Eyepiece only', ix + iw / 2, iy + ih * 0.62);
      ctx.restore();
      return;
    }

    if (mode === 'digital') {
      const lit = inOutSine(this._flowT);
      // Main classroom screen (top) + 2 synced mini student screens (bottom)
      const big = { x: ix + 8, y: iy + 8, w: iw - 16, h: 118 };
      const miniW = (iw - 24) / 2;
      const minis = [
        { x: ix + 8, y: iy + 134, w: miniW, h: 60 },
        { x: ix + 16 + miniW, y: iy + 134, w: miniW, h: 60 },
      ];

      // Big live classroom view
      rr(ctx, big.x, big.y, big.w, big.h, 8);
      ctx.fillStyle = mix(T.vacuum, lighten(T.vacuum, 0.14), lit);
      ctx.fill();
      ctx.strokeStyle = alpha(c.s1, 0.8 * lit);
      ctx.lineWidth = 2.4;
      ctx.stroke();

      // Schematic living cell contour inside live feed + honestly blurred sub-0.2 µm dots
      ctx.save();
      ctx.globalAlpha = lit;
      const cellCx = big.x + big.w * 0.33;
      const cellCy = big.y + big.h * 0.52;
      ctx.beginPath();
      ctx.ellipse(cellCx, cellCy, 72, 42, -0.1, 0, TAU);
      ctx.fillStyle = alpha(T.glass, 0.14);
      ctx.fill();
      ctx.strokeStyle = alpha(T.glass, 0.65);
      ctx.lineWidth = 2.4;
      ctx.stroke();
      this._drawMergedBlur(ctx, c, T, cellCx, cellCy, 30, 0.88);

      // Right-hand honest digital readout inside big screen (>= 26 px)
      const tx = big.x + big.w * 0.74;
      const liveBg = c.good;
      pill(ctx, c, 'Live feed', tx, big.y + 38, { align: 'center', size: 26, bg: liveBg, ink: inkOn(c, liveBg) });
      ctx.font = font(c, 800, 26);
      ctx.fillStyle = inkOn(c, T.vacuum);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('Still blurred', tx, big.y + 88);
      ctx.restore();

      // Two synced classroom screens showing the exact same honest merged blur
      for (let i = 0; i < minis.length; i++) {
        const m = minis[i];
        const mLit = clamp01((lit - 0.15 * (i + 1)) / 0.7);
        rr(ctx, m.x, m.y, m.w, m.h, 7);
        ctx.fillStyle = mix(T.vacuum, lighten(T.vacuum, 0.12), mLit);
        ctx.fill();
        ctx.strokeStyle = alpha(c.s1, 0.7 * mLit);
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.save();
        ctx.globalAlpha = mLit;
        this._drawMergedBlur(ctx, c, T, m.x + 34, m.y + m.h * 0.5, 16, 0.46);
        ctx.font = font(c, 700, 26);
        ctx.fillStyle = inkOn(c, T.vacuum);
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(`Desk ${i + 2}`, m.x + 70, m.y + m.h * 0.5);
        ctx.restore();
      }
      ctx.restore();
      return;
    }

    // Super-resolution fluorescence inside a living cell (no vacuum!)
    const f = clamp01(this._flashT);
    const phaseA = f < 0.42 ? Math.sin((f / 0.42) * Math.PI) : 0;
    const phaseB = f >= 0.36 && f < 0.78 ? Math.sin(((f - 0.36) / 0.42) * Math.PI) : 0;
    const resolved = clamp01((f - 0.68) / 0.32);

    const cellCx = ix + iw * 0.5;
    const cellCy = iy + ih * 0.53;
    const rx = iw * 0.39;
    const ry = ih * 0.28;

    // Living cell faint membrane whisper on jet-dark fluorescence field
    ctx.beginPath();
    ctx.ellipse(cellCx, cellCy, rx, ry, -0.06, 0, TAU);
    ctx.fillStyle = alpha(T.fluorGlow, 0.08);
    ctx.fill();
    ctx.strokeStyle = alpha(T.fluorGlow, 0.48);
    ctx.lineWidth = 2.4;
    ctx.stroke();

    // Top banner inside dark display (>= 26 px)
    const phaseLabel = f < 0.4
      ? 'Flash dyes A'
      : f < 0.76
        ? 'Flash dyes B'
        : 'Living cell · ~20 nm';
    const topBg = f < 0.76 ? c.s2 : T.fluorGlow;
    pill(ctx, c, phaseLabel, ix + iw / 2, iy + 24, {
      align: 'center',
      size: 26,
      bg: topBg,
      ink: inkOn(c, topBg),
    });

    // Draw each switchable dye marker
    for (const pt of DYE_PTS) {
      const px = cellCx + pt.ux * rx * 1.65;
      const py = cellCy + pt.uy * ry * 1.45;
      const col = pt.set === 0 ? T.fluorHi : T.lampGlow;
      const flash = pt.set === 0 ? phaseA : phaseB;

      // Active diffraction flash when this subset switches ON
      if (flash > 0.04) {
        const fr = lerp(18, 34, flash);
        const grad = ctx.createRadialGradient(px, py, 0, px, py, fr);
        grad.addColorStop(0, alpha(lighten(col, 0.45), 0.95 * flash));
        grad.addColorStop(0.45, alpha(col, 0.52 * flash));
        grad.addColorStop(1, alpha(col, 0));
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(px, py, fr, 0, TAU);
        ctx.fill();

        // Pinpoint crosshair snapping to the centre of the single glowing dye
        ctx.strokeStyle = alpha(lighten(col, 0.6), 0.9 * flash);
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(px - 12, py); ctx.lineTo(px + 12, py);
        ctx.moveTo(px, py - 12); ctx.lineTo(px, py + 12);
        ctx.stroke();
      }

      // Pinpointed resolved point stays crisp once located
      const seen = pt.set === 0 ? clamp01((f - 0.16) / 0.2) : clamp01((f - 0.54) / 0.2);
      const dotA = Math.max(seen, resolved);
      if (dotA > 0.05) {
        const dotR = lerp(8, 6.5, resolved);
        softGlow(ctx, (g) => { g.beginPath(); g.arc(px, py, dotR, 0, TAU); }, col, 2.2);
        quillDisc(ctx, px, py, dotR, lighten(col, 0.22), { lw: 1.6 });
        // Crisp pinpoint ring
        ctx.beginPath();
        ctx.arc(px, py, dotR + 4.5, 0, TAU);
        ctx.strokeStyle = alpha(lighten(col, 0.5), 0.72 * dotA);
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }
    }

    // Bottom crisp status inside fluorescence display
    if (resolved > 0.25) {
      ctx.save();
      ctx.globalAlpha = resolved;
      ctx.font = font(c, 800, 26);
      ctx.fillStyle = inkOn(c, T.vacuum);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('Centres split · Live', ix + iw / 2, iy + ih - 18);
      ctx.restore();
    }

    ctx.restore();
  }

  _drawBottomPanel(ctx, c, T) {
    const { x, y, w, h } = TRADE_BOX;
    quillBody(ctx, x, y, w, h, 12, c.bgSurface, { lw: 2.2, shade: 0.1 });

    if (!this._showTrade) {
      const headline = this._mode === 'plain'
        ? 'Plain light · 0.2 µm'
        : this._mode === 'digital'
          ? 'Camera shares view'
          : 'Switched dyes · ~20 nm';
      const sub = this._mode === 'super-res'
        ? 'Living cell · No vacuum'
        : '0.2 µm blur stays';
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = font(c, 800, 28);
      ctx.fillStyle = c.label;
      ctx.fillText(headline, x + w / 2, y + 34);
      ctx.font = font(c, 700, 26);
      ctx.fillStyle = c.labelMuted;
      ctx.fillText(sub, x + w / 2, y + 74);
      ctx.restore();
      return;
    }

    // Beat 2: three compact trade-off chips animate smoothly in (0.5 s stagger)
    const chips = [
      { label: 'Special dyes', bg: c.s5, x: x + 110, y: y + 32 },
      { label: 'Higher cost', bg: c.s2, x: x + 322, y: y + 32 },
      { label: '0.1 nm → TEM', bg: c.warning, x: x + w / 2, y: y + 76 },
    ];
    for (let i = 0; i < chips.length; i++) {
      const ch = chips[i];
      const p = inOutSine(clamp01((this._tradeT - i * 0.14) / 0.72));
      if (p <= 0.02) continue;
      ctx.save();
      ctx.globalAlpha = p;
      const dy = (1 - p) * 10;
      pill(ctx, c, ch.label, ch.x, ch.y + dy, {
        align: 'center',
        size: 26,
        bg: ch.bg,
        ink: inkOn(c, ch.bg),
      });
      ctx.restore();
    }
    void T;
  }

  testState() {
    return {
      stage: this.stage,
      mode: this._mode,
      flowT: Number(this._flowT.toFixed(2)),
      flashT: Number(this._flashT.toFixed(2)),
      showTrade: this._showTrade,
      tradeT: Number(this._tradeT.toFixed(2)),
      digitalSharpens: false,
      resolvedNm: this._mode === 'super-res' && this._flashT >= 0.99 ? 20 : 200,
    };
  }
}
