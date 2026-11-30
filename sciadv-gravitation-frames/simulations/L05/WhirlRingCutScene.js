// WhirlRingCutScene.js - Side-by-side simultaneous cut of a whirled ring's thread
// (left, top-down matte lab bench) and the Sun's gravitational pull on Earth
// (right, deep-space starfield). Beat 0 auto-plays circling -> simultaneous cut at +0.55 rad
// -> constant-velocity tangent flight with full-length unfaded velocity arrows (alpha = 1.0).
// Zero g or mg; zero outdoor sky/grass.
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  mix, alpha, darken, luma, rr, clamp01,
} from 'simulations/base/kit/SimLook.js';
import { indicate } from 'simulations/base/kit/SimFocus.js';
import { dur, reducedMotion } from 'simulations/base/kit/SimAnim.js';
import {
  RING_R, orbitPoint, threadUnit, drawPivot, drawRing, drawThread, drawFray,
  drawKeptPath, drawRightAngle, tangentFlyOff, drawSpaceBackdrop, drawSun, drawEarthGlobe,
} from '../shared/FramesSpace.js';
import { drawArrow, drawBadgePill, arrowCol } from '../shared/FramesArrows.js';

const W = 680;
const H = 440;
const TAU = Math.PI * 2;

const PRE_DUR = 0.8;      // anticlockwise circling before cut (s)
const FLY_DUR = 1.8;      // constant-velocity tangent flight after cut (s)
const TOTAL_DUR = PRE_DUR + FLY_DUR; // 2.6 s
const PULL_FADE = 0.2;    // pull arrow fade duration on cut (s)
const CUT_ANGLE = 0.55;   // rad (+0.55 -> CCW tangent (+0.523, -0.853) into open upper-right!)
const PRE_ARC = 1.25;     // rad traversed CCW before cut
const FLY_SPEED = 62;     // px/s -> 111.6 px straight flight inside panel
const VEL_LEN = 56;       // constant velocity arrow length (px), NEVER fades!
const PULL_LEN = 42;      // pre-cut / ghosted inward pull arrow length (px)
const ORBIT_R = 82;
const FOCUS_PULSE_S = 0.65;

const PANELS = [
  { key: 'ring',  title: 'Your ring', x: 12,  y: 50, w: 322, h: 378, cx: 126, cy: 302 },
  { key: 'earth', title: 'The Earth', x: 346, y: 50, w: 322, h: 378, cx: 460, cy: 302 },
];

const MAP3 = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
];

const FOCUS_IDS = [
  'ring-flight',
  'earth-flight',
  'vel-arrow',
  'kept-circles',
  'tangent-traces',
  'centripetal-arrow',
  'sun-pivot',
  'finger-pivot',
];

export class WhirlRingCutScene extends SimScene {
  static WIDTH = W;
  static HEIGHT = H;
  static CONTINUOUS = false;
  static CONTROLS_IN_SIGHT = true;
  static SETTING = 'none';
  static IRIS = false;
  static NOTE_STAGE = -1;
  static BEAT_STEP_MAP = MAP3;
  static FOCUS_IDS = FOCUS_IDS;
  static ARIA_LABEL =
    'Two side-by-side panels: a ring on a lab bench on the left and Earth orbiting the Sun in deep space on the right. Both circle anticlockwise, then the thread snaps and the Sun pull switches off together. Neither flies radially outward; both travel straight along their tangents at constant velocity with unfaded velocity arrows.';

  static CONTROLS = [
    { type: 'button', id: 'replay', label: 'Replay cut' },
  ];

  constructor(container, config) {
    super(container, config);
    this._t = TOTAL_DUR;         // current timeline position in [0..TOTAL_DUR]
    this._playing = false;
    this._pulseT = FOCUS_PULSE_S; // beat 1 / beat 2 focus highlight pulse
    this._narrFocus = { narrated: false, on: new Set(), held: new Set(), since: 0 };
  }

