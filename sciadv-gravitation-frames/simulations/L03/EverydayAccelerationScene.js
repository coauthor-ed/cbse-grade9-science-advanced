// EverydayAccelerationScene.js - Three side-by-side Quill panels (Book 2.6 Reflect & Discuss):
// Lift starting upward (0 -> 6 m/s), Braking car (12 -> 0 m/s, zero stub at rest), and
// Thrown ball (+20 -> 0 -> -20 m/s smooth parabola y = 20t - 5t², STRICTLY ZERO apex freeze!).
// Maps 5 host steps (3 beats + 2 inline asks) AND 3-step fallback. Zero g/mg anywhere.
// Focus IDs: lift-panel, car-panel, ball-panel, apex-tag.
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  W, mix, alpha, darken, luma, inkOn, font, rr, clamp, lerp,
} from 'simulations/base/kit/SimLook.js';
import { reducedMotion } from 'simulations/base/kit/SimAnim.js';
import { drawBall } from 'simulations/base/kit/SimApparatus.js';
import { drawLiftCar, drawToyRampCar } from '../shared/FramesVehicles.js';
import { drawArrow, drawBadgePill } from '../shared/FramesArrows.js';

const STAGE_W = W;
const STAGE_H = 440;
const MINUS = '\u2212';
const UP = '\u2191';
const DOWN = '\u2193';
const RIGHT = '\u2192';

// 5 host steps: 0 = Beat 0 Lift, 1 = Beat 1 Car, 2 = Ask 1 Car hold, 3 = Beat 2 Ball, 4 = Ask 2 Ball hold
const MAP5 = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
  [{ idx: 3, dwellMs: null }],
  [{ idx: 4, dwellMs: null }],
];
const MAP3 = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 3, dwellMs: null }],
];

// Bounded run durations (s)
const DUR_LIFT = 1.8;   // t_phys 0..3 s: y = t², v = 2t (0 -> 6 m/s)
const DUR_CAR = 2.0;    // t_phys 0..4 s: x = 12t - 1.5t², v = 12 - 3t (12 -> 0 m/s)
const DUR_BALL = 2.4;   // t_phys 0..4 s: y = 20t - 5t², v = 20 - 10t (+20 -> 0 -> -20 m/s, ZERO apex hold)

// Three equal triptych panels inside 680x440
const PANELS = [
  { id: 'lift', narr: 'lift-panel', title: 'Lift',        x: 8,   y: 12, w: 212, h: 416 },
  { id: 'car',  narr: 'car-panel',  title: 'Braking car', x: 234, y: 12, w: 212, h: 416 },
  { id: 'ball', narr: 'ball-panel', title: 'Thrown ball', x: 460, y: 12, w: 212, h: 416 },
];

export class EverydayAccelerationScene extends SimScene {
  static WIDTH = STAGE_W;
  static HEIGHT = STAGE_H;
  static CONTINUOUS = false;
  static CONTROLS_IN_SIGHT = true;
  static SETTING = 'none';
  static IRIS = false;
  static BEAT_STEP_MAP = MAP5;
  static BEAT_MAPS = {
    5: MAP5,
    3: MAP3,
  };
  static FOCUS_IDS = [
    'lift-panel',
    'car-panel',
    'ball-panel',
    'apex-tag',
  ];
  static CONTROLS = [
    { type: 'button', id: 'play_all', label: 'Play All' },
    { type: 'button', id: 'lift', label: 'Lift' },
    { type: 'button', id: 'car', label: 'Car' },
    { type: 'button', id: 'ball', label: 'Ball' },
  ];
  static ARIA_LABEL =
    'Three illustrated side-by-side panels: a lift accelerating upward from 0 to 6 m/s, a car braking smoothly from 12 to 0 m/s, and a ball thrown straight up following a smooth parabola through 0 m/s at the top without pausing.';

  constructor(container, config) {
    super(container, config);
    // Per-panel state: { u (0..1 progress), running (bool) }
    this._p = {
      lift: { u: 1, running: false },
      car:  { u: 0, running: false },
      ball: { u: 0, running: false },
    };
    this._activePanel = 'lift';
    this._narr = null;
  }

