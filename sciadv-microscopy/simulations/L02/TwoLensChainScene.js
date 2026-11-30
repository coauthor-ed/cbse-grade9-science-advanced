// TwoLensChainScene.js - L02 blk-l02-s01 (blind predict setup), q-l02-g01 (predict-grid worlds),
// and blk-l02-d01 (refutation detour).
// Cutaway bench tube using OpticsKit: lamp -> slide -> off-axis specimen arrow -> thin objective
// lens (fo = 20 mm, u = 33.33 mm -> v = 50 mm, m = -1.5x) -> movable frosted screen -> optional
// eyepiece above. Blind setup (hostRole === 'setup' before grid reveal) hides the eyepiece and
// starts the screen at 35 mm so the learner slides to 50 mm to snap the sharp inverted picture.
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  alpha, mix, lighten, darken, inkOn, clamp, clamp01, lerp, inOutSine, rr, pill, leader, font, mulberry32,
} from 'simulations/base/kit/SimLook.js';
import {
  TONES, quillBody, softGlow, drawLabBackdrop, drawThinLens, traceThinLens, drawRaySegment, drawArrowObj,
} from '../shared/OpticsKit.js';

// ---- Exact thin-lens optics (verified via node -e) ----
const FO_MM = 20;
const U_MM = 100 / 3;                        // 33.3333 mm -> v = 50 mm, m = -1.5x
const OPT = traceThinLens(U_MM, FO_MM);      // { v: 50, m: -1.5 }
const SHARP_MM = Math.round(OPT.v);          // 50 mm above objective

// ---- Design geometry (680 x 520) ----
const CX = 304;                              // optical tube axis x
const WALL = 80;                             // inner half-width of cutaway tube
const WALL_T = 12;                           // metal tube wall thickness
const TUBE_TOP = 112;
const BENCH_Y = 468;
const STAGE_Y = 414;
const OBJ_Y = 344;                           // objective centerline y
const PX_PER_MM = 2.0;
const SPEC_Y = OBJ_Y + U_MM * PX_PER_MM;     // 410.67 (sits right on slide at 414)
const CROSS_Y = OBJ_Y - OPT.v * PX_PER_MM;   // 244.0 (50 mm above objective)
const SPEC_LEN = 18;                         // specimen arrow length (right of axis)
const IMG_LEN = Math.abs(OPT.m) * SPEC_LEN;  // 27 px inverted real image (left of axis)
const RAY1_LX = CX - 44;                     // 260: left objective ray hitting eyepiece aperture
const RAY2_LX = CX - 18;                     // 286: near-centre objective ray hitting eyepiece aperture

const H_MIN = 10, H_MAX = 110, STEP_MM = 5, H_DEFAULT = 35;
const BAR_HALF_W = WALL - 4;
const BAR_HALF_H = 11;
const EYE_Y_ALIGNED = 112;                   // u_e = 132 px < FE_PX = 134 px (relaxed nearly parallel exit)
const EYE_Y_TOOFAR = 68;                     // u_e = 176 px > FE_PX = 134 px (converging exit rays)
const FE_PX = 134;                           // eyepiece focal length in design px (67 mm)
const RAY_ANIM_S = 0.7;
const SLIDE_ANIM_S = 0.5;

const MAP_1 = [[{ idx: 0, dwellMs: null }]];