  narrationFocus(f) {
    this._narrFocus = {
      narrated: !!f?.narrated,
      on: new Set(f?.on || []),
      held: new Set(f?.held || []),
      since: this.clock,
    };
    this.animateFor?.(750);
  }

  _isFocused(id) {
    return this._narrFocus.narrated && this._narrFocus.on.has(id);
  }

  enter(stage) {
    const still = reducedMotion();
    if (stage === 0) {
      if (still) {
        this._t = TOTAL_DUR;
        this._playing = false;
      } else {
        this._t = 0;
        this._playing = true;
        this.animateFor?.(3000);
      }
      this._pulseT = FOCUS_PULSE_S;
    } else {
      // Beat 1 & Beat 2 land settled post-cut with a crisp focus pulse
      this._t = TOTAL_DUR;
      this._playing = false;
      this._pulseT = still ? FOCUS_PULSE_S : 0;
      if (!still) this.animateFor?.(900);
    }
  }

  _replay() {
    if (this._playing) return;
    if (reducedMotion()) {
      this._t = TOTAL_DUR;
      this._playing = false;
      return;
    }
    this._t = 0;
    this._playing = true;
    this._pulseT = FOCUS_PULSE_S;
    this.animateFor?.(3000);
    this.requestUiUpdate?.();
  }

  update(d) {
    if (this._playing) {
      const scale = TOTAL_DUR / Math.max(0.01, dur(TOTAL_DUR));
      this._t = Math.min(TOTAL_DUR, this._t + d * scale);
      if (this._t >= TOTAL_DUR) {
        this._t = TOTAL_DUR;
        this._playing = false;
        this.requestUiUpdate?.();
      }
    } else if (this._pulseT < FOCUS_PULSE_S) {
      this._pulseT = Math.min(FOCUS_PULSE_S, this._pulseT + d);
    }
  }

  busy() {
    if (this._playing) return true;
    if (this._pulseT < FOCUS_PULSE_S) return true;
    if (this._narrFocus.narrated && (this.clock - this._narrFocus.since) < FOCUS_PULSE_S) return true;
    return false;
  }

  onControlChange(id, v) {
    if (!this._guard(id)) return;
    if (id === 'replay' && v) this._replay();
  }

  pointerDown(p) {
    for (const P of PANELS) {
      if (p.x >= P.x && p.x <= P.x + P.w && p.y >= P.y && p.y <= P.y + P.h) {
        this._replay();
        return true;
      }
    }
    return false;
  }

  _drawOuterFrame(ctx, c) {
    const day = luma(c.bgDeep) > 0.5;
    ctx.fillStyle = day ? mix(c.bgDeep, c.bgSurface, 0.35) : darken(c.bgDeep, 0.16);
    ctx.fillRect(0, 0, W, H);
  }

  _drawBenchPanelBg(ctx, c, P) {
    const day = luma(c.bgDeep) > 0.5;
    const matBase = day ? mix(c.bgSurface, c.bgDeep, 0.22) : mix(c.bgDeep, c.bgSurface, 0.44);
    ctx.save();
    rr(ctx, P.x, P.y, P.w, P.h, 14);
    ctx.fillStyle = matBase;
    ctx.fill();
    ctx.clip();
    const gridCol = alpha(c.stroke, day ? 0.14 : 0.19);
    ctx.strokeStyle = gridCol;
    ctx.lineWidth = 2;
    for (let x = P.x + 32; x < P.x + P.w; x += 36) {
      ctx.beginPath();
      ctx.moveTo(x, P.y);
      ctx.lineTo(x, P.y + P.h);
      ctx.stroke();
    }
    for (let y = P.y + 32; y < P.y + P.h; y += 36) {
      ctx.beginPath();
      ctx.moveTo(P.x, y);
      ctx.lineTo(P.x + P.w, y);
      ctx.stroke();
    }
    ctx.restore();
    rr(ctx, P.x, P.y, P.w, P.h, 14);
    ctx.strokeStyle = alpha(c.stroke, 0.55);
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }

  _drawSpacePanelBg(ctx, c, P) {
    ctx.save();
    rr(ctx, P.x, P.y, P.w, P.h, 14);
    ctx.clip();
    drawSpaceBackdrop(ctx, c, { x: P.x, y: P.y, w: P.w, h: P.h, stars: 34, seed: 53 });
    ctx.restore();
    rr(ctx, P.x, P.y, P.w, P.h, 14);
    ctx.strokeStyle = alpha(c.stroke, 0.65);
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }

  _drawFocusRing(ctx, c, x, y, w, h, r = 14) {
    const u = clamp01((this.clock - this._narrFocus.since) / FOCUS_PULSE_S);
    const ind = indicate(u, 0.08);
    const pad = 4 + ind.k * 4;
    ctx.save();
    rr(ctx, x - pad, y - pad, w + pad * 2, h + pad * 2, r + 4);
    ctx.strokeStyle = alpha(c.accent, 0.32 + 0.3 * ind.k);
    ctx.lineWidth = 4;
    ctx.stroke();
    rr(ctx, x - pad, y - pad, w + pad * 2, h + pad * 2, r + 4);
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
  }

  draw(ctx, c) {
    this._drawOuterFrame(ctx, c);

    const t = this._t;
    const preCut = t < PRE_DUR;
    const pulseK = this._pulseT < FOCUS_PULSE_S ? indicate(this._pulseT / FOCUS_PULSE_S, 0.12).k : 0;

    for (const P of PANELS) {
      this._drawPanel(ctx, c, P, t, preCut, pulseK);
    }

    // Top status pill (>= 26 px) with smooth crossfade across cut & post-cut transitions
    if (this.stage === 1 && !this._playing) {
      drawBadgePill(ctx, c, 'Kept circles vs tangents', W / 2, 24, { bg: c.accent, size: 26 });
    } else if (this.stage === 2 && !this._playing) {
      drawBadgePill(ctx, c, 'Centripetal pull (90\u00b0)', W / 2, 24, { bg: arrowCol(c, 'tension'), size: 26 });
    } else if (t < PRE_DUR) {
      drawBadgePill(ctx, c, 'Circling together...', W / 2, 24, { bg: c.raised, size: 26 });
    } else if (t < PRE_DUR + 0.28) {
      const u = clamp01((t - PRE_DUR) / 0.28);
      drawBadgePill(ctx, c, 'Circling together...', W / 2, 24, { bg: c.raised, size: 26, alpha: 1 - u });
      drawBadgePill(ctx, c, 'Cut! Both pulls off', W / 2, 24, { bg: c.bad, size: 26, alpha: u });
    } else if (t < PRE_DUR + 0.38) {
      drawBadgePill(ctx, c, 'Cut! Both pulls off', W / 2, 24, { bg: c.bad, size: 26 });
    } else if (t < PRE_DUR + 0.66) {
      const u = clamp01((t - (PRE_DUR + 0.38)) / 0.28);
      drawBadgePill(ctx, c, 'Cut! Both pulls off', W / 2, 24, { bg: c.bad, size: 26, alpha: 1 - u });
      drawBadgePill(ctx, c, 'Straight along the tangent', W / 2, 24, { bg: arrowCol(c, 'velocity'), size: 26, alpha: u });
    } else {
      drawBadgePill(ctx, c, 'Straight along the tangent', W / 2, 24, { bg: arrowCol(c, 'velocity'), size: 26 });
    }
  }

