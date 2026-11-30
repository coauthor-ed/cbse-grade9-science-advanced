// RayDiagramScene.js - L02 blk-l02-s03: exact thin-lens compound microscope ray construction.
// 680x440 canvas, AXIS_Y = 195, H = 20, XLO = 250, FO = 36, FE = 180.
// All 12 stations (OBJ = [187,190,193,196], EPI = [440,450,460]) have m_o = 1.33..2.00 > 1,
// m_e = 1.84..3.33, on-screen Fo'/Fo/Fe'/Fe, unclamped xv, and 0 px dashed virtual-ray error.
// Beat 0: specimen + objective + animated real rays -> emerald inverted real image.
// Beat 1: eyepiece + solid exit rays + coral dashed back-extensions -> glowing virtual image.
// Beat 2: orientation pulse (up -> down -> down) + Short/Long fo toggle animating sharper bend.
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  alpha, lighten, inkOn, clamp, clamp01, lerp, inOutSine, pill, leader, font,
} from 'simulations/base/kit/SimLook.js';
import { indicate } from 'simulations/base/kit/SimFocus.js';
import {
  TONES, drawLabBackdrop, drawThinLens, traceThinLens, drawRaySegment, drawArrowObj,
} from '../shared/OpticsKit.js';

// ---- Exact optics geometry (verified via node -e) ----
const AXIS_Y = 195;
const H = 20;
const XLO = 250;
const FO_BASE = 36;
const FO_LONG = 40;                          // Long fo (16 mm, 10x) at fixed tube length (m_o >= 1.10 at all stations)
const FO_SHORT = 32;                         // Short fo (4 mm, 40x) at fixed tube length
const FE = 180;
const OBJ_STATIONS = [187, 190, 193, 196];
const EPI_STATIONS = [440, 450, 460];
const EYE_X = 656;

const MAP_3 = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
];

const FO_OPT_LONG = 'Long fo (16 mm, 10×)';
const FO_OPT_SHORT = 'Short fo (4 mm, 40×)';

const S0_DUR = 0.85;
const S1_DUR = 1.15;
const S2_DUR = 0.65;

export class RayDiagramScene extends SimScene {
  static WIDTH = 680;
  static HEIGHT = 440;
  static BEAT_STEP_MAP = MAP_3;
  static NOTE_STAGE = -1;
  static CONTINUOUS = false;
  static CONTROLS_IN_SIGHT = true;
  static DRAGGABLE = true;
  static ARIA_LABEL = 'Compound microscope thin-lens ray diagram showing objective, eyepiece, focal points, specimen arrow, real inverted image, and magnified virtual image.';
  static CONTROLS = [
    { type: 'segmented', id: 'foMode', label: 'Objective lens', options: [FO_OPT_LONG, FO_OPT_SHORT], value: FO_OPT_SHORT },
  ];

  constructor(container, config) {
    super(container, config);
    this._oi = 1;                            // default xo = 190 (u = 60, m_o = 1.50)
    this._ei = 1;                            // default xLe = 450 (m_e = 2.57)
    this._drag = '';                         // 'obj' | 'epi' | ''
    this._skip = false;
    this._foMode = 'short';                  // 'short' | 'long' on beat 2
    this._foFrom = FO_BASE;
    this._foTarget = FO_BASE;
    this._foCur = FO_BASE;
    this._foTween = 1;
    this._animT = 0;
  }

  isControlHidden(id) {
    return id === 'foMode' && this.stage < 2;
  }

  getControlValue(id) {
    if (id === 'foMode') return this._foMode === 'long' ? FO_OPT_LONG : FO_OPT_SHORT;
    return super.getControlValue(id);
  }

  onControlChange(id, v) {
    if (!this._guard(id)) return;
    if (id === 'foMode') {
      const next = String(v).toLowerCase().includes('long') || String(v).includes('16') ? 'long' : 'short';
      this._foMode = next;
      this._foFrom = this._foCur;
      this._foTarget = next === 'long' ? FO_LONG : FO_SHORT;
      this._foTween = 0;
      this.animateFor(700);
    }
    this.requestUiUpdate?.();
  }

  enter(stage) {
    this._drag = '';
    this._skip = false;
    this._animT = 0;
    if (stage < 2) {
      this._foCur = FO_BASE;
      this._foFrom = FO_BASE;
      this._foTarget = FO_BASE;
      this._foTween = 1;
    } else {
      // Beat 2 lands by animating Long fo -> Short fo so sharper bend visibly plays
      this._foMode = 'short';
      this._foFrom = FO_LONG;
      this._foTarget = FO_SHORT;
      this._foCur = FO_LONG;
      this._foTween = 0;
    }
    this.animateFor(stage === 1 ? 1350 : 1050);
    this.requestUiUpdate?.();
  }

