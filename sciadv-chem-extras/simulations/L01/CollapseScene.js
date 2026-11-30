// CollapseScene.js - Rutherford's classical spiral-in prediction vs Bohr's fixed orbits.
// Shared cast: LabBackdrop('field') + BohrAtom (drawBohrAtom, drawPhotonWave) + SpectrumApparatus.wavelengthColor.
// Exposes static WORLDS { rutherford, bohr } for blk-l01-s06 and q-l01-s06.
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  alpha, lighten, darken, rr, font, inkOn, clamp01, inOutSine, drawCard,
} from 'simulations/base/kit/SimLook.js';
import { drawShell } from 'simulations/base/kit/SimAtom.js';
import { drawLabBackdrop, isLightLab } from '../shared/LabBackdrop.js';
import { drawBohrAtom, drawPhotonWave } from '../shared/BohrAtom.js';
import { wavelengthColor } from '../shared/SpectrumApparatus.js';

const W = 680;
const H = 380;
const TAU = Math.PI * 2;

const S_TURN = 0;
const S_SPIRAL = 1;
const S_BOHR = 2;

const LAP_DUR = 0.8;
const SPIRAL_DUR = 1.2;
const MORPH_DUR = 0.7;

const ATOM_RECT = { x: 14, y: 52, w: 356, h: 316 };
const METER_CARD = { x: 404, y: 52, w: 262, h: 316 };
const BAR = { x: 422, y: 110, w: 226, h: 90 };

export class CollapseScene extends SimScene {
  static WIDTH = W;
  static HEIGHT = H;
  static CONTINUOUS = false;
  static NOTE_STAGE = -1;
  static CONTROLS_IN_SIGHT = true;
  static ARIA_LABEL = 'Comparison of Rutherford classical atom and Bohr fixed orbits. In Rutherford mode the turning electron loses energy and spirals into the nucleus while a radiation meter widens into a continuous smear. In Bohr mode four fixed K, L, M, N orbits hold the electron steady with zero radiation.';
  static BEAT_STEP_MAP = [
    [{ idx: S_TURN, dwellMs: null }],
    [{ idx: S_SPIRAL, dwellMs: null }],
    [{ idx: S_BOHR, dwellMs: null }],
  ];
  static CONTROLS = [
    { type: 'button', id: 'run', label: 'Replay' },
  ];
  static WORLDS = {
    rutherford: {
      label: { en: 'Rutherford (classical)' },
      params: { mode: 'rutherford', autoRun: true },
    },
    bohr: {
      label: { en: 'Bohr (fixed orbits)' },
      params: { mode: 'bohr', autoRun: false },
    },
  };

  constructor(container, config) {
    super(container, config);
    this._mode = 'rutherford';
    this._lapT = 1;         // b0: 0..1 smooth single lap showing inward-turning arrows
    this._spiralT = 0;      // b1 / rutherford run: 0..1 spiral into nucleus
    this._spiralling = false;
    this._collapsed = false;
    this._morphT = 1;       // b2: 0..1 transform 1 ring -> 4 K/L/M/N orbits + photon flash
    this._smear = 0;        // 0..1 radiation meter smear width
    this._lastPhotonBox = { x: 230, y: 104, w: 112, h: 72 };
  }

  enter(stage) {
    this._spiralling = false;
    this._collapsed = false;

    if (stage === S_TURN) {
      this._mode = 'rutherford';
      this._lapT = 0;
      this._spiralT = 0;
      this._morphT = 1;
      this._smear = 0.08;
      this.animateFor(1000);
      this.worldChanged?.('rutherford', { mode: 'rutherford', autoRun: true }, 'beat');
    } else if (stage === S_SPIRAL) {
      this._mode = 'rutherford';
      this._lapT = 1;
      this._spiralT = 0;
      this._spiralling = true;
      this._morphT = 1;
      this._smear = 0;
      this.animateFor(1450);
      this.worldChanged?.('rutherford', { mode: 'rutherford', autoRun: true }, 'beat');
    } else {
      // S_BOHR: single ring morphs smoothly into 4 K/L/M/N orbits, meter locks at 0, photon flashes
      this._mode = 'bohr';
      this._lapT = 1;
      this._spiralT = 0;
      this._morphT = 0;
      this._smear = 0;
      this.animateFor(950);
      this.worldChanged?.('bohr', { mode: 'bohr', autoRun: false }, 'beat');
    }
    this.requestUiUpdate?.();
  }

  busy() {
    return this._lapT < 1 || this._spiralling || this._morphT < 1;
  }