export class TwoLensChainScene extends SimScene {
  static WIDTH = 680;
  static HEIGHT = 520;
  static BEAT_STEP_MAP = MAP_1;
  static BEAT_MAPS = { 1: MAP_1, [Number.MAX_SAFE_INTEGER]: MAP_1 };
  static NOTE_STAGE = -1;
  static CONTINUOUS = false;
  static CONTROLS_IN_SIGHT = true;
  static DRAGGABLE = true;
  static ARIA_LABEL = 'Cutaway microscope tube on a lab bench with lamp, off-axis specimen arrow, thin objective lens, light rays converging 50 mm above the objective, and a movable frosted screen.';
  static CONTROLS = [
    { type: 'slider', id: 'screen', label: 'Screen height', min: H_MIN, max: H_MAX, step: STEP_MM, value: H_DEFAULT, suffix: ' mm' },
  ];
  static WORLDS = {
    'screen-in': {
      label: { en: 'Screen at focus' },
      params: { screen: 50, screenPresent: true, eyepieceMode: 'above' },
    },
    'screen-removed': {
      label: { en: 'Screen removed, eyepiece aligned' },
      params: { screen: 50, screenPresent: false, eyepieceMode: 'aligned' },
    },
    'eyepiece-shifted': {
      label: { en: 'Screen removed, eyepiece too far' },
      params: { screen: 50, screenPresent: false, eyepieceMode: 'too-far' },
    },
  };

  constructor(container, config) {
    super(container, config);
    this._h = H_DEFAULT;
    this._hFrom = H_DEFAULT;
    this._hShown = H_DEFAULT;
    this._hTween = 1;
    this._screenPresent = true;
    this._screenOut = 0;                     // 0 = inside tube, 1 = slid out
    this._eyepieceMode = 'none';             // 'none' | 'above' | 'aligned' | 'too-far'
    this._eyeShift = 0;                      // 0 = aligned, 1 = shifted too far
    this._rayProg = 0;
    this._drag = false;
    this._gridRevealed = false;
  }

  _isSetupHost() {
    return this.hostRole === 'setup' || this.config?.hostRole === 'setup' || this.config?.role === 'setup';
  }

  _isBlindSetup() {
    return this._isSetupHost() && !this._gridRevealed;
  }

  narrParts() {
    const sy = this._screenY();
    const eyeY = lerp(EYE_Y_ALIGNED, EYE_Y_TOOFAR, this._eyeShift);
    return {
      'objective': [CX - 66, OBJ_Y - 26, 132, 52],
      'screen': [CX - WALL - 12, sy - 26, (WALL + 12) * 2, 52],
      'eyepiece': [CX - 66, eyeY - 34, 132, 68],
    };
  }

  noteRows() { return []; }

  _screenY() { return OBJ_Y - this._hShown * PX_PER_MM; }

  enter() {
    this._drag = false;
    this._rayProg = 0;
    if (this._isBlindSetup()) {
      this._eyepieceMode = 'none';
      this._screenPresent = true;
      this._screenOut = 0;
      this._h = H_DEFAULT;
      this._hFrom = H_DEFAULT;
      this._hShown = H_DEFAULT;
      this._hTween = 1;
    } else if (this._eyepieceMode === 'none') {
      this._eyepieceMode = 'above';
      this._hFrom = H_DEFAULT;
      this._h = SHARP_MM;
      this._hShown = H_DEFAULT;
      this._hTween = 0;
    }
    this.animateFor(900);
  }

  setWorld(id, opts = {}) {
    const W = this.constructor.WORLDS;
    if (!W || !W[id]) return false;
    if (opts?.source === 'grid' || id === 'screen-removed' || id === 'eyepiece-shifted') {
      this._gridRevealed = true;
    }
    // Blind predict setup on blk-l02-s01: keep eyepiece hidden and slider at 35 mm
    if (this._isBlindSetup() && id === 'screen-in' && opts?.source !== 'grid') {
      this._screenPresent = true;
      this._eyepieceMode = 'none';
      this._h = H_DEFAULT;
      this._hFrom = H_DEFAULT;
      this._hShown = H_DEFAULT;
      this._hTween = 1;
      this._rayProg = 0;
      this.worldChanged(id, W[id].params, opts?.source);
      this.animateFor(900);
      this.requestUiUpdate?.();
      return true;
    }
    return super.setWorld(id, opts);
  }

