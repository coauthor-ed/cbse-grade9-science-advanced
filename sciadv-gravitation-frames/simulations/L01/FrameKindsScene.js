// FrameKindsScene.js - Side-by-side steady vs speeding-up lab trolleys on indoor lab
// bench rails (blk-l01-s05). Distinguishes inertial frames (steady speed, ball stays
// centred) from non-inertial frames (speeding up, ball rolls back untouched to rear stop).
// Uses shared cast FramesVehicles.drawLabTrolley + trolleyStep. No formulas or m/s^2 printed.
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  alpha, mix, darken, lighten, luma, rr, clamp, clamp01,
  drawBackdrop,
} from 'simulations/base/kit/SimLook.js';
import { indicate } from 'simulations/base/kit/SimFocus.js';
import { dur } from 'simulations/base/kit/SimAnim.js';
import { drawLabTrolley, trolleyStep } from '../shared/FramesVehicles.js';
import { drawBadgePill } from '../shared/FramesArrows.js';

const RUN_S = 2.2;          // full physics run duration (s)
const BEAT1_S = 1.4;        // beat 1 focus & steady-glide replay duration (s)
const BEAT2_S = 1.6;        // beat 2 focus & roll-back replay duration (s)
const FOCUS_PULSE_S = 0.6;

// Physics state passed to FramesVehicles.trolleyStep (never printed as formulas)
const HALF_DECK_M = 0.85;
const BALL_R_M = 0.18;
const MAX_REL_M = HALF_DECK_M - BALL_R_M; // 0.67 m
const LEFT_STATE = { x0: 0, u: 1.2, a: 0, halfDeckM: HALF_DECK_M, ballR: BALL_R_M };
const RIGHT_STATE = { x0: 0, u: 0, a: 1.0, halfDeckM: HALF_DECK_M, ballR: BALL_R_M };

// Side-by-side lab bench panel geometry on 680x520 design space
const LEFT_PANEL = { x: 14, y: 16, w: 320, h: 488 };
const RIGHT_PANEL = { x: 346, y: 16, w: 320, h: 488 };
const RAIL_Y = 326;
const TROLLEY_W = 148;
const TROLLEY_H = 28;
const BALL_R_PX = 19;
const MAX_BALL_OFF_PX = Math.max(8, TROLLEY_W / 2 - 12 - BALL_R_PX); // 43 px strictly inside deck
const START_OFFSET_X = 88;
const TRAVEL_PX = 126;
const MAX_TRAVEL_M = LEFT_STATE.u * RUN_S; // 2.64 m
const PX_PER_M = TRAVEL_PX / MAX_TRAVEL_M;

const MAP3 = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
];
// blk-l01-s05 has 3 prose beats + 2 inline asks (a1 after 0, a2 after 1) = 5 host steps:
// 0: b0 prose (neutral), 1: ask a1 (neutral, no early spoiler),
// 2: b1 prose "Inertial frames" (left lit), 3: ask a2 (left lit),
// 4: b2 prose "Non-inertial frames" (right lit).
const MAP5 = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
];