  update(d) {
    if (this._lapT < 1) {
      this._lapT = Math.min(1, this._lapT + d / LAP_DUR);
      this._smear = 0.06 + 0.12 * inOutSine(this._lapT);
    }
    if (this._spiralling) {
      this._spiralT = Math.min(1, this._spiralT + d / SPIRAL_DUR);
      this._smear = Math.pow(this._spiralT, 0.8);
      if (this._spiralT >= 1) {
        this._spiralling = false;
        this._collapsed = true;
        this._smear = 1;
        this.requestUiUpdate?.();
      }
    }
    if (this._morphT < 1) {
      this._morphT = Math.min(1, this._morphT + d / MORPH_DUR);
      this._smear = 0;
    }
  }

  _startSpiral() {
    this._mode = 'rutherford';
    this._lapT = 1;
    this._morphT = 1;
    this._spiralT = 0;
    this._smear = 0;
    this._collapsed = false;
    this._spiralling = true;
    this.animateFor(1450);
    this.requestUiUpdate?.();
  }

  _setBohr(animateMorph = true) {
    this._mode = 'bohr';
    this._spiralling = false;
    this._collapsed = false;
    this._spiralT = 0;
    this._lapT = 1;
    this._smear = 0;
    this._morphT = animateMorph ? 0 : 1;
    if (animateMorph) this.animateFor(950);
    this.requestUiUpdate?.();
  }

  worldValues() {
    return { ...super.worldValues(), mode: this._mode };
  }