  _drawPanel(ctx, c, P, t, preCut, pulseK) {
    const isRing = P.key === 'ring';
    if (isRing) this._drawBenchPanelBg(ctx, c, P);
    else this._drawSpacePanelBg(ctx, c, P);

    // Panel title badge (top-left, >= 26 px)
    drawBadgePill(ctx, c, P.title, P.x + 84, P.y + 26, {
      bg: isRing ? c.raised : c.s1,
      size: 26,
      frame: { x: P.x + 4, y: P.y + 4, w: P.w - 8, h: P.h - 8 },
    });

    const cutPt = orbitPoint(P.cx, P.cy, ORBIT_R, CUT_ANGLE);
    const cutTu = threadUnit(cutPt, { x: P.cx, y: P.cy });
    const cutTx = Math.sin(CUT_ANGLE);
    const cutTy = -Math.cos(CUT_ANGLE);

    // 1. Dashed kept circle (highlighted on Beat 1 or focus.kept-circles)
    const keptLit = (!this._playing && this.stage === 1) || this._isFocused('kept-circles');
    drawKeptPath(ctx, c, P.cx, P.cy, ORBIT_R, {
      alpha: keptLit ? 0.96 : (isRing ? 0.65 : 0.72),
      width: keptLit ? 4 + pulseK * 1.5 : 2.5,
      dash: [8, 6],
    });
    if (this._isFocused('kept-circles')) {
      this._drawFocusRing(ctx, c, P.cx - ORBIT_R - 6, P.cy - ORBIT_R - 6, ORBIT_R * 2 + 12, ORBIT_R * 2 + 12, ORBIT_R + 6);
    }

    // 2. Current body pose (pre-cut CCW orbit vs post-cut straight tangent flight)
    let bodyX, bodyY, velTx, velTy, pullTu;
    if (preCut) {
      const u = clamp01(t / PRE_DUR);
      const ang = CUT_ANGLE + (1 - u) * PRE_ARC; // CCW approach to CUT_ANGLE
      const pt = orbitPoint(P.cx, P.cy, ORBIT_R, ang);
      bodyX = pt.x;
      bodyY = pt.y;
      velTx = Math.sin(ang);
      velTy = -Math.cos(ang);
      pullTu = threadUnit(pt, { x: P.cx, y: P.cy });
    } else {
      const dtCut = t - PRE_DUR;
      const fly = tangentFlyOff(P.cx, P.cy, ORBIT_R, CUT_ANGLE, FLY_SPEED, dtCut, true);
      bodyX = fly.x;
      bodyY = fly.y;
      velTx = fly.tx;
      velTy = fly.ty;
      pullTu = cutTu;
    }

    // 3. Thread (left panel only: taut pre-cut, frayed cut ends post-cut)
    if (isRing) {
      const rim = { x: cutPt.x + cutTu.x * (RING_R + 1), y: cutPt.y + cutTu.y * (RING_R + 1) };
      if (preCut) {
        const curRim = { x: bodyX + pullTu.x * (RING_R + 1), y: bodyY + pullTu.y * (RING_R + 1) };
        drawThread(ctx, c, P.cx, P.cy, curRim.x, curRim.y, { slack: 0, t: 0, width: 3 });
      } else {
        const end = drawThread(ctx, c, P.cx, P.cy, rim.x, rim.y, { cutAt: 0.62, t: 0, width: 3 });
        drawFray(ctx, c, end.x, end.y, end.ang, 10, 0);
        // Short severed stub travelling on the ring
        const flyRim = { x: bodyX + cutTu.x * 16, y: bodyY + cutTu.y * 16 };
        const stubEnd = { x: flyRim.x + cutTu.x * 12, y: flyRim.y + cutTu.y * 12 };
        drawThread(ctx, c, flyRim.x, flyRim.y, stubEnd.x, stubEnd.y, { t: 0, width: 2.5 });
        drawFray(ctx, c, stubEnd.x, stubEnd.y, Math.atan2(cutTu.y, cutTu.x), 7, 0);
      }
    }

    // 4. Pivot: finger (left) or chunky Quill Sun r=26 (right)
    if (isRing) {
      drawPivot(ctx, c, P.cx, P.cy, 'finger');
      if (this._isFocused('finger-pivot')) {
        this._drawFocusRing(ctx, c, P.cx - 24, P.cy - 24, 48, 48, 24);
      }
    } else {
      drawSun(ctx, c, { cx: P.cx, cy: P.cy, r: 26, rays: 8 });
      if (this._isFocused('sun-pivot')) {
        this._drawFocusRing(ctx, c, P.cx - 38, P.cy - 38, 76, 76, 38);
      }
    }

    // 5. Straight tangent flight trace (post-cut)
    if (!preCut) {
      const traceLit = (!this._playing && this.stage === 1) || this._isFocused('tangent-traces');
      ctx.save();
      ctx.strokeStyle = arrowCol(c, 'velocity');
      ctx.lineWidth = traceLit ? 5 + pulseK * 1.5 : 3.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cutPt.x, cutPt.y);
      ctx.lineTo(bodyX, bodyY);
      ctx.stroke();
      ctx.fillStyle = arrowCol(c, 'velocity');
      ctx.beginPath();
      ctx.arc(cutPt.x, cutPt.y, 4.5, 0, TAU);
      ctx.fill();
      ctx.restore();

      if (this._isFocused('tangent-traces')) {
        this._drawFocusRing(
          ctx, c,
          Math.min(cutPt.x, bodyX) - 10, Math.min(cutPt.y, bodyY) - 10,
          Math.abs(bodyX - cutPt.x) + 20, Math.abs(bodyY - cutPt.y) + 20, 12,
        );
      }
    }