  applyWorldParams(rest) {
    if (typeof rest.screenPresent === 'boolean') this._screenPresent = rest.screenPresent;
    if (typeof rest.eyepieceMode === 'string') {
      this._eyepieceMode = this._isBlindSetup() ? 'none' : rest.eyepieceMode;
    }
    this._rayProg = 0;
    this.animateFor(900);
    this.requestUiUpdate?.();
  }

  onControlChange(id, v) {
    if (!this._guard(id)) return;
    if (id === 'screen') {
      const next = clamp(Number(v), H_MIN, H_MAX);
      if (Number.isFinite(next) && next !== this._h) {
        this._hFrom = this._hShown;
        this._h = next;
        this._hTween = 0;
        this.animateFor(700);
      }
    }
    this.requestUiUpdate?.();
  }

  getControlValue(id) {
    if (id === 'screen') return this._h;
    return super.getControlValue(id);
  }

  update(d) {
    if (this._rayProg < 1) {
      this._rayProg = Math.min(1, this._rayProg + d / RAY_ANIM_S);
    }
    if (this._hTween < 1) {
      this._hTween = Math.min(1, this._hTween + d / SLIDE_ANIM_S);
      this._hShown = lerp(this._hFrom, this._h, inOutSine(this._hTween));
    } else {
      this._hShown = this._h;
    }
    const targetOut = this._screenPresent ? 0 : 1;
    if (Math.abs(this._screenOut - targetOut) > 0.005) {
      const step = d / SLIDE_ANIM_S;
      this._screenOut += Math.sign(targetOut - this._screenOut) * Math.min(step, Math.abs(targetOut - this._screenOut));
    } else {
      this._screenOut = targetOut;
    }
    const targetShift = this._eyepieceMode === 'too-far' ? 1 : 0;
    if (Math.abs(this._eyeShift - targetShift) > 0.005) {
      const step = d / SLIDE_ANIM_S;
      this._eyeShift += Math.sign(targetShift - this._eyeShift) * Math.min(step, Math.abs(targetShift - this._eyeShift));
    } else {
      this._eyeShift = targetShift;
    }
  }

  busy() {
    const targetOut = this._screenPresent ? 0 : 1;
    const targetShift = this._eyepieceMode === 'too-far' ? 1 : 0;
    return this._rayProg < 1
      || this._hTween < 1
      || Math.abs(this._screenOut - targetOut) > 0.005
      || Math.abs(this._eyeShift - targetShift) > 0.005
      || this._drag;
  }

  pointerDown(p) {
    if (!this._screenPresent) return;
    const sy = this._screenY();
    if (Math.abs(p.x - CX) > WALL + 18) return;
    if (Math.abs(p.y - sy) > BAR_HALF_H + 18) return;
    this._drag = true;
    this.animateFor(500);
  }

  pointerMove(p) {
    if (!this._drag) return false;
    const mm = Math.round((OBJ_Y - p.y) / PX_PER_MM / STEP_MM) * STEP_MM;
    const clamped = clamp(mm, H_MIN, H_MAX);
    this._h = clamped;
    this._hFrom = clamped;
    this._hShown = clamped;
    this._hTween = 1;
    this.animateFor(500);
    return true;
  }

  pointerUp() { this._drag = false; }

  // Exact thin-lens ray x at vertical coordinate y (for y <= OBJ_Y)
  // Both rays start at specimen tip (CX + SPEC_LEN, SPEC_Y), hit the objective at RAY1_LX / RAY2_LX,
  // refract by Δslope = -(x_L - CX)/f_o, cross cleanly at (CX - IMG_LEN, CROSS_Y), and stay inside
  // the tube walls (x > 224) and eyepiece aperture (x = 256..352) in both aligned and shifted modes.
  _ray1Slope() { return ((CX - IMG_LEN) - RAY1_LX) / (OBJ_Y - CROSS_Y); }
  _ray2Slope() { return ((CX - IMG_LEN) - RAY2_LX) / (OBJ_Y - CROSS_Y); }

