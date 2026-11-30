// InsulinSupplyScene.js - L05 blk-l05-s01 (3 beats):
// B0: Clean Quill clinical bench showing baseline patient count (20k) & filling yearly vial stack.
// B1: Dial sweeps 20k -> 80k; fixed pig/cattle organ pool caps treated bar at 20k as waiting queue climbs to 60k.
// B2: Supply meters dim while side-by-side pig vs human insulin peptide chains slide into hero stage
//     with the differing amino-acid bead pulsing gently.
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  W, alpha, mix, darken, lighten, inkOn, pill, drawBackdrop, drawFloor, drawCard, drawShadow,
  clamp01, lerp, inOutSine, outBack, rr, font,
} from 'simulations/base/kit/SimLook.js';
import {
  TAU, bioPalette, cushionBody, cushionDisc, cushionPath, focusGlow, drawBiotechPerson,
} from '../shared/index.js';

const H = 440;
const FLOOR_Y = 392;
const CAP_K = 20;
const VIALS_PER_YR = 12;

const BEAT_3 = [
  [{ idx: 0, dwellMs: null }], // B0: Baseline 20k patients & filling yearly vials
  [{ idx: 1, dwellMs: null }], // B1: Sweep 20k -> 80k; fixed organ pool caps treated, queue climbs
  [{ idx: 2, dwellMs: null }], // B2: Pig vs human insulin peptide chains slide in, differing bead pulses
];
const BEAT_1 = [[{ idx: 0, dwellMs: null }]];

function supplyMetrics(patientsK) {
  const p = Math.max(10, Math.min(100, Number.isFinite(Number(patientsK)) ? Number(patientsK) : 20));
  const treatedK = Math.min(p, CAP_K);
  const waitingK = Math.max(0, p - CAP_K);
  const vialsNeededK = Math.round(p * VIALS_PER_YR);
  const vialsSuppliedK = Math.round(treatedK * VIALS_PER_YR);
  return { patientsK: p, treatedK, waitingK, vialsNeededK, vialsSuppliedK, capK: CAP_K };
}