    // 6. Body: steel ring (r=15) or chunky Quill Earth (r=14)
    const bodyR = isRing ? 15 : 14;
    if (isRing) {
      drawRing(ctx, c, bodyX, bodyY, bodyR);
    } else {
      drawEarthGlobe(ctx, c, { cx: bodyX, cy: bodyY, r: bodyR });
    }
    const flightId = isRing ? 'ring-flight' : 'earth-flight';
    if (this._isFocused(flightId)) {
      this._drawFocusRing(ctx, c, bodyX - 24, bodyY - 24, 48, 48, 24);
    }

    // 7. Inward pull arrow (solid pre-cut -> fades over 0.2 s on cut; ghosted alpha 0.72 + 90 deg on Beat 2!)
    const activePullA = preCut ? 1 : clamp01(1 - (t - PRE_DUR) / PULL_FADE);
    if (activePullA > 0.02) {
      const px0 = (preCut ? bodyX : cutPt.x) + pullTu.x * (bodyR + 2);
      const py0 = (preCut ? bodyY : cutPt.y) + pullTu.y * (bodyR + 2);
      drawArrow(ctx, c, {
        x: px0, y: py0,
        angle: Math.atan2(pullTu.y, pullTu.x),
        length: PULL_LEN,
        kind: 'tension',
        width: 10,
        dot: false,
        alpha: activePullA,
      });
      if (preCut) {
        drawRightAngle(ctx, c, bodyX, bodyY, pullTu, { x: velTx, y: velTy }, mix(c.gold, c.s7, 0.5), 12);
      }
    } else if (!this._playing && this.stage === 2) {
      // Beat 2: ghosted pre-cut inward pull arrow (alpha 0.72) + crisp 90 deg square!
      const px0 = cutPt.x + cutTu.x * 6;
      const py0 = cutPt.y + cutTu.y * 6;
      const pa = drawArrow(ctx, c, {
        x: px0, y: py0,
        angle: Math.atan2(cutTu.y, cutTu.x),
        length: PULL_LEN,
        kind: 'tension',
        width: 10,
        dot: false,
        alpha: 0.72 + 0.18 * pulseK,
      });
      drawRightAngle(ctx, c, cutPt.x, cutPt.y, cutTu, { x: cutTx, y: cutTy }, c.gold, 14);
      if (this._isFocused('centripetal-arrow')) {
        this._drawFocusRing(
          ctx, c,
          Math.min(px0, pa.tip.x) - 12, Math.min(py0, pa.tip.y) - 12,
          Math.abs(pa.tip.x - px0) + 24, Math.abs(pa.tip.y - py0) + 24, 12,
        );
      }
    }