  update(d) {
    const dur = this.stage === 0 ? S0_DUR : this.stage === 1 ? S1_DUR : S2_DUR;
    if (this._animT < dur) {
      this._animT = Math.min(dur, this._animT + d);
    }
    if (this._foTween < 1) {
      this._foTween = Math.min(1, this._foTween + d / 0.5);
      this._foCur = lerp(this._foFrom, this._foTarget, inOutSine(this._foTween));
    } else {
      this._foCur = this._foTarget;
    }
  }

  busy() {
    const dur = this.stage === 0 ? S0_DUR : this.stage === 1 ? S1_DUR : S2_DUR;
    return (!this._skip && this._animT < dur) || this._foTween < 1 || this._drag !== '';
  }

  // Exact thin-lens geometry for current stations (and Beat 2 fixed-tube fo comparison)
  _opt() {
    const xLe = EPI_STATIONS[this._ei];
    const fo = this.stage === 2 ? this._foCur : FO_BASE;
    let xo = OBJ_STATIONS[this._oi];
    let u = XLO - xo;
    let resObj;
    if (this.stage === 2) {
      // Fixed tube length v = 90 px at default station: moving fo adjusts u = v*fo/(v-fo)
      const baseU = XLO - OBJ_STATIONS[this._oi];
      const baseV = (FO_BASE * baseU) / (baseU - FO_BASE);
      u = (baseV * fo) / (baseV - fo);
      xo = XLO - u;
      resObj = traceThinLens(u, fo);
    } else {
      resObj = traceThinLens(u, fo);
    }
    const v = resObj.v;
    const mo = Math.abs(resObj.m);
    const xImg = XLO + v;
    const ah = H * mo;
    const ue = xLe - xImg;
    const resEye = traceThinLens(ue, FE);
    const me = Math.abs(resEye.m);
    const ve = Math.abs(resEye.v);
    const xv = xLe - ve;
    const yV = AXIS_Y + ah * me;
    return { xo, xLe, fo, u, v, mo, xImg, ah, ue, me, ve, xv, yV };
  }

  narrParts() {
    const o = this._opt();
    return {
      'objective': [XLO - 24, AXIS_Y - 76, 48, 152],
      'fo': [XLO + o.fo - 28, AXIS_Y - 46, 56, 62],
      'real-img': [o.xImg - 26, AXIS_Y - 8, 52, o.ah + 28],
      'fe': [o.xLe - FE - 28, AXIS_Y - 12, 56, 56],
      'eyepiece': [o.xLe - 26, AXIS_Y - 92, 52, 184],
      'virtual-rays': [Math.max(12, o.xv), AXIS_Y, o.xLe - Math.max(12, o.xv), Math.min(130, o.yV - AXIS_Y + 12)],
      'virtual-img': [Math.max(12, o.xv - 26), AXIS_Y - 8, 52, o.yV - AXIS_Y + 24],
    };
  }

  pointerDown(p) {
    if (Math.abs(p.y - AXIS_Y) > 78) return;
    if (p.x >= 165 && p.x <= 215) {
      this._oi = this._nearest(OBJ_STATIONS, p.x);
      this._drag = 'obj';
    } else if (this.stage >= 1 && p.x >= 420 && p.x <= 480) {
      this._ei = this._nearest(EPI_STATIONS, p.x);
      this._drag = 'epi';
    } else {
      return;
    }
    this._skip = true;
    this.animateFor(450);
  }

  pointerMove(p) {
    if (this._drag === 'obj') this._oi = this._nearest(OBJ_STATIONS, p.x);
    else if (this._drag === 'epi') this._ei = this._nearest(EPI_STATIONS, p.x);
    else return false;
    this.animateFor(450);
    return true;
  }

  pointerUp() { this._drag = ''; }

  _nearest(arr, x) {
    let best = 0, bestD = Infinity;
    for (let i = 0; i < arr.length; i++) {
      const dist = Math.abs(arr[i] - x);
      if (dist < bestD) { bestD = dist; best = i; }
    }
    return best;
  }