  _ray1X(y) {
    return RAY1_LX + this._ray1Slope() * (OBJ_Y - y);
  }

  _ray2X(y) {
    return RAY2_LX + this._ray2Slope() * (OBJ_Y - y);
  }

  testState() {
    return {
      stage: this.stage,
      h: this._h,
      sharp: Math.abs(this._h - SHARP_MM) < 0.5,
      magnification: Math.abs(OPT.m),
      screenPresent: this._screenPresent,
      eyepieceMode: this._eyepieceMode,
      eyepieceVisible: !this._isBlindSetup() && this._eyepieceMode !== 'none',
    };
  }

  draw(ctx, c) {
    const T = TONES(c);
    drawLabBackdrop(ctx, c, 680, 520, {
      variant: 'bench',
      benchY: BENCH_Y,
      window: { x: 26, y: 34, w: 108, h: 112 },
      shelf: false,
      tileWall: true,
    });
    this._drawIlluminator(ctx, c, T);
    this._drawTube(ctx, c, T);
    this._drawStageAndSpecimen(ctx, c, T);
    this._drawRuler(ctx, c, T);
    this._drawRays(ctx, c, T);
    this._drawObjective(ctx, c, T);
    this._drawScreen(ctx, c, T);
    if (!this._isBlindSetup() && this._eyepieceMode !== 'none') {
      this._drawEyepiece(ctx, c, T);
      this._drawEyePreview(ctx, c, T);
    }
    this._drawTags(ctx, c, T);
  }

  _drawIlluminator(ctx, c, T) {
    const bw = 98, top = 428;
    quillBody(ctx, CX - bw, top, bw * 2, BENCH_Y - top, 10, T.darkMetal, { shade: 0.2, rim: 0.45, lw: 2.4 });
    // Lamp emitter recess + warm glow
    const lampPath = (g) => rr(g, CX - 26, top + 8, 52, 16, 7);
    softGlow(ctx, lampPath, T.lampGlow, 3);
    quillBody(ctx, CX - 26, top + 8, 52, 16, 7, T.lampGlow, { shade: 0.14, hi: 0.55, lw: 1.8 });
    // Warm upward beam cone to specimen slide
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(CX - 22, top + 8);
    ctx.lineTo(CX + 22, top + 8);
    ctx.lineTo(CX + 30, STAGE_Y);
    ctx.lineTo(CX - 30, STAGE_Y);
    ctx.closePath();
    ctx.fillStyle = alpha(T.lampGlow, T.day ? 0.16 : 0.22);
    ctx.fill();
    ctx.restore();
  }

  _drawTube(ctx, c, T) {
    // Subtle dark optical interior behind cutaway walls so tube reads as a real brass/slate cylinder
    const tubeH = STAGE_Y - TUBE_TOP + 12;
    ctx.save();
    rr(ctx, CX - WALL, TUBE_TOP, WALL * 2, tubeH, 6);
    ctx.fillStyle = alpha(darken(T.darkMetal, T.day ? 0.18 : 0.32), T.day ? 0.22 : 0.46);
    ctx.fill();
    ctx.restore();

    // Left and right cutaway tube walls (4-layer Quill shaded metal)
    quillBody(ctx, CX - WALL - WALL_T, TUBE_TOP, WALL_T, tubeH, 5, T.bodyMetal, { side: true, lw: 2.2 });
    quillBody(ctx, CX + WALL, TUBE_TOP, WALL_T, tubeH, 5, T.bodyMetal, { side: true, lw: 2.2 });

    // Brass top & bottom collar rings
    quillBody(ctx, CX - WALL - WALL_T - 4, TUBE_TOP - 4, WALL_T + 8, 12, 4, T.brass, { lw: 2 });
    quillBody(ctx, CX + WALL - 4, TUBE_TOP - 4, WALL_T + 8, 12, 4, T.brass, { lw: 2 });

    // Subtle vertical optical axis line
    ctx.save();
    ctx.setLineDash([6, 6]);
    ctx.strokeStyle = alpha(c.stroke, 0.45);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(CX, STAGE_Y - 2);
    ctx.lineTo(CX, TUBE_TOP + 6);
    ctx.stroke();
    ctx.restore();
  }