function reducedMotion() {
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export class InsulinSupplyScene extends SimScene {
  static WIDTH = W;
  static HEIGHT = H;
  static VISUAL_PROFILE = 'rich';
  static SETTING = 'lab';
  static CONTINUOUS = false;
  static CONTROLS_IN_SIGHT = true;
  static NOTE_STAGE = -1;
  static BEAT_STEP_MAP = BEAT_3;
  static BEAT_MAPS = {
    3: BEAT_3,
    1: BEAT_1,
    [Number.MAX_SAFE_INTEGER]: BEAT_1,
  };
  static ARIA_LABEL = 'Clinical insulin supply bench showing daily patient vial demand, a fixed pig and cattle pancreas ceiling capping treated patients while a waiting queue climbs, and side-by-side pig and human insulin chains with one differing amino acid.';

  static CONTROLS = [
    { type: 'slider', id: 'patients', label: 'Patients (k)', min: 10, max: 100, step: 5, value: 20 },
  ];

  constructor(container, config) {
    super(container, config);
    this._patients = 20;
    this._fromPatients = 20;
    this._targetPatients = 20;
    this._vialFillT = 1;
    this._molT = 0;
    this._animElapsed = 0;
    this._animDur = 0;
    this._animKind = 'none';
  }

  noteRows() { return []; }

  narrParts() {
    return {
      'patients': [20, 66, 260, 326],
      'vials': [296, 66, 364, 326],
      'organs': [20, 66, 250, 326],
      'queue': [286, 66, 374, 326],
      'pigMol': [20, 126, 640, 146],
      'humanMol': [20, 278, 640, 146],
    };
  }

  _startAnim(kind, durSec) {
    this._animKind = kind;
    this._animDur = Math.max(0.01, durSec);
    this._animElapsed = 0;
    if (reducedMotion()) {
      this._animElapsed = this._animDur;
      if (kind === 'vials') this._vialFillT = 1;
      if (kind === 'sweep') this._patients = this._targetPatients;
      if (kind === 'molecules') this._molT = 1;
    } else {
      this.animateFor(this._animDur * 1000 + 300);
    }
  }

  enter(stage) {
    if (stage === 0) {
      this._patients = 20;
      this._fromPatients = 20;
      this._targetPatients = 20;
      this._vialFillT = 0;
      this._molT = 0;
      this._startAnim('vials', 1.7);
    } else if (stage === 1) {
      this._fromPatients = 20;
      this._patients = 20;
      this._targetPatients = 80;
      this._vialFillT = 1;
      this._molT = 0;
      this._startAnim('sweep', 2.0);
    } else {
      this._fromPatients = 80;
      this._patients = 80;
      this._targetPatients = 80;
      this._vialFillT = 1;
      this._molT = 0;
      this._startAnim('molecules', 2.0);
    }
    this.requestUiUpdate?.();
  }

  update(dt) {
    if (this._animElapsed < this._animDur) {
      this._animElapsed = Math.min(this._animDur, this._animElapsed + dt);
      const u = clamp01(this._animElapsed / Math.max(0.01, this._animDur));
      if (this._animKind === 'vials') {
        this._vialFillT = u;
      } else if (this._animKind === 'sweep') {
        this._patients = lerp(this._fromPatients, this._targetPatients, inOutSine(u));
      } else if (this._animKind === 'molecules') {
        this._molT = u;
      }
      if (this._animElapsed >= this._animDur) {
        if (this._animKind === 'vials') this._vialFillT = 1;
        if (this._animKind === 'sweep') this._patients = this._targetPatients;
        if (this._animKind === 'molecules') this._molT = 1;
        this.requestUiUpdate?.();
      }
    }
  }

  busy() {
    return this._animElapsed < this._animDur;
  }

  getControlValue(id) {
    if (id === 'patients') return Math.round(this._targetPatients);
    return super.getControlValue(id);
  }

  onControlChange(id, v) {
    if (!this._guard(id)) return;
    if (id === 'patients') {
      const next = Math.max(10, Math.min(100, Math.round(Number(v) || 20)));
      this._fromPatients = next;
      this._targetPatients = next;
      this._patients = next;
      this._animElapsed = this._animDur;
      if (this.stage === 0) this._vialFillT = 1;
      if (this.stage === 2) this._molT = 1;
      this.animateFor(180);
      this.requestUiUpdate?.();
    }
  }

  testState() {
    const m = supplyMetrics(Math.round(this._patients));
    return {
      stage: this.stage,
      ...m,
      vialFillT: Number(this._vialFillT.toFixed(2)),
      molT: Number(this._molT.toFixed(2)),
    };
  }

  // ---- Drawing ---------------------------------------------------------------

  draw(ctx, c) {
    const pal = bioPalette(c);
    const m = supplyMetrics(this._patients);
    drawBackdrop(ctx, c, 'lab', { t: 0 });
    drawFloor(ctx, c, FLOOR_Y);

    if (this.stage === 0) {
      this._drawHeader(ctx, c, 'Daily lifelong insulin', `${Math.round(m.patientsK)}k patients`, c.s1);
      this._drawBaselineBench(ctx, c, pal, m);
    } else if (this.stage === 1) {
      const over = m.waitingK > 0;
      this._drawHeader(ctx, c, 'Animal pancreas ceiling', `${Math.round(m.patientsK)}k patients`, over ? c.bad : c.good);
      this._drawCeilingBench(ctx, c, pal, m);
    } else {
      this._drawHeader(ctx, c, 'Pig vs human insulin', '1 amino acid differs', c.s8);
      this._drawMoleculeStage(ctx, c, pal, m);
    }
  }

  _drawHeader(ctx, c, title, badgeText, badgeBg) {
    pill(ctx, c, title, 20, 30, {
      align: 'left', size: 25, bg: c.bgSurface, ink: c.label, rim: c.stroke,
    });
    pill(ctx, c, badgeText, W - 20, 30, {
      align: 'right', size: 25, bg: badgeBg, ink: inkOn(c, badgeBg),
    });
  }

  _drawVial(ctx, x, y, w, h, fillFrac, col, c) {
    const capH = h * 0.16;
    const neckW = w * 0.56;
    const neckH = h * 0.12;
    const bodyY = y + capH + neckH;
    const bodyH = h - capH - neckH;
    const glassCol = mix(c.glass, c.bgSurface, 0.45);
    const rimCol = darken(c.water, 0.36);

    // Metallic crimped cap
    cushionBody(ctx, x + (w - neckW) / 2 - 2, y, neckW + 4, capH, 4, mix(c.waste, c.glass, 0.4), { lw: 1.8 });
    // Neck
    cushionBody(ctx, x + (w - neckW) / 2, y + capH - 1, neckW, neckH + 3, 3, glassCol, { lw: 1.8, rimCol });
    // Main glass body
    cushionBody(ctx, x, bodyY, w, bodyH, 8, glassCol, { lw: 2.2, shade: 0.1, rimCol });

    // Rising insulin liquid fill
    const f = clamp01(fillFrac);
    if (f > 0.02) {
      const pad = 3.5;
      const maxLh = bodyH - pad * 2 - 3;
      const lh = Math.max(4, maxLh * f);
      const ly = bodyY + bodyH - pad - lh;
      cushionBody(ctx, x + pad, ly, w - pad * 2, lh, 5, col, { lw: 1.6, shade: 0.16, hiAlpha: 0.65 });
    }
    // Crisp specular glass highlight stripe
    ctx.fillStyle = alpha(lighten(c.glass, 0.7), 0.72);
    rr(ctx, x + 5, bodyY + 5, Math.max(3, w * 0.14), bodyH - 12, 2);
    ctx.fill();
  }

  _drawBaselineBench(ctx, c, pal, m) {
    // Left card: patient figure + yearly demand count ('patients')
    const pCard = { x: 20, y: 66, w: 260, h: 326 };
    drawShadow(ctx, c, pCard.x + pCard.w / 2, FLOOR_Y + 6, 118, 9, 0.7);
    drawCard(ctx, c, pCard.x, pCard.y, pCard.w, pCard.h, 1, { r: 16 });

    drawBiotechPerson(ctx, pCard.x + 84, pCard.y + 244, 152, {
      role: 'student', pose: 'stand', facing: 1, mood: 'calm',
    }, c);

    // Count readout beside figure
    ctx.save();
    ctx.fillStyle = c.s1;
    ctx.font = font(c, 800, 44, true);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${Math.round(m.patientsK)}k`, pCard.x + 194, pCard.y + 132);
    ctx.fillStyle = c.label;
    ctx.font = font(c, 700, 25, false);
    ctx.fillText('patients', pCard.x + 194, pCard.y + 174);
    ctx.restore();

    const pPillBg = m.waitingK > 0 ? c.bad : c.s1;
    pill(ctx, c, m.waitingK > 0 ? `Over ${CAP_K}k cap` : 'Daily for life', pCard.x + pCard.w / 2, pCard.y + 290, {
      align: 'center', size: 25, bg: pPillBg, ink: inkOn(c, pPillBg),
    });

    // Right card: clinical tray with 12 yearly glass insulin vials filling in sequence ('vials')
    const vCard = { x: 296, y: 66, w: 364, h: 326 };
    drawShadow(ctx, c, vCard.x + vCard.w / 2, FLOOR_Y + 6, 166, 9, 0.7);
    drawCard(ctx, c, vCard.x, vCard.y, vCard.w, vCard.h, 1, { r: 16 });

    // Shelf tray bars behind two rows of 6 vials (12 months = 1 year)
    const shelfCol = mix(c.s4, c.bgSurface, pal.day ? 0.56 : 0.72);
    cushionBody(ctx, vCard.x + 18, vCard.y + 132, vCard.w - 36, 14, 5, shelfCol, { lw: 1.8 });
    cushionBody(ctx, vCard.x + 18, vCard.y + 246, vCard.w - 36, 14, 5, shelfCol, { lw: 1.8 });

    const totalVials = 12;
    const cols = 6;
    const vw = 38;
    const vh = 78;
    const startX = vCard.x + 34;
    const gapX = 52;
    const filledCount = Math.max(1, Math.round(totalVials * this._vialFillT));
    for (let i = 0; i < totalVials; i++) {
      const row = Math.floor(i / cols);
      const colIdx = i % cols;
      const vx = startX + colIdx * gapX;
      const vy = row === 0 ? vCard.y + 58 : vCard.y + 172;
      const slotStart = i / totalVials;
      const slotProg = clamp01((this._vialFillT - slotStart * 0.78) / 0.24);
      const scale = 0.78 + 0.22 * outBack(slotProg, 0.9);
      const liqCol = i % 2 === 0 ? c.s3 : c.s7;
      ctx.save();
      ctx.translate(vx + vw / 2, vy + vh);
      ctx.scale(scale, scale);
      this._drawVial(ctx, -vw / 2, -vh, vw, vh, slotProg * 0.82, liqCol, c);
      ctx.restore();
    }

    const vialsText = `${Math.round(m.vialsNeededK * Math.max(0.08, this._vialFillT))}k vials / yr`;
    pill(ctx, c, vialsText, vCard.x + vCard.w / 2, vCard.y + 290, {
      align: 'center', size: 25, bg: c.s3, ink: inkOn(c, c.s3),
    });
    void filledCount;
  }

  _drawPancreasGland(ctx, cx, cy, scale, col, c) {
    // Lobed anatomical pancreas gland silhouette (head -> body -> tapered tail + pale duct)
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);
    const glandPath = () => {
      ctx.beginPath();
      ctx.moveTo(-42, 6);
      ctx.bezierCurveTo(-44, -14, -22, -22, -4, -16);
      ctx.bezierCurveTo(14, -12, 30, -8, 44, -2);
      ctx.quadraticCurveTo(50, 2, 42, 8);
      ctx.bezierCurveTo(26, 14, 10, 16, -6, 18);
      ctx.bezierCurveTo(-24, 22, -42, 20, -42, 6);
      ctx.closePath();
    };
    cushionPath(ctx, glandPath, { x: -46, y: -22, w: 96, h: 44 }, col, { lw: 2.2, shade: 0.18 });
    // Subtle central pancreatic duct line
    ctx.beginPath();
    ctx.moveTo(-28, 4);
    ctx.quadraticCurveTo(2, 0, 34, 1);
    ctx.strokeStyle = alpha(lighten(col, 0.45), 0.78);
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.restore();
    void c;
  }

  _drawCeilingBench(ctx, c, pal, m) {
    // Left card: Fixed animal pancreas pool ('organs') — never grows with demand!
    const oCard = { x: 20, y: 66, w: 250, h: 326 };
    drawShadow(ctx, c, oCard.x + oCard.w / 2, FLOOR_Y + 6, 114, 9, 0.7);
    drawCard(ctx, c, oCard.x, oCard.y, oCard.w, oCard.h, 1, { r: 16 });

    pill(ctx, c, 'Animal organs', oCard.x + oCard.w / 2, oCard.y + 32, {
      align: 'center', size: 25, bg: c.s6, ink: inkOn(c, c.s6),
    });

    // Chilled stainless steel lab tray holding neatly arranged lobed glands
    const trayX = oCard.x + 18;
    const trayY = oCard.y + 66;
    const trayW = oCard.w - 36;
    const trayH = 182;
    cushionBody(ctx, trayX, trayY, trayW, trayH, 14, pal.steel, { lw: 2.4, shade: 0.16 });
    const wellCol = mix(c.water, c.bgSurface, pal.day ? 0.68 : 0.76);
    rr(ctx, trayX + 10, trayY + 10, trayW - 20, trayH - 20, 10);
    ctx.fillStyle = wellCol;
    ctx.fill();
    ctx.strokeStyle = darken(pal.steel, 0.34);
    ctx.lineWidth = 1.8;
    ctx.stroke();

    const glandCol = mix(c.s6, c.s8, 0.32);
    const spots = [
      [trayX + 66, trayY + 48], [trayX + 148, trayY + 52],
      [trayX + 64, trayY + 96], [trayX + 146, trayY + 98],
      [trayX + 68, trayY + 142], [trayX + 148, trayY + 140],
    ];
    for (const [gx, gy] of spots) {
      this._drawPancreasGland(ctx, gx, gy, 0.72, glandCol, c);
    }

    pill(ctx, c, `Fixed: ${CAP_K}k cap`, oCard.x + oCard.w / 2, oCard.y + 290, {
      align: 'center', size: 25, bg: c.bgSurface, ink: c.label, rim: c.stroke,
    });

    // Right card: Treated vs Waiting bars with hard ceiling line ('queue')
    const qCard = { x: 286, y: 66, w: 374, h: 326 };
    drawShadow(ctx, c, qCard.x + qCard.w / 2, FLOOR_Y + 6, 170, 9, 0.7);
    drawCard(ctx, c, qCard.x, qCard.y, qCard.w, qCard.h, 1, { r: 16 });

    const plotBaseY = qCard.y + 258;
    const maxBarH = 186;
    const maxScaleK = 100;
    const capY = plotBaseY - (CAP_K / maxScaleK) * maxBarH;

    // Ground baseline
    ctx.strokeStyle = c.stroke;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(qCard.x + 24, plotBaseY);
    ctx.lineTo(qCard.x + qCard.w - 24, plotBaseY);
    ctx.stroke();

    // Dashed organ ceiling line at 20k
    ctx.save();
    ctx.setLineDash([7, 5]);
    ctx.strokeStyle = c.bad;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(qCard.x + 24, capY);
    ctx.lineTo(qCard.x + qCard.w - 24, capY);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // Treated bar (left)
    const barW = 104;
    const tBarX = qCard.x + 56;
    const tBarH = Math.max(8, (m.treatedK / maxScaleK) * maxBarH);
    cushionBody(ctx, tBarX, plotBaseY - tBarH, barW, tBarH, 10, c.good, { lw: 2.4, shade: 0.18 });
    ctx.save();
    ctx.fillStyle = c.good;
    ctx.font = font(c, 800, 28, true);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(`${Math.round(m.treatedK)}k`, tBarX + barW / 2, plotBaseY - tBarH - 8);
    ctx.fillStyle = c.label;
    ctx.font = font(c, 700, 25, false);
    ctx.textBaseline = 'top';
    ctx.fillText('Treated', tBarX + barW / 2, plotBaseY + 12);
    ctx.restore();

    // Waiting queue bar (right)
    const wBarX = qCard.x + 214;
    const wBarH = (m.waitingK / maxScaleK) * maxBarH;
    if (wBarH > 2) {
      const drawH = Math.max(10, wBarH);
      if (m.waitingK >= 30) {
        focusGlow(ctx, () => { rr(ctx, wBarX, plotBaseY - drawH, barW, drawH, 10); }, c.bad, 5);
      }
      cushionBody(ctx, wBarX, plotBaseY - drawH, barW, drawH, 10, c.bad, { lw: 2.4, shade: 0.18 });
      // Subtle queue-person dots inside waiting bar
      const rows = Math.min(6, Math.floor(drawH / 22));
      const dotCol = alpha(inkOn(c, c.bad), 0.72);
      ctx.fillStyle = dotCol;
      for (let r = 0; r < rows; r++) {
        for (let k = 0; k < 4; k++) {
          ctx.beginPath();
          ctx.arc(wBarX + 20 + k * 21, plotBaseY - 14 - r * 22, 4.5, 0, TAU);
          ctx.fill();
        }
      }
    }
    ctx.save();
    ctx.fillStyle = m.waitingK > 0 ? c.bad : c.labelMuted;
    ctx.font = font(c, 800, 28, true);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(`${Math.round(m.waitingK)}k`, wBarX + barW / 2, plotBaseY - Math.max(10, wBarH) - 8);
    ctx.fillStyle = c.label;
    ctx.font = font(c, 700, 25, false);
    ctx.textBaseline = 'top';
    ctx.fillText('Waiting', wBarX + barW / 2, plotBaseY + 12);
    ctx.restore();

    // Ceiling label pill cleanly placed top-left inside queue card
    pill(ctx, c, `Cap ${CAP_K}k`, qCard.x + 30, qCard.y + 30, {
      align: 'left', size: 25, bg: c.s8, ink: inkOn(c, c.s8),
    });
  }

  _drawPeptideChain(ctx, c, y, xOffset, label, pillBg, beadCols, diffIndex, diffCol, diffPulse, isHuman) {
    const startX = 256 + xOffset;
    const stepX = 44.5;
    const count = 9;
    const pts = [];
    for (let i = 0; i < count; i++) {
      const bx = startX + i * stepX;
      const by = y + Math.sin(i * 0.95 + (isHuman ? 0.15 : 0)) * 12;
      pts.push({ x: bx, y: by });
    }

    // Label pill at left (sized to stay well clear of bead 0 at x=256)
    pill(ctx, c, label, 36, y, {
      align: 'left', size: 24, bg: pillBg, ink: inkOn(c, pillBg),
    });

    // Peptide bond backbone connecting beads
    ctx.save();
    ctx.beginPath();
    pts.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
    ctx.strokeStyle = darken(c.stroke, 0.25);
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.strokeStyle = lighten(c.bgSurface, 0.1);
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.restore();

    // Chunky cushion amino-acid beads
    for (let i = 0; i < count; i++) {
      const pt = pts[i];
      const isDiff = i === diffIndex;
      const baseR = isDiff ? 19.5 + 4 * diffPulse : 15.5;
      const col = isDiff ? diffCol : beadCols[i % beadCols.length];
      if (isDiff) {
        focusGlow(ctx, () => { ctx.beginPath(); ctx.arc(pt.x, pt.y, baseR + 2, 0, TAU); }, diffCol, 6);
      }
      cushionDisc(ctx, pt.x, pt.y, baseR, col, { lw: isDiff ? 3 : 2.2 });
      // Crisp geometric marker inside the differing amino-acid bead
      if (isDiff) {
        ctx.save();
        ctx.fillStyle = inkOn(c, col);
        ctx.font = font(c, 800, 22, true);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(isHuman ? 'H' : 'P', pt.x, pt.y + 1);
        ctx.restore();
      }
    }
    return pts;
  }

  _drawMoleculeStage(ctx, c, pal, m) {
    // Dimmed top supply-ceiling recap strip (keeps context & responds live to Patients slider)
    ctx.save();
    ctx.globalAlpha = 0.56;
    drawCard(ctx, c, 20, 62, 640, 52, 1, { r: 12 });
    const barX = 34;
    const barY = 74;
    const barW = 360;
    const barH = 28;
    const treatW = Math.max(24, (m.treatedK / 100) * barW);
    const waitW = Math.max(0, (m.waitingK / 100) * barW);
    rr(ctx, barX, barY, barW, barH, 8);
    ctx.fillStyle = mix(c.bgDeep, c.bgSurface, 0.4);
    ctx.fill();
    cushionBody(ctx, barX, barY, treatW, barH, 8, c.good, { lw: 1.8, shade: 0.14 });
    if (waitW > 2) {
      cushionBody(ctx, barX + treatW + 3, barY, Math.max(8, waitW - 3), barH, 8, c.bad, { lw: 1.8, shade: 0.14 });
    }
    pill(ctx, c, `Wait ${Math.round(m.waitingK)}k / ${Math.round(m.patientsK)}k`, 646, 88, {
      align: 'right', size: 22, bg: m.waitingK > 0 ? c.bad : c.good, ink: inkOn(c, m.waitingK > 0 ? c.bad : c.good),
    });
    ctx.restore();

    // Hero molecule comparison stage
    const stageCard = { x: 20, y: 126, w: 640, h: 294 };
    drawShadow(ctx, c, stageCard.x + stageCard.w / 2, stageCard.y + stageCard.h + 4, 290, 9, 0.65);
    drawCard(ctx, c, stageCard.x, stageCard.y, stageCard.w, stageCard.h, 1, { r: 18 });

    // Smooth slide-in (0..0.55) followed by gentle differing-bead pulse (0.55..1.0)
    const slideT = inOutSine(clamp01(this._molT / 0.55));
    const pulseT = clamp01((this._molT - 0.52) / 0.48);
    const diffPulse = this._molT >= 0.99 ? 0.35 : Math.sin(pulseT * Math.PI * 2) * 0.5 + 0.5;
    const pigShift = (1 - slideT) * -140;
    const humShift = (1 - slideT) * 140;

    const matchCols = [c.s1, c.s7, c.s5, c.s1, c.s7, c.s5, c.s1, c.s7];
    const diffIdx = 8;

    // Subtle track bands for pigMol (top) and humanMol (bottom)
    const trackFill = mix(c.bgDeep, c.bgSurface, pal.day ? 0.52 : 0.62);
    rr(ctx, 32, 144, 616, 108, 14);
    ctx.fillStyle = trackFill;
    ctx.fill();
    rr(ctx, 32, 286, 616, 108, 14);
    ctx.fillStyle = trackFill;
    ctx.fill();

    // Vertical dotted match ticks between the 8 matching amino-acid positions once chains arrive
    if (slideT > 0.72) {
      const mAlpha = clamp01((slideT - 0.72) / 0.28);
      ctx.save();
      ctx.globalAlpha = 0.5 * mAlpha;
      ctx.setLineDash([4, 5]);
      ctx.strokeStyle = c.labelMuted;
      ctx.lineWidth = 2;
      for (let i = 0; i < diffIdx; i++) {
        const bx = 256 + i * 44.5;
        ctx.beginPath();
        ctx.moveTo(bx, 220);
        ctx.lineTo(bx, 316);
        ctx.stroke();
      }
      ctx.setLineDash([]);
      ctx.restore();
    }

    const pigPts = this._drawPeptideChain(ctx, c, 198, pigShift, 'Pig insulin', c.s8, matchCols, diffIdx, c.bad, diffPulse, false);
    const humPts = this._drawPeptideChain(ctx, c, 340, humShift, 'Human insulin', c.s3, matchCols, diffIdx, c.good, diffPulse, true);

    // Highlight connector + "Differs" badge between the two differing end beads
    if (slideT > 0.8) {
      const dAlpha = clamp01((slideT - 0.8) / 0.2);
      const pTop = pigPts[diffIdx];
      const pBot = humPts[diffIdx];
      ctx.save();
      ctx.globalAlpha = dAlpha;
      ctx.strokeStyle = c.bad;
      ctx.lineWidth = 3.5;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(pTop.x, pTop.y + 22);
      ctx.lineTo(pBot.x, pBot.y - 22);
      ctx.stroke();
      ctx.setLineDash([]);
      pill(ctx, c, 'Differs', pTop.x - 102, (pTop.y + pBot.y) / 2, {
        align: 'center', size: 25, bg: c.bad, ink: inkOn(c, c.bad),
      });
      ctx.restore();
    }
  }
}