function drawLabPanel(ctx, c, panel, o) {
  const { x, y, w, h } = panel;
  const isDay = luma(c.bgDeep) > 0.5;
  const wallTint = mix(c.bgSurface, c.s8, isDay ? 0.08 : 0.14);
  const benchCol = mix(c.s8, c.bgSurface, isDay ? 0.48 : 0.68);
  const railCol = mix(c.waste, c.glass, 0.35);

  ctx.save();
  // Panel card base + drop shadow
  const bg = o.lit ? wallTint : mix(wallTint, c.bgDeep, 0.22);
  const border = o.lit ? c.accent : mix(c.stroke, c.bgSurface, 0.32);
  rr(ctx, x, y + 4, w, h, 16);
  ctx.fillStyle = alpha(darken(c.bgDeep, 0.35), isDay ? 0.14 : 0.35);
  ctx.fill();
  rr(ctx, x, y, w, h, 16);
  ctx.fillStyle = bg;
  ctx.fill();

  // Clip interior for indoor lab wall tiles + bench backsplash + rail + ruler ticks
  ctx.save();
  rr(ctx, x, y, w, h, 16);
  ctx.clip();

  // Crisp indoor lab wall tile grid above bench
  ctx.strokeStyle = alpha(c.stroke, isDay ? 0.24 : 0.28);
  ctx.lineWidth = 2;
  const tile = 32;
  for (let tx = x + tile; tx < x + w; tx += tile) {
    ctx.beginPath();
    ctx.moveTo(tx, y);
    ctx.lineTo(tx, RAIL_Y);
    ctx.stroke();
  }
  for (let ty = y + tile; ty < RAIL_Y; ty += tile) {
    ctx.beginPath();
    ctx.moveTo(x, ty);
    ctx.lineTo(x + w, ty);
    ctx.stroke();
  }

  // Lab bench backsplash band + subtle motion-step strip (equal steps vs growing steps)
  const stripY = 166;
  rr(ctx, x + 16, stripY, w - 32, 42, 10);
  ctx.fillStyle = alpha(mix(o.accentCol, c.bgSurface, isDay ? 0.78 : 0.72), 0.92);
  ctx.fill();
  ctx.strokeStyle = alpha(o.accentCol, 0.55);
  ctx.lineWidth = 2;
  ctx.stroke();

  // Visual step markers showing equal spacing (steady) vs widening spacing (speeding up)
  const stepXs = o.accel
    ? [x + 42, x + 56, x + 84, x + 126, x + 182, x + 252]
    : [x + 42, x + 84, x + 126, x + 168, x + 210, x + 252];
  ctx.strokeStyle = alpha(o.accentCol, 0.65);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(stepXs[0], stripY + 21);
  ctx.lineTo(stepXs[stepXs.length - 1], stripY + 21);
  ctx.stroke();
  for (let i = 0; i < stepXs.length; i++) {
    ctx.beginPath();
    ctx.arc(stepXs[i], stripY + 21, i === stepXs.length - 1 ? 7 : 5.5, 0, Math.PI * 2);
    ctx.fillStyle = o.accentCol;
    ctx.fill();
    ctx.strokeStyle = darken(o.accentCol, 0.42);
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // Lab bench cabinet slab below rail
  ctx.fillStyle = benchCol;
  ctx.fillRect(x, RAIL_Y + 6, w, y + h - (RAIL_Y + 6));
  ctx.fillStyle = darken(benchCol, 0.16);
  ctx.fillRect(x, RAIL_Y + 52, w, y + h - (RAIL_Y + 52));
  ctx.fillStyle = alpha(lighten(benchCol, 0.42), 0.7);
  ctx.fillRect(x, RAIL_Y + 6, w, 4);

  // Steel track rail with end-stops
  rr(ctx, x + 12, RAIL_Y - 3, w - 24, 12, 4);
  ctx.fillStyle = darken(railCol, 0.12);
  ctx.fill();
  ctx.fillStyle = alpha(lighten(railCol, 0.45), 0.72);
  ctx.fillRect(x + 16, RAIL_Y - 2, w - 32, 3);
  rr(ctx, x + 12, RAIL_Y - 3, w - 24, 12, 4);
  ctx.strokeStyle = darken(railCol, 0.42);
  ctx.lineWidth = 2;
  ctx.stroke();

  // Ruler ticks along the bench front edge (every 0.5 m)
  const tickStart = x + START_OFFSET_X - 54;
  const tickEnd = x + w - 18;
  const stepPx = PX_PER_M * 0.5;
  ctx.strokeStyle = alpha(c.label, 0.56);
  ctx.lineWidth = 2;
  let k = 0;
  for (let tx = tickStart; tx <= tickEnd; tx += stepPx) {
    const major = k % 2 === 0;
    ctx.beginPath();
    ctx.moveTo(tx, RAIL_Y + 14);
    ctx.lineTo(tx, RAIL_Y + (major ? 32 : 23));
    ctx.stroke();
    k += 1;
  }

  ctx.restore();

  // Panel outer rim
  rr(ctx, x, y, w, h, 16);
  ctx.strokeStyle = border;
  ctx.lineWidth = o.lit ? 4 : 2.5;
  ctx.stroke();
  ctx.restore();
}

export class FrameKindsScene extends SimScene {
  static BEAT_STEP_MAP = MAP3;
  static BEAT_MAPS = {
    3: MAP3,
    5: MAP5,
  };
  static NOTE_STAGE = -1;
  static CONTINUOUS = false;
  static CONTROLS_IN_SIGHT = true;
  static FOCUS_IDS = [
    'left-trolley', 'right-trolley',
    'left-ball', 'right-ball',
    'inertial-tag', 'non-inertial-tag',
  ];
  static ARIA_LABEL =
    'Side-by-side lab bench comparison: left trolley glides at a steady speed with its ball centred (inertial frame); right trolley speeds up from rest and its ball rolls back to the rear wall untouched (non-inertial frame).';
  static CONTROLS = [
    { type: 'button', id: 'run', label: 'Run' },
  ];

  constructor(container, config) {
    super(container, config);
    this._animT = 0;
    this._replayRun = null;
    this._narrFocus = { narrated: false, on: new Set(), held: new Set(), since: 0 };
  }

  narrationFocus(f) {
    this._narrFocus = {
      narrated: !!f?.narrated,
      on: new Set(f?.on || []),
      held: new Set(f?.held || []),
      since: this.clock,
    };
    this.animateFor?.(700);
  }

  _stageDur(stage) {
    if (stage === 0) return RUN_S;
    if (stage === 1) return BEAT1_S;
    return BEAT2_S;
  }

  enter(stage) {
    this._replayRun = null;
    const d = this._stageDur(stage);
    this._animT = dur(d) > 0 ? 0 : d;
    if (dur(d) > 0) this.animateFor?.(Math.ceil((d + 0.25) * 1000));
  }

  _startReplay() {
    if (dur(RUN_S) <= 0) {
      this._replayRun = null;
      this._animT = this._stageDur(this.stage);
      return;
    }
    this._replayRun = { t: 0 };
    this.animateFor?.(Math.ceil((RUN_S + 0.25) * 1000));
  }

  onControlChange(id) {
    if (id === 'run') this._startReplay();
  }

  update(d) {
    if (this._replayRun) {
      this._replayRun.t += d;
      if (this._replayRun.t >= RUN_S) this._replayRun = null;
      return;
    }
    const limit = this._stageDur(this.stage);
    if (this._animT < limit) {
      this._animT = Math.min(limit, this._animT + d);
    }
  }

  busy() {
    if (this._replayRun) return true;
    if (this._animT < this._stageDur(this.stage)) return true;
    if (this._narrFocus.narrated && (this.clock - this._narrFocus.since) < FOCUS_PULSE_S) return true;
    return false;
  }

  _isFocused(id) {
    return this._narrFocus.narrated && this._narrFocus.on.has(id);
  }

  _drawFocusRing(ctx, c, x, y, w, h, r = 14) {
    const u = clamp01((this.clock - this._narrFocus.since) / FOCUS_PULSE_S);
    const ind = indicate(u, 0.08);
    const pad = 4 + ind.k * 4;
    ctx.save();
    rr(ctx, x - pad, y - pad, w + pad * 2, h + pad * 2, r + 4);
    ctx.strokeStyle = alpha(c.accent, 0.34 + 0.3 * ind.k);
    ctx.lineWidth = 4;
    ctx.stroke();
    rr(ctx, x - pad, y - pad, w + pad * 2, h + pad * 2, r + 4);
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
  }

  _kinematics() {
    if (this._replayRun) {
      const t = clamp(this._replayRun.t, 0, RUN_S);
      return { tL: t, tR: t, dimL: 0, dimR: 0, tagAlphaL: this.stage === 1 ? 1 : 0, tagAlphaR: this.stage === 2 ? 1 : 0 };
    }
    if (this.stage === 0) {
      const t = clamp(this._animT, 0, RUN_S);
      return { tL: t, tR: t, dimL: 0, dimR: 0, tagAlphaL: 0, tagAlphaR: 0 };
    }
    if (this.stage === 1) {
      const u = clamp01(this._animT / BEAT1_S);
      const dim = clamp01(this._animT / 0.4) * 0.52;
      const tL = u * RUN_S;
      return { tL, tR: RUN_S, dimL: 0, dimR: dim, tagAlphaL: clamp01(this._animT / 0.45), tagAlphaR: 0 };
    }
    const u = clamp01(this._animT / BEAT2_S);
    const dim = clamp01(this._animT / 0.4) * 0.52;
    const tR = u * RUN_S;
    return { tL: RUN_S, tR, dimL: dim, dimR: 0, tagAlphaL: 0, tagAlphaR: clamp01(this._animT / 0.45) };
  }

  draw(ctx, c) {
    drawBackdrop(ctx, c, 'plain', { setting: 'lab' });

    const { tL, tR, dimL, dimR, tagAlphaL, tagAlphaR } = this._kinematics();
    const stL = trolleyStep(LEFT_STATE, tL);
    const stR = trolleyStep(RIGHT_STATE, tR);

    const leftX = LEFT_PANEL.x + START_OFFSET_X + stL.trolleyX * PX_PER_M;
    const rightX = RIGHT_PANEL.x + START_OFFSET_X + stR.trolleyX * PX_PER_M;
    const ballOffL = (stL.ballRelX / MAX_REL_M) * MAX_BALL_OFF_PX;
    const ballOffR = (stR.ballRelX / MAX_REL_M) * MAX_BALL_OFF_PX;

    const litLeft = this.stage === 1 && !this._replayRun;
    const litRight = this.stage === 2 && !this._replayRun;

    // 1. Left panel: steady-speed trolley
    drawLabPanel(ctx, c, LEFT_PANEL, { lit: litLeft, accel: false, accentCol: c.s3 });
    const trolL = drawLabTrolley(ctx, c, {
      x: leftX,
      y: RAIL_Y,
      w: TROLLEY_W,
      h: TROLLEY_H,
      tone: 1,
      ballOffset: ballOffL,
      ballR: BALL_R_PX,
      ballTone: 6,
      ballRoll: stL.ballRoll,
      roll: stL.trolleyX * PX_PER_M,
      walls: true,
    });
    this._drawDeckCentreTick(ctx, c, trolL.deck);

    drawBadgePill(ctx, c, 'Steady speed', LEFT_PANEL.x + LEFT_PANEL.w / 2, 54, {
      bg: c.s3, size: 26,
    });

    let tagBoxL = null;
    if (this.stage === 1) {
      tagBoxL = drawBadgePill(ctx, c, 'Inertial frame', LEFT_PANEL.x + LEFT_PANEL.w / 2, 118, {
        bg: c.accent, size: 26, alpha: tagAlphaL,
      });
      drawBadgePill(ctx, c, 'Stays at centre', LEFT_PANEL.x + LEFT_PANEL.w / 2, 438, {
        bg: c.raised, size: 26, alpha: tagAlphaL,
      });
    } else {
      drawBadgePill(ctx, c, 'Left trolley', LEFT_PANEL.x + LEFT_PANEL.w / 2, 438, {
        bg: c.raised, size: 26,
      });
    }

    if (dimL > 0.01) {
      ctx.save();
      rr(ctx, LEFT_PANEL.x, LEFT_PANEL.y, LEFT_PANEL.w, LEFT_PANEL.h, 16);
      ctx.fillStyle = alpha(c.bgSurface, dimL);
      ctx.fill();
      ctx.restore();
    }

    // 2. Right panel: speeding-up trolley
    drawLabPanel(ctx, c, RIGHT_PANEL, { lit: litRight, accel: true, accentCol: c.warning });
    const trolR = drawLabTrolley(ctx, c, {
      x: rightX,
      y: RAIL_Y,
      w: TROLLEY_W,
      h: TROLLEY_H,
      tone: 1,
      ballOffset: ballOffR,
      ballR: BALL_R_PX,
      ballTone: 6,
      ballRoll: stR.ballRoll,
      roll: stR.trolleyX * PX_PER_M,
      walls: true,
    });
    this._drawDeckCentreTick(ctx, c, trolR.deck);

    drawBadgePill(ctx, c, 'Speeding up', RIGHT_PANEL.x + RIGHT_PANEL.w / 2, 54, {
      bg: c.warning, size: 26,
    });

    let tagBoxR = null;
    if (this.stage === 2) {
      tagBoxR = drawBadgePill(ctx, c, 'Non-inertial frame', RIGHT_PANEL.x + RIGHT_PANEL.w / 2, 118, {
        bg: c.warning, size: 26, alpha: tagAlphaR,
      });
      drawBadgePill(ctx, c, 'Rolls back untouched', RIGHT_PANEL.x + RIGHT_PANEL.w / 2, 438, {
        bg: c.raised, size: 26, alpha: tagAlphaR,
      });
    } else {
      drawBadgePill(ctx, c, 'Right trolley', RIGHT_PANEL.x + RIGHT_PANEL.w / 2, 438, {
        bg: c.raised, size: 26,
      });
    }

    if (dimR > 0.01) {
      ctx.save();
      rr(ctx, RIGHT_PANEL.x, RIGHT_PANEL.y, RIGHT_PANEL.w, RIGHT_PANEL.h, 16);
      ctx.fillStyle = alpha(c.bgSurface, dimR);
      ctx.fill();
      ctx.restore();
    }

    // Focus cue rings for all 6 registered Focus IDs
    if (this._isFocused('left-trolley')) {
      this._drawFocusRing(ctx, c, trolL.box.x0 - 4, trolL.box.y0 - 4, trolL.box.w + 8, trolL.box.h + 8, 12);
    }
    if (this._isFocused('right-trolley')) {
      this._drawFocusRing(ctx, c, trolR.box.x0 - 4, trolR.box.y0 - 4, trolR.box.w + 8, trolR.box.h + 8, 12);
    }
    if (this._isFocused('left-ball')) {
      const b = trolL.ball;
      this._drawFocusRing(ctx, c, b.x - b.r - 4, b.y - b.r - 4, (b.r + 4) * 2, (b.r + 4) * 2, b.r + 4);
    }
    if (this._isFocused('right-ball')) {
      const b = trolR.ball;
      this._drawFocusRing(ctx, c, b.x - b.r - 4, b.y - b.r - 4, (b.r + 4) * 2, (b.r + 4) * 2, b.r + 4);
    }
    if (this._isFocused('inertial-tag') && tagBoxL) {
      this._drawFocusRing(ctx, c, tagBoxL.x0, tagBoxL.y0, tagBoxL.w, tagBoxL.h, 14);
    }
    if (this._isFocused('non-inertial-tag') && tagBoxR) {
      this._drawFocusRing(ctx, c, tagBoxR.x0, tagBoxR.y0, tagBoxR.w, tagBoxR.h, 14);
    }
  }

  _drawDeckCentreTick(ctx, c, deck) {
    ctx.save();
    ctx.strokeStyle = alpha(c.bgSurface, 0.85);
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(deck.x, deck.y + 4);
    ctx.lineTo(deck.x, deck.y + 20);
    ctx.stroke();
    ctx.restore();
  }

  testState() {
    const { tL, tR } = this._kinematics();
    const stL = trolleyStep(LEFT_STATE, tL);
    const stR = trolleyStep(RIGHT_STATE, tR);
    return {
      stage: this.stage,
      tL: Number(tL.toFixed(2)),
      tR: Number(tR.toFixed(2)),
      leftTravelM: Number(stL.trolleyX.toFixed(2)),
      rightTravelM: Number(stR.trolleyX.toFixed(2)),
      leftBallRelM: Number(stL.ballRelX.toFixed(2)),
      rightBallRelM: Number(stR.ballRelX.toFixed(2)),
      rightHitStop: stR.hitStop,
      staysOnDeck: Math.abs(stR.ballRelX) <= MAX_REL_M + 1e-6,
    };
  }
}