  enter(stage) {
    const still = reducedMotion();
    this._stopAll();

    if (stage === 0) {
      // Beat 0: Lift auto-plays 0 -> 6 m/s; Car & Ball wait softly dimmed
      this._activePanel = 'lift';
      this._p.car.u = 0;
      this._p.ball.u = 0;
      this._startPanel('lift', still);
    } else if (stage === 1) {
      // Beat 1: Car auto-plays 12 -> 0 m/s; Lift rests at top; Ball waits
      this._activePanel = 'car';
      this._p.lift.u = 1;
      this._p.ball.u = 0;
      this._startPanel('car', still);
    } else if (stage === 2) {
      // Ask 1: Hold Car highlighted at rest (0 m/s, no stub); tap still replays
      this._activePanel = 'car';
      this._p.lift.u = 1;
      this._p.car.u = 1;
      this._p.ball.u = 0;
    } else if (stage === 3) {
      // Beat 2: Ball auto-plays smooth parabola +20 -> 0 -> -20 m/s (ZERO pause at apex!)
      this._activePanel = 'ball';
      this._p.lift.u = 1;
      this._p.car.u = 1;
      this._startPanel('ball', still);
    } else {
      // Ask 2 (stage 4): Hold Ball highlighted at rest with dotted arc + Top: 0 m/s marker
      this._activePanel = 'ball';
      this._p.lift.u = 1;
      this._p.car.u = 1;
      this._p.ball.u = 1;
    }
  }

  _stopAll() {
    for (const id of ['lift', 'car', 'ball']) {
      this._p[id].running = false;
    }
  }

  _durOf(id) {
    return id === 'lift' ? DUR_LIFT : id === 'car' ? DUR_CAR : DUR_BALL;
  }

  _startPanel(id, instant = false) {
    const st = this._p[id];
    if (!st) return;
    if (instant) {
      st.u = 1;
      st.running = false;
      return;
    }
    st.u = 0;
    st.running = true;
    this.animateFor?.(Math.ceil(this._durOf(id) * 1000) + 350);
  }

  onControlChange(id) {
    const still = reducedMotion();
    if (id === 'play_all') {
      this._activePanel = 'all';
      this._startPanel('lift', still);
      this._startPanel('car', still);
      this._startPanel('ball', still);
    } else if (id === 'lift' || id === 'car' || id === 'ball') {
      this._activePanel = id;
      this._startPanel(id, still);
    }
    this.requestUiUpdate?.();
  }

  pointerDown(p) {
    for (const pan of PANELS) {
      if (p.x >= pan.x && p.x <= pan.x + pan.w && p.y >= pan.y && p.y <= pan.y + pan.h) {
        this._activePanel = pan.id;
        this._startPanel(pan.id, reducedMotion());
        this.requestUiUpdate?.();
        return true;
      }
    }
    return false;
  }

  narrationFocus(f) {
    if (f?.narrated) {
      this._narr = { on: new Set(f.on || []), held: new Set(f.held || []) };
    } else {
      this._narr = null;
    }
    this.animateFor?.(350);
  }

  _focusOn(id) {
    return Boolean(this._narr && this._narr.on.has(id));
  }

  update(d) {
    for (const id of ['lift', 'car', 'ball']) {
      const st = this._p[id];
      if (!st.running) continue;
      st.u = Math.min(1, st.u + d / this._durOf(id));
      if (st.u >= 1) {
        st.u = 1;
        st.running = false;
      }
    }
  }

  busy() {
    return this._p.lift.running || this._p.car.running || this._p.ball.running;
  }

  _panelActive(id) {
    return this._activePanel === 'all' || this._activePanel === id || this._p[id].running;
  }

  draw(ctx, c) {
    this._drawNeutralBackdrop(ctx, c);

    for (const pan of PANELS) {
      const active = this._panelActive(pan.id);
      const panelAlpha = active ? 1 : 0.64;
      this._drawPanelShell(ctx, c, pan, active, panelAlpha);

      ctx.save();
      ctx.globalAlpha = panelAlpha;
      if (pan.id === 'lift') this._drawLiftContent(ctx, c, pan);
      else if (pan.id === 'car') this._drawCarContent(ctx, c, pan);
      else this._drawBallContent(ctx, c, pan);
      ctx.restore();

      this._drawFocusHalo(ctx, c, pan.narr, pan.x - 3, pan.y - 3, pan.w + 6, pan.h + 6, 18);
    }
  }

  _drawNeutralBackdrop(ctx, c) {
    const day = luma(c.bgDeep) > 0.5;
    ctx.save();
    ctx.fillStyle = mix(c.bgSurface, c.bgDeep, day ? 0.24 : 0.45);
    ctx.fillRect(0, 0, STAGE_W, STAGE_H);
    ctx.restore();
  }