  testState() {
    const o = this._opt();
    const ext1 = AXIS_Y + (o.ah / o.ue) * (o.xLe - o.xv);
    const ext2 = AXIS_Y + o.ah + (o.ah / FE) * (o.xLe - o.xv);
    return {
      stage: this.stage,
      objStation: this._oi,
      epiStation: this._ei,
      foMode: this._foMode,
      mo: Math.round(o.mo * 100) / 100,
      me: Math.round(o.me * 100) / 100,
      xv: Math.round(o.xv * 10) / 10,
      virtMeetErr: Math.abs(ext1 - ext2),
      bothDown: o.ah > 0 && o.yV > AXIS_Y,
    };
  }

  draw(ctx, c) {
    const T = TONES(c);
    const o = this._opt();
    const t = this._skip ? 9 : this._animT;

    drawLabBackdrop(ctx, c, 680, 440, { variant: 'optics', benchY: 392 });
    this._drawTubeGuides(ctx, c, T, o);
    this._drawAxis(ctx, c);
    this._drawObjectiveAndFoci(ctx, c, T, o);
    if (this.stage >= 1) {
      this._drawEyepieceAndFoci(ctx, c, T, o);
      this._drawEye(ctx, c, T);
    }
    this._drawSpecimen(ctx, c, T, o);
    this._drawObjectiveRaysAndRealImage(ctx, c, T, o, t);
    if (this.stage >= 1) {
      this._drawEyepieceRaysAndVirtual(ctx, c, T, o, t);
    }
    if (this.stage === 2) {
      this._drawOrientationPulse(ctx, c, T, o, t);
    }
    this._drawLabels(ctx, c, T, o, t);
  }