  _drawStageAndSpecimen(ctx, c, T) {
    // Stage platform with centre light aperture
    quillBody(ctx, CX - WALL - 16, STAGE_Y, (WALL + 16) * 2, 12, 4, T.darkMetal, { lw: 2.2 });
    // Glass slide resting on stage
    quillBody(ctx, CX - 42, STAGE_Y - 7, 84, 7, 2, T.glass, { lw: 1.6, fillAlpha: 0.85, rimCol: T.glassRim });
    // Off-axis specimen arrow pointing RIGHT from axis (x = CX -> CX + SPEC_LEN)
    this._drawHorizArrow(ctx, c, CX, SPEC_Y, SPEC_LEN, c.accent, 4.2, false);
  }

  _drawHorizArrow(ctx, c, xBase, y, dx, col, lw = 4.2, glow = false) {
    const xTip = xBase + dx;
    const dir = dx >= 0 ? 1 : -1;
    const headLen = clamp(Math.abs(dx) * 0.36, 9, 14);
    const headHalfH = headLen * 0.56;
    ctx.save();
    if (glow) {
      softGlow(ctx, (g) => { g.beginPath(); g.moveTo(xBase, y); g.lineTo(xTip, y); }, col, lw);
    }
    ctx.beginPath();
    ctx.moveTo(xBase, y);
    ctx.lineTo(xTip - dir * headLen * 0.65, y);
    ctx.strokeStyle = col;
    ctx.lineWidth = lw;
    ctx.lineCap = 'round';
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(xTip, y);
    ctx.lineTo(xTip - dir * headLen, y - headHalfH);
    ctx.lineTo(xTip - dir * headLen, y + headHalfH);
    ctx.closePath();
    ctx.fillStyle = col;
    ctx.fill();
    ctx.strokeStyle = darken(col, 0.38);
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(xBase, y, 3.4, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
    ctx.restore();
  }

  _drawRuler(ctx, c) {
    const rx = CX + WALL + WALL_T + 10;
    ctx.save();
    ctx.font = font(c, 700, 26, true);
    ctx.fillStyle = c.labelMuted;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.strokeStyle = alpha(c.labelMuted, 0.72);
    ctx.lineWidth = 2;
    for (let mm = 0; mm <= 100; mm += 10) {
      const y = OBJ_Y - mm * PX_PER_MM;
      const major = mm % 50 === 0;
      ctx.beginPath();
      ctx.moveTo(rx, y);
      ctx.lineTo(rx + (major ? 12 : 6), y);
      ctx.stroke();
      if (major) {
        ctx.fillStyle = mm === SHARP_MM ? c.label : c.labelMuted;
        ctx.fillText(`${mm} mm`, rx + 16, y);
      }
    }
    ctx.restore();
  }

  _drawRays(ctx, c, T) {
    const sy = this._screenY();
    const screenBlocking = this._screenOut < 0.5;
    const eyeY = lerp(EYE_Y_ALIGNED, EYE_Y_TOOFAR, this._eyeShift);
    const hasEye = !this._isBlindSetup() && this._eyepieceMode !== 'none';
    const topY = screenBlocking ? sy : (hasEye ? eyeY : TUBE_TOP + 6);

    const tipX = CX + SPEC_LEN;
    const p1 = [[tipX, SPEC_Y], [RAY1_LX, OBJ_Y], [this._ray1X(topY), topY]];
    const p2 = [[tipX, SPEC_Y], [RAY2_LX, OBJ_Y], [this._ray2X(topY), topY]];
    const pBase = [[CX, SPEC_Y], [CX, topY]];

    const u1 = clamp01(this._rayProg / 0.85);
    const u2 = clamp01((this._rayProg - 0.12) / 0.85);

    // Subtle axial base ray
    drawRaySegment(ctx, c, pBase, {
      tone: alpha(T.realRay1, 0.42),
      width: 2.2,
      progress: u1,
      arrow: false,
    });
    // Parallel -> Fo ray (c.s1)
    drawRaySegment(ctx, c, p1, {
      tone: T.realRay1,
      width: 3.2,
      progress: u1,
      arrow: true,
      arrowAt: 0.54,
    });
    // Centre ray (c.s4)
    drawRaySegment(ctx, c, p2, {
      tone: c.s4,
      width: 3.2,
      progress: u2,
      arrow: true,
      arrowAt: 0.58,
    });

    // When screen is removed, draw the floating real image at CROSS_Y and rays continuing above eyepiece
    if (!screenBlocking && this._rayProg > 0.72) {
      const pop = clamp01((this._rayProg - 0.72) / 0.28);
      ctx.save();
      ctx.globalAlpha = pop;
      this._drawHorizArrow(ctx, c, CX, CROSS_Y, -IMG_LEN, T.realImg, 4.4, true);
      ctx.restore();

      if (hasEye) {
        const hit1 = this._ray1X(eyeY);
        const hit2 = this._ray2X(eyeY);
        const exitTopY = Math.max(12, eyeY - 56);
        const dyExit = eyeY - exitTopY;
        // Exact thin-lens eyepiece refraction: slope_out = slope_in - (hitX - CX) / FE_PX.
        // In aligned mode (u_e = 132 < FE_PX = 134), rays exit nearly parallel (gently diverging).
        // In eyepiece-shifted mode (u_e = 176 > FE_PX = 134), rays genuinely converge above the eyepiece!
        const s1Out = this._ray1Slope() - (hit1 - CX) / FE_PX;
        const s2Out = this._ray2Slope() - (hit2 - CX) / FE_PX;
        const e1End = hit1 + s1Out * dyExit;
        const e2End = hit2 + s2Out * dyExit;
        const eProg = clamp01((this._rayProg - 0.65) / 0.35);
        drawRaySegment(ctx, c, [[hit1, eyeY], [e1End, exitTopY]], {
          tone: T.realRay1,
          width: 3,
          progress: eProg,
          arrow: true,
          arrowAt: 0.6,
        });
        drawRaySegment(ctx, c, [[hit2, eyeY], [e2End, exitTopY]], {
          tone: c.s4,
          width: 3,
          progress: eProg,
          arrow: true,
          arrowAt: 0.6,
        });
      }
    }
  }

  _drawObjective(ctx, c, T) {
    // Horizontal thin lens: rotate drawThinLens 90 deg so the slim biconvex arc sits horizontally across tube
    ctx.save();
    ctx.translate(CX, OBJ_Y);
    ctx.rotate(Math.PI / 2);
    drawThinLens(ctx, c, 0, 0, 114, { centerline: true, labelSize: 26 });
    ctx.restore();
    // Side brass mounts anchoring objective to inner walls
    quillBody(ctx, CX - WALL, OBJ_Y - 8, 25, 16, 4, T.brass, { lw: 1.8 });
    quillBody(ctx, CX + WALL - 25, OBJ_Y - 8, 25, 16, 4, T.brass, { lw: 1.8 });
  }

  _drawScreen(ctx, c, T) {
    const sy = this._screenY();
    const outShift = this._screenOut * (WALL + 146);
    if (this._screenOut >= 0.99) return;
    ctx.save();
    ctx.globalAlpha = 1 - this._screenOut * 0.9;
    ctx.translate(-outShift, 0);

    const x0 = CX - BAR_HALF_W;
    const y0 = sy - BAR_HALF_H;
    // Wall carrier tabs
    quillBody(ctx, x0 - 14, sy - 6, 15, 12, 3, T.brass, { lw: 1.8 });
    quillBody(ctx, CX + BAR_HALF_W - 1, sy - 6, 15, 12, 3, T.brass, { lw: 1.8 });
    // Frosted glass screen bar (4-layer Quill glass)
    quillBody(ctx, x0, y0, BAR_HALF_W * 2, BAR_HALF_H * 2, 7, T.glass, {
      shade: 0.14,
      hi: 0.65,
      lw: 2.2,
      rimCol: T.glassRim,
    });

    // Picture caught on the frosted screen
    const dist = Math.abs(this._hShown - SHARP_MM);
    const blur = clamp(dist / 35, 0, 1);
    if (dist < 1.2) {
      // Sharp magnified (1.5x) inverted arrow caught on frosted screen!
      this._drawHorizArrow(ctx, c, CX, sy, -IMG_LEN, T.realImg, 4.6, true);
    } else {
      // Realistic smear spanning actual ray landing zone on the frosted screen
      const x1 = this._ray1X(sy);
      const x2 = this._ray2X(sy);
      const xMin = Math.min(CX, x1, x2) - 4;
      const xMax = Math.max(CX, x1, x2) + 4;
      const midX = (xMin + xMax) / 2;
      const rx = Math.max(10, (xMax - xMin) / 2);
      const rnd = mulberry32(11);
      for (let i = 0; i < 4; i++) {
        const ox = (rnd() - 0.5) * rx * 0.45;
        const oy = (rnd() - 0.5) * 4;
        ctx.fillStyle = alpha(T.realImg, 0.15 + 0.1 * (1 - blur));
        ctx.beginPath();
        ctx.ellipse(midX + ox, sy + oy, rx * (0.65 + i * 0.12), 4.5 + blur * 3.5, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  _drawEyepiece(ctx, c, T) {
    const eyeY = lerp(EYE_Y_ALIGNED, EYE_Y_TOOFAR, this._eyeShift);
    const shifted = this._eyeShift > 0.35;
    // Eyepiece barrel + slim horizontal glass lens
    quillBody(ctx, CX - 58, eyeY - 18, 116, 36, 9, T.darkMetal, { lw: 2.2 });
    quillBody(ctx, CX - 66, eyeY - 24, 132, 10, 4, T.brass, { lw: 1.8 });
    ctx.save();
    ctx.translate(CX, eyeY);
    ctx.rotate(Math.PI / 2);
    drawThinLens(ctx, c, 0, 0, 96, { centerline: true, glow: this._eyepieceMode === 'aligned', labelSize: 26 });
    ctx.restore();
    // Subtle shift arrow indicator when shifted too far
    if (shifted) {
      drawArrowObj(ctx, c, CX + 78, EYE_Y_ALIGNED + 6, EYE_Y_ALIGNED - eyeY + 8, {
        tone: T.warn,
        width: 3.5,
      });
    }
  }

  _drawEyePreview(ctx, c, T) {
    // Compact circular "Eye view" disc on top-right showing what reaches the eyepiece
    const vx = 590, vy = 126, vr = 58;
    const rim = 8;
    ctx.save();
    ctx.beginPath();
    ctx.arc(vx, vy, vr + rim, 0, Math.PI * 2);
    ctx.fillStyle = T.darkMetal;
    ctx.fill();
    ctx.strokeStyle = darken(T.darkMetal, 0.45);
    ctx.lineWidth = 2.4;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(vx, vy, vr, 0, Math.PI * 2);
    const blocked = this._screenPresent;
    ctx.fillStyle = blocked
      ? mix(c.bgSurface, T.glass, 0.35)
      : (T.day ? lighten(c.bgSurface, 0.55) : lighten(c.waste, 0.68));
    ctx.fill();

    ctx.save();
    ctx.beginPath();
    ctx.arc(vx, vy, vr - 2, 0, Math.PI * 2);
    ctx.clip();
    if (blocked) {
      // Blank frosted glass (rays stopped by screen)
      ctx.strokeStyle = alpha(c.stroke, 0.3);
      ctx.lineWidth = 2;
      for (let i = -3; i <= 3; i++) {
        ctx.beginPath();
        ctx.moveTo(vx - vr, vy + i * 18 - 16);
        ctx.lineTo(vx + vr, vy + i * 18 + 16);
        ctx.stroke();
      }
    } else if (this._eyepieceMode === 'aligned') {
      // Sharp magnified inverted arrow!
      this._drawHorizArrow(ctx, c, vx + 32, vy, -68, c.s5, 6.5, true);
    } else {
      // Blurry lost smudge when eyepiece is too far
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = alpha(c.s5, 0.14);
        ctx.beginPath();
        ctx.ellipse(vx - 4 + (i - 1.5) * 9, vy + (i % 2 ? 4 : -4), 34, 15, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    ctx.beginPath();
    ctx.arc(vx, vy, vr, 0, Math.PI * 2);
    ctx.strokeStyle = darken(T.darkMetal, 0.5);
    ctx.lineWidth = 2.2;
    ctx.stroke();
    ctx.restore();

    const eyeCaption = blocked ? 'Blocked' : (this._eyepieceMode === 'aligned' ? 'Sharp view' : 'Blurry');
    const capBg = blocked ? c.bgSurface : (this._eyepieceMode === 'aligned' ? c.good : T.warn);
    pill(ctx, c, eyeCaption, vx, vy + vr + 30, { align: 'center', size: 26, bg: capBg, ink: inkOn(c, capBg) });
  }

  _drawTags(ctx, c, T) {
    const sy = this._screenY();
    const isSharp = Math.abs(this._hShown - SHARP_MM) < 1.2;
    // Objective tag (left)
    pill(ctx, c, 'Objective', 10, OBJ_Y, { align: 'left', size: 26, bg: c.bgSurface, ink: c.label });
    leader(ctx, 152, OBJ_Y, CX - WALL - WALL_T - 2, OBJ_Y, alpha(c.labelMuted, 0.72), 2);

    // Screen tag (left, tracks screen cleanly when present; zero overlap with tube wall)
    if (this._screenPresent && this._screenOut < 0.5) {
      const tagY = clamp(sy, 138, 286);
      const txt = isSharp ? '50 mm sharp' : `${Math.round(this._hShown)} mm`;
      const bg = isSharp ? T.realImg : c.bgSurface;
      const box = pill(ctx, c, txt, 10, tagY, { align: 'left', size: 26, bg, ink: inkOn(c, bg) });
      leader(ctx, box.x0 + box.w + 4, tagY, CX - WALL - WALL_T - 2, sy, alpha(c.labelMuted, 0.72), 2);
    }

    // Specimen label (bottom-right)
    pill(ctx, c, 'Specimen', CX + WALL + 32, STAGE_Y - 4, { align: 'left', size: 26, bg: c.accent, ink: inkOn(c, c.accent) });
    leader(ctx, CX + WALL + 28, STAGE_Y - 4, CX + SPEC_LEN + 6, SPEC_Y, alpha(c.labelMuted, 0.72), 2);

    // Eyepiece label ONLY when not in blind setup!
    if (!this._isBlindSetup() && this._eyepieceMode !== 'none') {
      const eyeY = lerp(EYE_Y_ALIGNED, EYE_Y_TOOFAR, this._eyeShift);
      const eTagY = clamp(eyeY, 44, 96);
      const eBox = pill(ctx, c, 'Eyepiece', 10, eTagY, { align: 'left', size: 26, bg: c.bgSurface, ink: c.label });
      leader(ctx, eBox.x0 + eBox.w + 4, eTagY, CX - 68, eyeY, alpha(c.labelMuted, 0.72), 2);
    }
  }
}