  _drawPanelShell(ctx, c, pan, active, aVal) {
    const day = luma(c.bgDeep) > 0.5;
    ctx.save();
    ctx.globalAlpha = aVal;

    // Chunky Quill panel with bottom lip
    rr(ctx, pan.x, pan.y + 4, pan.w, pan.h, 16);
    ctx.fillStyle = darken(c.bgSurface, day ? 0.22 : 0.4);
    ctx.fill();

    rr(ctx, pan.x, pan.y, pan.w, pan.h, 16);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();

    // Inner recessed illustration window
    rr(ctx, pan.x + 10, pan.y + 52, pan.w - 20, 260, 12);
    ctx.fillStyle = mix(c.bgDeep, c.bgSurface, day ? 0.58 : 0.35);
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.55);
    ctx.lineWidth = 2;
    ctx.stroke();

    // Panel rim
    rr(ctx, pan.x, pan.y, pan.w, pan.h, 16);
    ctx.strokeStyle = active ? c.accent : c.stroke;
    ctx.lineWidth = active ? 3.5 : 2.5;
    ctx.stroke();

    // Title
    ctx.font = font(c, 800, 26, true);
    ctx.fillStyle = active ? c.label : c.labelMuted;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(pan.title, pan.x + pan.w / 2, pan.y + 30);
    ctx.restore();
  }

  // ---- Panel 1: Lift starting upward (y = t², v = 2t, t = 0..3 s) ----
  _drawLiftContent(ctx, c, pan) {
    const u = this._p.lift.u;
    const tPhys = u * 3.0;           // 0..3 s
    const yM = tPhys * tPhys;        // 0..9 m
    const v = 2 * tPhys;             // 0..6 m/s

    const shaftTop = pan.y + 62;
    const shaftBot = pan.y + 302;
    const floorY = lerp(pan.y + 294, pan.y + 186, yM / 9.0);
    const carCx = pan.x + pan.w * 0.43;

    // Subtle floor level ticks on shaft wall
    ctx.save();
    ctx.strokeStyle = alpha(c.stroke, 0.4);
    ctx.lineWidth = 2;
    for (let f = 0; f <= 3; f++) {
      const fy = lerp(pan.y + 294, pan.y + 186, f / 3);
      ctx.beginPath();
      ctx.moveTo(pan.x + 16, fy);
      ctx.lineTo(pan.x + 28, fy);
      ctx.stroke();
    }
    ctx.restore();

    drawLiftCar(ctx, c, {
      cx: carCx,
      floorY,
      w: 84,
      h: 96,
      shaftTop,
      shaftBot,
      tone: 1,
      showScale: false,
      showShaft: true,
    });

    // Growing upward velocity arrow beside lift car (teal velocity token)
    if (v > 0.15) {
      const arrowLen = clamp(v * 13.5, 16, 84);
      const ax = pan.x + pan.w - 30;
      const ay = floorY - 22;
      drawArrow(ctx, c, {
        x: ax,
        y: ay,
        angle: -Math.PI / 2,
        length: arrowLen,
        kind: 'velocity',
        width: 11,
      });
    }

    const vTxt = v < 0.05 ? '0 m/s' : `${Math.round(v)} m/s ${UP}`;
    this._drawReadoutFoot(ctx, c, pan, vTxt, '+2 m/s per s', c.s7);
  }

  // ---- Panel 2: Car braking straight ahead (x = 12t - 1.5t², v = 12 - 3t, t = 0..4 s) ----
  _drawCarContent(ctx, c, pan) {
    const u = this._p.car.u;
    const tPhys = u * 4.0;                       // 0..4 s
    const xM = 12 * tPhys - 1.5 * tPhys * tPhys; // 0..24 m
    const v = Math.max(0, 12 - 3 * tPhys);       // 12..0 m/s

    const roadY = pan.y + 242;
    const xStart = pan.x + 54;
    const xEnd = pan.x + pan.w - 66;
    const carX = lerp(xStart, xEnd, xM / 24.0);
    const day = luma(c.bgDeep) > 0.5;

    // Clean indoor test lane surface
    ctx.save();
    rr(ctx, pan.x + 16, roadY, pan.w - 32, 34, 6);
    ctx.fillStyle = darken(mix(c.waste, c.bgSurface, day ? 0.2 : 0.4), day ? 0.18 : 0.35);
    ctx.fill();
    ctx.strokeStyle = alpha(c.bgSurface, 0.55);
    ctx.lineWidth = 3;
    ctx.setLineDash([12, 10]);
    ctx.beginPath();
    ctx.moveTo(pan.x + 26, roadY + 17);
    ctx.lineTo(pan.x + pan.w - 26, roadY + 17);
    ctx.stroke();
    ctx.setLineDash([]);

    // Shrinking-gap trail markers along road for t = 0, 1, 2, 3, 4 s
    for (let ts = 0; ts <= 4; ts++) {
      if (ts > tPhys + 0.02) break;
      const xm = 12 * ts - 1.5 * ts * ts;
      const dx = lerp(xStart, xEnd, xm / 24.0);
      ctx.beginPath();
      ctx.arc(dx, roadY + 26, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = c.s6;
      ctx.fill();
    }
    ctx.restore();

    drawToyRampCar(ctx, c, {
      x: carX,
      y: roadY + 2,
      length: 74,
      slopeDeg: 0,
      tone: 6,
      roll: xM * 1.4,
    });

    // Forward velocity arrow shrinks cleanly to ZERO — strictly NO stub when v <= 0.08!
    if (v > 0.08) {
      const arrowLen = v * 6.8; // 81.6 px -> 0 px
      const ax = pan.x + 28;
      const ay = roadY - 76;
      drawArrow(ctx, c, {
        x: ax,
        y: ay,
        angle: 0,
        length: arrowLen,
        kind: 'velocity',
        width: 11,
      });
    } else {
      drawBadgePill(ctx, c, '0 m/s', pan.x + pan.w / 2, roadY - 76, {
        bg: c.raised, ink: c.label, rim: c.stroke, size: 26,
      });
    }

    // Step 2 (Ask a1, Car hold): crisp non-spoiling prompt badge distinct from Step 1 at rest
    if (this.stage === 2 && !this._p.car.running) {
      drawBadgePill(ctx, c, 'Accelerating?', pan.x + pan.w / 2, pan.y + 98, {
        bg: c.accent, ink: inkOn(c, c.accent), rim: darken(c.accent, 0.35), size: 25,
      });
    }

    const vTxt = v <= 0.08 ? '0 m/s' : `${Math.round(v)} m/s ${RIGHT}`;
    this._drawReadoutFoot(ctx, c, pan, vTxt, `${MINUS}3 m/s per s`, c.s6);
  }

  // ---- Panel 3: Thrown ball (y = 20t - 5t², v = 20 - 10t, t = 0..4 s, ZERO APEX PAUSE!) ----
  _drawBallContent(ctx, c, pan) {
    const st = this._p.ball;
    const u = st.u;
    const tPhys = u * 4.0;                         // strictly linear in time — ZERO pause at t = 2 s!
    const yM = Math.max(0, 20 * tPhys - 5 * tPhys * tPhys); // 0 -> 20 -> 0 m
    const v = 20 - 10 * tPhys;                     // +20 -> 0 -> -20 m/s

    const xLeft = pan.x + 48;
    const xRight = pan.x + pan.w - 48;
    const yBase = pan.y + 284;
    const yApex = pan.y + 116;

    const ptAt = (t) => ({
      x: lerp(xLeft, xRight, t / 4.0),
      y: lerp(yBase, yApex, Math.max(0, 20 * t - 5 * t * t) / 20.0),
    });

    // Dotted parabolic trajectory guide (always shown softly; solid-dotted at rest)
    ctx.save();
    ctx.strokeStyle = alpha(c.s4, st.running ? 0.55 : 0.72);
    ctx.lineWidth = 3;
    ctx.setLineDash([5, 6]);
    ctx.beginPath();
    for (let i = 0; i <= 32; i++) {
      const tt = (i / 32) * 4.0;
      const pt = ptAt(tt);
      if (i === 0) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    }
    ctx.stroke();
    ctx.setLineDash([]);

    // 1-second strobe beads along the arc (0, 1, 2, 3, 4 s)
    for (let ts = 0; ts <= 4; ts++) {
      if (st.running && ts > tPhys) break;
      const pt = ptAt(ts);
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, ts === 2 ? 6.5 : 4.5, 0, Math.PI * 2);
      ctx.fillStyle = ts === 2 ? c.accent : c.s4;
      ctx.fill();
    }
    ctx.restore();

    // Ball position along exact parabola
    const bPt = ptAt(tPhys);
    drawBall(ctx, c, {
      x: bPt.x,
      y: bPt.y,
      r: 14,
      tone: 4,
      shadowY: yBase + 14,
    });

    // Live velocity arrow: shrinks up -> passes through 0 in 1 frame (NO stub) -> grows down
    const atApexWindow = Math.abs(tPhys - 2.0) < 0.28;
    if (st.running) {
      if (v > 1.0) {
        drawArrow(ctx, c, {
          x: bPt.x + 24,
          y: bPt.y,
          angle: -Math.PI / 2,
          length: clamp(v * 2.7, 14, 56),
          kind: 'velocity',
          width: 10,
        });
      } else if (v < -1.0) {
        drawArrow(ctx, c, {
          x: bPt.x - 24,
          y: bPt.y,
          angle: Math.PI / 2,
          length: clamp(Math.abs(v) * 2.7, 14, 56),
          kind: 'velocity',
          width: 10,
        });
      }
    }

    // "Top: 0 m/s" marker: brief flash crossing apex mid-run, AND clearly anchored at rest!
    const apexPt = ptAt(2.0);
    const showApexBadge = !st.running || atApexWindow || tPhys >= 2.0;
    let apexBox = null;
    if (showApexBadge) {
      const badgeAlpha = st.running ? (atApexWindow ? 1 : 0.85) : 1;
      apexBox = drawBadgePill(ctx, c, 'Top: 0 m/s', apexPt.x, yApex - 30, {
        bg: atApexWindow ? c.accent : c.raised,
        ink: atApexWindow ? inkOn(c, c.accent) : c.label,
        rim: c.accent,
        size: 26,
        alpha: badgeAlpha,
      });
    }
    if (apexBox) {
      this._drawFocusHalo(
        ctx, c, 'apex-tag',
        apexBox.x0 - 4, apexBox.y0 - 4, apexBox.w + 8, apexBox.h + 8, 14,
      );
    }

    // Step 4 (Ask a2, Ball hold): crisp non-spoiling prompt badge distinct from Step 3 at rest
    if (this.stage === 4 && !st.running) {
      drawBadgePill(ctx, c, 'Accel at top?', pan.x + pan.w / 2, pan.y + 216, {
        bg: c.accent, ink: inkOn(c, c.accent), rim: darken(c.accent, 0.35), size: 25,
      });
    }

    let vTxt;
    if (!st.running && u >= 1) {
      vTxt = `${MINUS}20 m/s ${DOWN}`;
    } else if (!st.running && u <= 0) {
      vTxt = `+20 m/s ${UP}`;
    } else if (Math.abs(v) < 1.0) {
      vTxt = '0 m/s';
    } else if (v > 0) {
      vTxt = `+${Math.round(v)} m/s ${UP}`;
    } else {
      vTxt = `${MINUS}${Math.round(Math.abs(v))} m/s ${DOWN}`;
    }
    this._drawReadoutFoot(ctx, c, pan, vTxt, `${MINUS}10 m/s per s`, c.s4);
  }

  _drawReadoutFoot(ctx, c, pan, speedText, rateText, accentCol) {
    const cx = pan.x + pan.w / 2;
    const rx = pan.x + 6;
    const rw = pan.w - 12;
    const ry = pan.y + 322;
    const rh = 84;

    ctx.save();
    rr(ctx, rx, ry, rw, rh, 12);
    ctx.fillStyle = c.raised;
    ctx.fill();
    ctx.strokeStyle = accentCol;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = font(c, 800, 30, true);
    ctx.fillStyle = c.label;
    ctx.fillText(speedText, cx, ry + 28);

    ctx.font = font(c, 700, 25);
    ctx.fillStyle = c.labelMuted;
    ctx.fillText(rateText, cx, ry + 63, rw - 18);
    ctx.restore();
  }

  _drawFocusHalo(ctx, c, id, x, y, w, h, r) {
    if (!this._focusOn(id)) return;
    ctx.save();
    rr(ctx, x, y, w, h, r);
    ctx.strokeStyle = alpha(c.accent, 0.45);
    ctx.lineWidth = 4;
    ctx.stroke();
    rr(ctx, x, y, w, h, r);
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.restore();
  }

  testState() {
    const liftT = this._p.lift.u * 3.0;
    const carT = this._p.car.u * 4.0;
    const ballT = this._p.ball.u * 4.0;
    return {
      stage: this.stage,
      activePanel: this._activePanel,
      running: ['lift', 'car', 'ball'].filter((id) => this._p[id].running),
      liftV: +(2 * liftT).toFixed(1),
      carV: +Math.max(0, 12 - 3 * carT).toFixed(1),
      ballV: +(20 - 10 * ballT).toFixed(1),
      ballY: +Math.max(0, 20 * ballT - 5 * ballT * ballT).toFixed(1),
      focusIds: EverydayAccelerationScene.FOCUS_IDS,
    };
  }
}