  _drawTubeGuides(ctx, c, T, o) {
    // Subtle translucent optical tube corridor between objective & eyepiece (grounds centre hero)
    ctx.save();
    const x0 = XLO, x1 = o.xLe;
    ctx.fillStyle = alpha(T.glass, T.day ? 0.14 : 0.1);
    ctx.fillRect(x0, AXIS_Y - 70, x1 - x0, 140);
    ctx.strokeStyle = alpha(T.bodyMetal, T.day ? 0.45 : 0.38);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x0, AXIS_Y - 70); ctx.lineTo(x1, AXIS_Y - 70);
    ctx.moveTo(x0, AXIS_Y + 70); ctx.lineTo(x1, AXIS_Y + 70);
    ctx.stroke();
    // Subtle real-image focal plane band inside the tube
    ctx.setLineDash([5, 5]);
    ctx.strokeStyle = alpha(T.realImg, 0.42);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(o.xImg, AXIS_Y - 64);
    ctx.lineTo(o.xImg, AXIS_Y + 64);
    ctx.stroke();
    ctx.restore();
  }

  _drawAxis(ctx, c) {
    ctx.save();
    ctx.strokeStyle = alpha(c.stroke, 0.78);
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(16, AXIS_Y);
    ctx.lineTo(664, AXIS_Y);
    ctx.stroke();
    ctx.restore();
  }

  _drawFocalTick(ctx, c, x, label, above, col) {
    ctx.save();
    ctx.strokeStyle = col;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(x, AXIS_Y - 7);
    ctx.lineTo(x, AXIS_Y + 7);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, AXIS_Y, 4, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();

    ctx.font = font(c, 700, 26, true);
    ctx.fillStyle = col;
    ctx.textAlign = 'center';
    ctx.textBaseline = above ? 'bottom' : 'top';
    ctx.fillText(label, x, above ? AXIS_Y - 12 : AXIS_Y + 12);
    ctx.restore();
  }

  _drawObjectiveAndFoci(ctx, c, T, o) {
    drawThinLens(ctx, c, XLO, AXIS_Y, 140, {
      centerline: true,
      glow: this.stage === 2 && this._foTween < 1,
      labelSize: 26,
    });
    // Fo' below axis (clear of specimen left of it); Fo above axis (clear of Fe' below axis!)
    this._drawFocalTick(ctx, c, XLO - o.fo, 'Fo′', false, T.realRay1);
    this._drawFocalTick(ctx, c, XLO + o.fo, 'Fo', true, T.realRay1);
  }

  _drawEyepieceAndFoci(ctx, c, T, o) {
    drawThinLens(ctx, c, o.xLe, AXIS_Y, 176, {
      centerline: true,
      labelSize: 26,
    });
    // Fe' below axis (nudged right of Objective glass rim!); Fe below axis (clear of upper exit rays!)
    const feLeft = o.xLe - FE;
    const feRight = o.xLe + FE;
    ctx.save();
    ctx.strokeStyle = c.s5;
    ctx.lineWidth = 2.4;
    for (const tx of [feLeft, feRight]) {
      ctx.beginPath(); ctx.moveTo(tx, AXIS_Y - 7); ctx.lineTo(tx, AXIS_Y + 7); ctx.stroke();
      ctx.beginPath(); ctx.arc(tx, AXIS_Y, 4, 0, Math.PI * 2); ctx.fillStyle = c.s5; ctx.fill();
    }
    ctx.font = font(c, 700, 26, true);
    ctx.fillStyle = c.s5;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText('Fe′', Math.max(feLeft + 14, XLO + 34), AXIS_Y + 22);
    ctx.fillText('Fe', Math.min(feRight, 620), AXIS_Y + 14);
    ctx.restore();
  }

  _drawEye(ctx, c, T) {
    const ex = EYE_X, ey = AXIS_Y;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(ex - 14, ey);
    ctx.quadraticCurveTo(ex, ey - 13, ex + 14, ey);
    ctx.quadraticCurveTo(ex, ey + 13, ex - 14, ey);
    ctx.closePath();
    ctx.fillStyle = alpha(c.bgSurface, 0.92);
    ctx.fill();
    ctx.strokeStyle = c.label;
    ctx.lineWidth = 2.4;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(ex - 2, ey, 5.5, 0, Math.PI * 2);
    ctx.fillStyle = T.realRay1;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(ex - 3.5, ey - 1.5, 1.8, 0, Math.PI * 2);
    ctx.fillStyle = lighten(c.bgSurface, 0.8);
    ctx.fill();
    ctx.restore();
  }

  _drawSpecimen(ctx, c, T, o) {
    drawArrowObj(ctx, c, o.xo, AXIS_Y, H, {
      tone: c.accent,
      width: 4.8,
      glow: this._drag === 'obj',
    });
  }

  _drawObjectiveRaysAndRealImage(ctx, c, T, o, t) {
    const rayProg = this.stage === 0 ? clamp01(t / 0.65) : 1;
    const imgProg = this.stage === 0 ? clamp01((t - 0.5) / 0.32) : 1;
    const yTip = AXIS_Y - H;
    const yImg = AXIS_Y + o.ah;

    // Parallel ray -> bends at objective centerline through Fo -> crosses at real image tip
    drawRaySegment(ctx, c, [[o.xo, yTip], [XLO, yTip], [o.xImg, yImg]], {
      tone: T.realRay1,
      width: 3,
      progress: rayProg,
      arrow: true,
      arrowAt: 0.55,
    });
    // Centre ray -> straight through objective optical centre -> crosses at real image tip
    drawRaySegment(ctx, c, [[o.xo, yTip], [o.xImg, yImg]], {
      tone: c.s4,
      width: 3,
      progress: clamp01((rayProg - 0.08) / 0.92),
      arrow: true,
      arrowAt: 0.52,
    });

    // Crossing ring + solid emerald inverted real image
    if (imgProg > 0.02) {
      const hNow = o.ah * inOutSine(imgProg);
      drawArrowObj(ctx, c, o.xImg, AXIS_Y, -hNow, {
        tone: T.realImg,
        width: 4.8,
        glow: this.stage === 0 && imgProg > 0.7,
      });
      if (this.stage === 0) {
        ctx.save();
        ctx.strokeStyle = alpha(c.gold, imgProg * 0.9);
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(o.xImg, yImg, 9, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  _drawEyepieceRaysAndVirtual(ctx, c, T, o, t) {
    const solidProg = this.stage === 1 ? clamp01(t / 0.45) : 1;
    const dashProg = this.stage === 1 ? clamp01((t - 0.35) / 0.55) : 1;
    const virtProg = this.stage === 1 ? clamp01((t - 0.8) / 0.32) : 1;

    const yImg = AXIS_Y + o.ah;
    const xExit = EYE_X - 18;
    // Ray 1: from real image tip straight through eyepiece centre toward eye
    const yExit1 = AXIS_Y - (o.ah / o.ue) * (xExit - o.xLe);
    // Ray 2: parallel from real image tip to eyepiece centerline, then bent toward Fe
    const yExit2 = yImg - (o.ah / FE) * (xExit - o.xLe);

    drawRaySegment(ctx, c, [[o.xImg, yImg], [o.xLe, AXIS_Y], [xExit, yExit1]], {
      tone: c.s4,
      width: 2.8,
      progress: solidProg,
      arrow: true,
      arrowAt: 0.55,
    });
    drawRaySegment(ctx, c, [[o.xImg, yImg], [o.xLe, yImg], [xExit, yExit2]], {
      tone: T.realRay1,
      width: 2.8,
      progress: clamp01((solidProg - 0.08) / 0.92),
      arrow: true,
      arrowAt: 0.58,
    });

    // Coral dashed back-extensions sweeping left to meet at exact unclamped (xv, yV)
    if (dashProg > 0.01) {
      drawRaySegment(ctx, c, [[o.xLe, AXIS_Y], [o.xv, o.yV]], {
        style: 'dashed',
        tone: c.s5,
        width: 2.8,
        progress: dashProg,
        arrow: false,
      });
      drawRaySegment(ctx, c, [[o.xLe, yImg], [o.xv, o.yV]], {
        style: 'dashed',
        tone: c.s5,
        width: 2.8,
        progress: dashProg,
        arrow: false,
      });
    }

    // Glowing coral virtual image arrow at exact (xv, yV)
    if (virtProg > 0.02) {
      const hVirt = (o.yV - AXIS_Y) * inOutSine(virtProg);
      drawArrowObj(ctx, c, o.xv, AXIS_Y, -hVirt, {
        tone: c.s5,
        dashed: true,
        glow: true,
        width: 5.2,
      });
    }
  }

  _drawOrientationPulse(ctx, c, T, o, t) {
    const u = clamp01(t / 0.6);
    const ind = indicate(u, 0.2);
    const pulseR = 11 + 5 * ind.k;
    // Highlight rings at the three arrow tips: specimen (up), real (down), virtual (down)
    ctx.save();
    ctx.lineWidth = 3;
    ctx.strokeStyle = alpha(c.accent, 0.85);
    ctx.beginPath(); ctx.arc(o.xo, AXIS_Y - H, pulseR, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = alpha(T.realImg, 0.9);
    ctx.beginPath(); ctx.arc(o.xImg, AXIS_Y + o.ah, pulseR, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = alpha(c.s5, 0.9);
    ctx.beginPath(); ctx.arc(o.xv, o.yV, pulseR, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }

  _drawLabels(ctx, c, T, o, t) {
    // <= 4 crisp 26 px labels per beat, strictly clear of lenses, ticks, and rays!
    // Top band (y = 32): Objective & Eyepiece
    pill(ctx, c, 'Objective', XLO, 34, { align: 'center', size: 26, bg: c.bgSurface, ink: c.label });
    leader(ctx, XLO, 54, XLO, AXIS_Y - 76, alpha(c.labelMuted, 0.65), 2);

    if (this.stage >= 1) {
      pill(ctx, c, 'Eyepiece', o.xLe, 34, { align: 'center', size: 26, bg: c.bgSurface, ink: c.label });
      leader(ctx, o.xLe, 54, o.xLe, AXIS_Y - 92, alpha(c.labelMuted, 0.65), 2);
    }

    // Specimen label top-left (y = 92) on Beat 0, or compact status on Beat 2
    if (this.stage === 0) {
      pill(ctx, c, 'Specimen', 82, 92, { align: 'center', size: 26, bg: c.accent, ink: inkOn(c, c.accent) });
      leader(ctx, 146, 102, o.xo - 6, AXIS_Y - H - 4, alpha(c.labelMuted, 0.65), 2);
    }

    // Real image label (bottom-right band, y = 352)
    const showReal = this.stage >= 1 || t >= 0.55;
    if (showReal) {
      const rx = clamp(o.xImg + 64, 386, 540);
      pill(ctx, c, 'Real image', rx, 350, { align: 'center', size: 26, bg: T.realImg, ink: inkOn(c, T.realImg) });
      leader(ctx, rx - 30, 330, o.xImg + 6, AXIS_Y + o.ah + 8, alpha(T.realImg, 0.8), 2.2);
    }

    // Virtual image label (bottom-left band, y = 350)
    const showVirt = this.stage === 2 || (this.stage === 1 && t >= 0.85);
    if (showVirt) {
      const vx = clamp(o.xv, 114, 240);
      pill(ctx, c, 'Virtual image', vx, 350, { align: 'center', size: 26, bg: c.s5, ink: inkOn(c, c.s5) });
      leader(ctx, vx, 330, o.xv, o.yV + 8, alpha(c.s5, 0.85), 2.2);
    }

    // Beat 2 status chip top-left (y = 94, clear of Objective at y = 34 and Specimen at y = 175)
    if (this.stage === 2) {
      const txt = this._foMode === 'long' ? '10× · long fo' : '40× · short fo';
      const bg = this._foMode === 'long' ? c.bgSurface : c.accent;
      pill(ctx, c, txt, 14, 94, { align: 'left', size: 26, bg, ink: inkOn(c, bg) });
    }
  }
}