    // 8. Velocity arrow: ALWAYS full-length 56 px and alpha = 1.0 throughout flight and at rest!
    const vx0 = bodyX + velTx * (bodyR + 2);
    const vy0 = bodyY + velTy * (bodyR + 2);
    const va = drawArrow(ctx, c, {
      x: vx0, y: vy0,
      angle: Math.atan2(velTy, velTx),
      length: VEL_LEN,
      kind: 'velocity',
      width: 10,
      dot: false,
      alpha: 1,
    });
    if (this._isFocused('vel-arrow')) {
      this._drawFocusRing(
        ctx, c,
        Math.min(vx0, va.tip.x) - 12, Math.min(vy0, va.tip.y) - 12,
        Math.abs(va.tip.x - vx0) + 24, Math.abs(va.tip.y - vy0) + 24, 12,
      );
    }

    // 9. Clean contextual in-panel badges (strictly >= 26 px, zero overlap!)
    if (!this._playing && this.stage === 1) {
      drawBadgePill(ctx, c, 'Tangent', P.x + P.w - 78, P.y + 84, {
        bg: arrowCol(c, 'velocity'),
        size: 26,
        frame: { x: P.x + 6, y: P.y + 4, w: P.w - 12, h: P.h - 8 },
      });
      drawBadgePill(ctx, c, 'Kept circle', P.cx, P.y + P.h - 24, {
        bg: c.raised,
        size: 26,
        frame: { x: P.x + 6, y: P.y + 4, w: P.w - 12, h: P.h - 8 },
      });
    } else if (!this._playing && this.stage === 2) {
      drawBadgePill(ctx, c, '90\u00b0', cutPt.x + 48, cutPt.y - 2, {
        bg: c.raised,
        size: 26,
        frame: { x: P.x + 6, y: P.y + 4, w: P.w - 12, h: P.h - 8 },
      });
      if (isRing) {
        drawBadgePill(ctx, c, 'Centripetal pull', P.cx + 34, P.y + P.h - 24, {
          bg: arrowCol(c, 'tension'),
          size: 26,
          frame: { x: P.x + 6, y: P.y + 4, w: P.w - 12, h: P.h - 8 },
        });
      }
    } else if (!preCut) {
      const velTagA = clamp01((t - PRE_DUR) / 0.25);
      drawBadgePill(ctx, c, 'Velocity', P.x + P.w - 78, P.y + 84, {
        bg: arrowCol(c, 'velocity'),
        size: 26,
        alpha: velTagA,
        frame: { x: P.x + 6, y: P.y + 4, w: P.w - 12, h: P.h - 8 },
      });
    }

    // Cut burst ring right at t = PRE_DUR..PRE_DUR+0.35
    const flash = t - PRE_DUR;
    if (flash >= 0 && flash <= 0.35) {
      const k = flash / 0.35;
      ctx.save();
      ctx.strokeStyle = alpha(c.warning, 0.7 * (1 - k));
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(cutPt.x, cutPt.y, 8 + 20 * k, 0, TAU);
      ctx.stroke();
      ctx.restore();
    }
  }

  testState() {
    const preCut = this._t < PRE_DUR;
    const dtCut = Math.max(0, this._t - PRE_DUR);
    const P = PANELS[0];
    const cutPt = orbitPoint(P.cx, P.cy, ORBIT_R, CUT_ANGLE);
    const fly = tangentFlyOff(P.cx, P.cy, ORBIT_R, CUT_ANGLE, FLY_SPEED, dtCut, true);
    const cross = Math.abs((fly.x - cutPt.x) * fly.ty - (fly.y - cutPt.y) * fly.tx);
    return {
      stage: this.stage,
      playing: this._playing,
      t: +this._t.toFixed(2),
      preCut,
      velAlpha: 1,
      velLen: VEL_LEN,
      pullAlpha: preCut ? 1 : +clamp01(1 - dtCut / PULL_FADE).toFixed(2),
      ghostPull: !this._playing && this.stage === 2,
      flightDist: +(FLY_SPEED * dtCut).toFixed(1),
      straight: cross < 0.01,
      focusIds: FOCUS_IDS,
    };
  }
}