  applyWorldParams(rest, worldId) {
    const m = String(rest?.mode ?? worldId ?? 'rutherford').toLowerCase();
    if (m === 'bohr') {
      this._setBohr(true);
    } else {
      this._startSpiral();
    }
  }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'run') {
      if (this._mode === 'bohr') {
        this._setBohr(true);
      } else {
        this._startSpiral();
      }
    }
  }

  narrParts() {
    const pb = this._lastPhotonBox;
    return {
      'rutherford-atom': [ATOM_RECT.x - 4, ATOM_RECT.y - 4, ATOM_RECT.w + 8, ATOM_RECT.h + 8],
      'rad-meter': [METER_CARD.x - 4, METER_CARD.y - 4, METER_CARD.w + 8, METER_CARD.h + 8],
      'spiral-path': [ATOM_RECT.x + 12, ATOM_RECT.y + 12, ATOM_RECT.w - 24, ATOM_RECT.h - 24],
      'bohr-orbits': [ATOM_RECT.x - 4, ATOM_RECT.y - 4, ATOM_RECT.w + 8, ATOM_RECT.h + 8],
      'photon-packet': [pb.x - 10, pb.y - 10, pb.w + 20, pb.h + 20],
    };
  }

  _drawInwardArrows(ctx, t, cx, cy, r, curAngle) {
    // Crisp inward-turning acceleration arrows around the single Rutherford ring
    const col = t.annot ?? t.accent;
    ctx.save();
    for (let i = 0; i < 3; i++) {
      const a = curAngle - i * 1.15;
      const sx = cx + Math.cos(a) * (r - 8);
      const sy = cy + Math.sin(a) * (r - 8);
      const ex = cx + Math.cos(a) * (r - 40);
      const ey = cy + Math.sin(a) * (r - 40);
      const ux = (ex - sx) / 32;
      const uy = (ey - sy) / 32;
      const nx = -uy;
      const ny = ux;
      const vis = i === 0 ? 0.95 : 0.55;

      ctx.strokeStyle = alpha(col, vis);
      ctx.lineWidth = i === 0 ? 3.5 : 2.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(ex, ey);
      ctx.stroke();

      ctx.fillStyle = alpha(col, vis);
      ctx.beginPath();
      ctx.moveTo(ex, ey);
      ctx.lineTo(ex - ux * 10 + nx * 6, ey - uy * 10 + ny * 6);
      ctx.lineTo(ex - ux * 10 - nx * 6, ey - uy * 10 - ny * 6);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  _drawTopBadge(ctx, t, text, bg) {
    ctx.save();
    ctx.font = font(t, 700, 26, true);
    const bw = Math.min(350, ctx.measureText(text).width + 26);
    const bh = 38;
    const bx = ATOM_RECT.x + Math.round((ATOM_RECT.w - bw) / 2);
    const by = 7;

    rr(ctx, bx, by + 2.5, bw, bh, 11);
    ctx.fillStyle = darken(bg, 0.35);
    ctx.fill();
    rr(ctx, bx, by, bw, bh, 11);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.strokeStyle = darken(bg, 0.3);
    ctx.lineWidth = 2.2;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = inkOn(t, bg);
    ctx.fillText(text, bx + bw / 2, by + bh / 2 + 1);
    ctx.restore();
  }

  _drawRadiationMeter(ctx, t, light) {
    drawCard(ctx, t, METER_CARD.x, METER_CARD.y, METER_CARD.w, METER_CARD.h, 1, {});

    // Card title (28px design -> >= 14px at 354px phone render width)
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = font(t, 700, 28, true);
    ctx.fillStyle = t.label;
    ctx.fillText('Radiation', METER_CARD.x + METER_CARD.w / 2, METER_CARD.y + 32);

    // Dark meter screen housing
    const darkBg = light ? darken(t.label, 0.35) : darken(t.bgDeep, 0.45);
    const rim = darken(t.stroke, 0.2);
    rr(ctx, BAR.x, BAR.y + 3, BAR.w, BAR.h, 10);
    ctx.fillStyle = darken(rim, 0.35);
    ctx.fill();
    rr(ctx, BAR.x, BAR.y, BAR.w, BAR.h, 10);
    ctx.fillStyle = darkBg;
    ctx.fill();
    ctx.strokeStyle = rim;
    ctx.lineWidth = 3;
    ctx.stroke();

    // Inner clipped smear / zero line
    const ix = BAR.x + 6;
    const iy = BAR.y + 6;
    const iw = BAR.w - 12;
    const ih = BAR.h - 12;

    ctx.save();
    rr(ctx, ix, iy, iw, ih, 6);
    ctx.clip();

    // Zero mark on left edge
    ctx.strokeStyle = alpha(t.bgSurface, 0.72);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(ix + 6, iy + 8);
    ctx.lineTo(ix + 6, iy + ih - 8);
    ctx.stroke();

    if (this._mode === 'rutherford' && this._smear > 0.02) {
      const sw = Math.max(8, iw * clamp01(this._smear));
      const grad = ctx.createLinearGradient(ix, 0, ix + iw, 0);
      const stops = [700, 620, 580, 525, 485, 445, 380];
      for (let i = 0; i < stops.length; i++) {
        grad.addColorStop(i / (stops.length - 1), lighten(wavelengthColor(t, stops[i]), 0.1));
      }
      ctx.fillStyle = grad;
      ctx.globalAlpha = this.stage === S_TURN && !this._spiralling && !this._collapsed ? 0.65 : 0.92;
      ctx.fillRect(ix + 4, iy + 8, sw, ih - 16);
      ctx.globalAlpha = 1;
    } else if (this._mode === 'bohr') {
      // Quiet zero indicator inside dark screen
      ctx.font = font(t, 700, 36, true);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = lighten(t.good ?? t.s3, 0.25);
      ctx.fillText('0', ix + iw / 2, iy + ih / 2 + 1);
    }
    ctx.restore();

    // Status pill & readout below meter bar (26px design -> >= 13.5px at 354px phone width)
    const statusY = BAR.y + BAR.h + 38;
    let statusText = 'Turning charge';
    let statusBg = t.bgSurface;
    let subText = 'Loses energy';

    if (this._mode === 'bohr') {
      statusText = 'Meter = 0';
      statusBg = t.good ?? t.s3;
      subText = 'Steady orbit';
    } else if (this._spiralling || this._collapsed) {
      statusText = 'Broad smear';
      statusBg = t.warning ?? t.s8;
      subText = this._collapsed ? 'Atom collapses' : 'Spiralling in';
    }

    ctx.font = font(t, 700, 26, true);
    const pw = Math.min(METER_CARD.w - 16, ctx.measureText(statusText).width + 22);
    const ph = 40;
    const px = METER_CARD.x + Math.round((METER_CARD.w - pw) / 2);
    const py = statusY - ph / 2;

    rr(ctx, px, py + 2.5, pw, ph, 10);
    ctx.fillStyle = darken(statusBg, 0.32);
    ctx.fill();
    rr(ctx, px, py, pw, ph, 10);
    ctx.fillStyle = statusBg;
    ctx.fill();
    ctx.strokeStyle = darken(statusBg, 0.28);
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = statusBg === t.bgSurface ? t.label : inkOn(t, statusBg);
    ctx.fillText(statusText, px + pw / 2, py + ph / 2 + 1);

    ctx.font = font(t, 600, 26, false);
    ctx.fillStyle = t.labelMuted;
    ctx.fillText(subText, METER_CARD.x + METER_CARD.w / 2, statusY + 46);
  }

  draw(ctx, t) {
    const light = isLightLab(t);
    drawLabBackdrop(ctx, W, H, t, { mode: 'field', cx: ATOM_RECT.x + ATOM_RECT.w * 0.5, cy: ATOM_RECT.y + ATOM_RECT.h * 0.5, seed: 23 });

    const isSpiralView = this._mode === 'rutherford' && (this._spiralling || this._collapsed);

    if (this._mode === 'bohr') {
      const m = inOutSine(this._morphT);
      // Smooth transform: 1 ring expands/multiplies into 4 crisp K/L/M/N orbits
      if (m < 0.99) {
        const cx = ATOM_RECT.x + ATOM_RECT.w * 0.5;
        const cy = ATOM_RECT.y + ATOM_RECT.h * 0.5;
        const maxR = Math.min(ATOM_RECT.w, ATOM_RECT.h) * 0.44;
        ctx.save();
        ctx.globalAlpha = 1 - m;
        drawShell(ctx, t, cx, cy, maxR * 0.85, { active: true, line: 3.4 });
        ctx.restore();
      }

      ctx.save();
      ctx.globalAlpha = Math.max(0.25, m);
      const atom = drawBohrAtom(ctx, ATOM_RECT, t, {
        mode: 'bohr',
        maxN: 4,
        shellLabels: 'letter',
        orbitN: 2,
        angle: -0.58,
        labelSize: 27,
      });
      ctx.restore();

      // Sample n=2 <-> 3 jump arrow + brief wavy photon packet beside it
      const r2 = atom.orbitRadii[2];
      const r3 = atom.orbitRadii[3];
      const ja = -0.58;
      const p2 = { x: atom.cx + Math.cos(ja) * r2, y: atom.cy + Math.sin(ja) * r2 };
      const p3 = { x: atom.cx + Math.cos(ja) * r3, y: atom.cy + Math.sin(ja) * r3 };

      // Double-headed radial jump indicator between L (n=2) and M (n=3)
      ctx.save();
      ctx.strokeStyle = alpha(t.s6, 0.85 * m);
      ctx.lineWidth = 3;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(p2.x, p2.y);
      ctx.lineTo(p3.x, p3.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // Wavy photon packet flashing beside the jump and settling cleanly visible
      const flashAlpha = m < 0.3 ? 0 : (0.78 + 0.22 * Math.sin(clamp01((m - 0.3) / 0.7) * Math.PI));
      const phX0 = p3.x + 8;
      const phY0 = p3.y - 6;
      const phX1 = Math.min(METER_CARD.x - 18, phX0 + 66);
      const phY1 = Math.max(66, phY0 - 22);
      drawPhotonWave(ctx, t, phX0, phY0, phX1, phY1, {
        nm: 656.5,
        amp: 6,
        cycles: 3.5,
        phase: m * TAU * 1.4,
        width: 3.4,
        alpha: flashAlpha,
      });
      this._lastPhotonBox = {
        x: Math.min(phX0, phX1) - 8,
        y: Math.min(phY0, phY1) - 10,
        w: Math.abs(phX1 - phX0) + 16,
        h: Math.abs(phY1 - phY0) + 20,
      };

      // Clean "photon" tag slightly left/up above the wavy arrow with generous clearance from Radiation card
      ctx.save();
      ctx.font = font(t, 700, 26, true);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillStyle = t.s6;
      const phW = ctx.measureText('photon').width;
      const phTx = Math.min((phX0 + phX1) / 2 - 4, METER_CARD.x - 22 - phW / 2);
      ctx.fillText('photon', phTx, Math.min(phY0, phY1) - 10);
      ctx.restore();

      this._drawTopBadge(ctx, t, 'Fixed orbits (K–N)', t.good ?? t.s3);
    } else if (isSpiralView) {
      drawBohrAtom(ctx, ATOM_RECT, t, {
        mode: 'spiral',
        spiralT: this._spiralT,
        angle: -0.58,
        labelSize: 27,
      });
      this._drawTopBadge(ctx, t, 'Classical prediction', t.warning ?? t.s8);
    } else {
      // b0: Rutherford single circular orbit + smooth 1-lap motion with inward-turning arrows
      const ang = -0.58 + inOutSine(this._lapT) * TAU;
      const atom = drawBohrAtom(ctx, ATOM_RECT, t, {
        mode: 'bohr',
        maxN: 1,
        shellLabels: 'none',
        orbitN: 1,
        angle: ang,
        labelSize: 27,
      });
      this._drawInwardArrows(ctx, t, atom.cx, atom.cy, atom.orbitRadii[1], ang);
      this._drawTopBadge(ctx, t, 'Rutherford model', t.accent);
    }

    this._drawRadiationMeter(ctx, t, light);
  }

  testState() {
    return {
      stage: this.stage,
      mode: this._mode,
      spiralT: Math.round(this._spiralT * 100) / 100,
      smear: Math.round(this._smear * 100) / 100,
      collapsed: this._collapsed,
      meterZero: this._mode === 'bohr' && this._smear === 0,
    };
  }
}
