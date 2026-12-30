// BusFrameLabScene.js - Compact 680x340 companion lab scene for L04 socratic episode
// (The force that isn't there). Uses the exact Quill bus cutaway cast, SimFigure
// standing passenger, roof-hung bob, and real-force arrows without spoiling pre-observation.
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  alpha, mix, darken, lighten, luma, rr, clamp01, lerp, font, drawBackdrop,
} from 'simulations/base/kit/SimLook.js';
import { dur, reducedMotion } from 'simulations/base/kit/SimAnim.js';
import { drawCityBus, bobEquilibriumAngle } from '../shared/FramesVehicles.js';
import { drawStandingPassenger, lurchAngle } from '../shared/FramesActors.js';
import { drawArrow, drawAngleArc, drawBadgePill, arrowCol } from '../shared/FramesArrows.js';

const W = 680;
const H = 340;
const FRAME = { x: 8, y: 8, w: W - 16, h: H - 16 };
const TAU = Math.PI * 2;
const D2R = Math.PI / 180;

const ROAD_Y = 304;
const BUS_LEN = 380;
const PEND_LEN = 54;
const BOB_R = 11;
const HOOK_FRAC = 0.25;
const FALL_RATE = 10;
const W_PX = 52;
const RUN_S = 1.15;

const one = (idx) => [{ idx, dwellMs: null }];
const isDay = (c) => luma(c.bgDeep) > 0.5;
const paleOf = (c) => darken(luma(c.label) > luma(c.bgSurface) ? c.label : c.bgSurface, 0.06);
const steelOf = (c) => (isDay(c) ? lighten(mix(c.waste, c.glass, 0.3), 0.3) : lighten(mix(c.waste, c.glass, 0.3), 0.14));

function drawRoadWithPosts(ctx, c, y, camOffsetPx = 0) {
  const day = isDay(c);
  const postCol = mix(c.waste, c.bgSurface, day ? 0.34 : 0.22);
  ctx.save();
  const postStep = 130;
  const postOff = ((camOffsetPx % postStep) + postStep) % postStep;
  for (let sx = 70 - postOff; sx < W + 20; sx += postStep) {
    if (sx < 14 || sx > W - 14) continue;
    rr(ctx, sx - 4, y - 54, 8, 54, 3);
    ctx.fillStyle = alpha(postCol, 0.55);
    ctx.fill();
    rr(ctx, sx - 9, y - 50, 18, 10, 3);
    ctx.fillStyle = alpha(c.gold, 0.65);
    ctx.fill();
  }
  const base = mix(c.bgDeep, c.label, day ? 0.28 : 0.18);
  rr(ctx, 12, y + 3, 656, 24, 7);
  ctx.fillStyle = darken(base, 0.42);
  ctx.fill();
  rr(ctx, 12, y, 656, 24, 7);
  ctx.fillStyle = base;
  ctx.fill();
  ctx.fillStyle = alpha(lighten(base, 0.42), 0.72);
  ctx.fillRect(18, y + 2, 644, 2.5);
  ctx.save();
  rr(ctx, 16, y + 3, 648, 18, 4);
  ctx.clip();
  ctx.fillStyle = alpha(c.gold, 0.88);
  const off = ((camOffsetPx % 52) + 52) % 52;
  for (let x = 16 - off; x < 680; x += 52) {
    rr(ctx, x, y + 10, 28, 4, 2);
    ctx.fill();
  }
  ctx.restore();
  rr(ctx, 12, y, 656, 24, 7);
  ctx.strokeStyle = darken(base, 0.45);
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

function drawCleanPendulumBay(ctx, c, bus, busX, roadY, L, o) {
  const f = bus.f ?? 1;
  const wall = mix(paleOf(c), c.s6, 0.08);
  const glass = mix(c.glass, paleOf(c), isDay(c) ? 0.55 : 0.22);
  const metal = mix(paleOf(c), c.label, 0.35);
  const steel = steelOf(c);

  const yt = -0.4 * L;
  const iy0 = roadY + yt + 0.025 * L;
  const floorY = roadY - 0.12 * L;
  const bayX0 = busX + 0.095 * L;
  const bayX1 = busX + 0.458 * L;
  const bayW = bayX1 - bayX0;
  const bayH = floorY - iy0;

  ctx.save();
  rr(ctx, bayX0, iy0 + 2, bayW, bayH - 3, 6);
  ctx.fillStyle = wall;
  ctx.fill();
  ctx.save();
  rr(ctx, bayX0, iy0 + 2, bayW, bayH - 3, 6);
  ctx.clip();
  const winY = roadY + yt + 0.055 * L;
  const winH = 0.095 * L;
  ctx.fillStyle = darken(wall, 0.08);
  ctx.fillRect(bayX0, winY + winH + 0.025 * L, bayW, bayH);
  const pw = (bayW - 24) / 2;
  for (let i = 0; i < 2; i++) {
    const px = bayX0 + 8 + i * (pw + 8);
    rr(ctx, px, winY, pw, winH, 5);
    ctx.fillStyle = alpha(glass, isDay(c) ? 0.48 : 0.35);
    ctx.fill();
    ctx.strokeStyle = alpha(darken(wall, 0.3), 0.55);
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.fillStyle = darken(wall, 0.3);
  ctx.fillRect(bayX0, floorY - 0.012 * L, bayW, 0.012 * L);
  const barY = iy0 + 0.018 * L;
  ctx.strokeStyle = darken(metal, 0.2);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(bayX0 - 4, barY);
  ctx.lineTo(bayX1 - 6, barY);
  ctx.stroke();
  ctx.restore();

  const hookX = busX + f * (o.hookFrac ?? HOOK_FRAC) * L;
  const hookY = iy0 + 0.022 * L;
  rr(ctx, hookX - 8, hookY - 4, 16, 7, 3);
  ctx.fillStyle = steel;
  ctx.fill();
  ctx.strokeStyle = darken(steel, 0.42);
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(hookX, hookY + 4, 4, 0, TAU);
  ctx.fillStyle = darken(steel, 0.2);
  ctx.fill();

  const pLen = o.len ?? PEND_LEN;
  const bobR = o.bobR ?? BOB_R;
  const ang = o.angle ?? 0;
  const bx = hookX - f * Math.sin(ang) * pLen;
  const by = hookY + 4 + Math.cos(ang) * pLen;

  ctx.setLineDash([4, 4]);
  ctx.strokeStyle = alpha(c.labelMuted, 0.65);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(hookX, hookY + 4);
  ctx.lineTo(hookX, hookY + 4 + pLen + bobR);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.strokeStyle = darken(c.label, 0.2);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(hookX, hookY + 4);
  ctx.lineTo(bx, by);
  ctx.stroke();

  const bCol = c.gold;
  ctx.beginPath();
  ctx.arc(bx, by, bobR, 0, TAU);
  ctx.fillStyle = bCol;
  ctx.fill();
  ctx.strokeStyle = darken(bCol, 0.45);
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.restore();

  return { hook: { x: hookX, y: hookY + 4 }, bob: { x: bx, y: by, r: bobR } };
}

function drawDashedForwardArrow(ctx, c, x, y, dx, col) {
  if (Math.abs(dx) < 6) return;
  const s = dx >= 0 ? 1 : -1;
  const len = Math.abs(dx);
  const tipX = x + dx;
  const hl = Math.min(12, len * 0.45);
  const bx = tipX - s * hl;
  ctx.save();
  ctx.strokeStyle = alpha(c.bgSurface, 0.85);
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(tipX, y);
  ctx.stroke();

  ctx.setLineDash([5, 4]);
  ctx.strokeStyle = col;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(bx, y);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.beginPath();
  ctx.moveTo(tipX, y);
  ctx.lineTo(bx, y - 6);
  ctx.lineTo(bx, y + 6);
  ctx.closePath();
  ctx.fillStyle = col;
  ctx.fill();
  ctx.strokeStyle = darken(col, 0.42);
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

const OBS_COMMON = {
  'Inside bus': 'Inside the accelerating bus, the bob sits still at an 11 deg backward tilt while speeding up with the bus.',
  'Road view': 'From the steady road, no object pushes backward: Earth pulls straight down and the tilted string pulls up and forward.',
  'Steady speed': 'At steady speed (0 m/s^2 acceleration), the bob hangs straight down at 0 deg with zero horizontal pull needed.',
};

export class BusFrameLabScene extends SimScene {
  static WIDTH = W;
  static HEIGHT = H;
  static CONTINUOUS = false;
  static CONTROLS_IN_SIGHT = true;
  static SETTING = 'sky';
  static IRIS = false;
  static BEAT_STEP_MAP = [one(0), one(1), one(2), one(3)];
  static ARIA_LABEL = 'Interactive cutaway of an accelerating city bus with a standing passenger and roof-hung bob, switching between Inside bus, Road view, and Steady speed.';
  static CONTROLS = [
    {
      id: 'test',
      type: 'segmented',
      label: 'Test',
      options: ['Inside bus', 'Road view', 'Steady speed'],
      value: 'Inside bus',
    },
  ];

  static EPISODE_STATES = {
    'setup-tilted-bob': {
      beat: 0,
      params: { test: 'Inside bus' },
      interactiveControls: [],
      ariaLabel: { en: 'Inside a bus speeding up along a straight road, the hanging bob stays tilted backward at 11 degrees.' },
    },
    'observe-road-lab': {
      beat: 1,
      params: { test: 'Inside bus' },
      interactiveControls: ['test'],
      ariaLabel: { en: 'Bus cutaway ready to test. Select Road view or tap the bus to watch the bob from the pavement and count every real force.' },
      observations: { test: { ...OBS_COMMON } },
    },
    'summary-road-forces': {
      beat: 1,
      params: { test: 'Road view' },
      interactiveControls: [],
      ariaLabel: { en: 'From the road, the bus speeds up forward and only two real forces act on the bob: downward weight and the tilted string pull.' },
    },
    'coach-no-pusher-lab': {
      beat: 1,
      params: { test: 'Inside bus' },
      interactiveControls: ['test'],
      ariaLabel: { en: 'Inspect the space behind the bob. Choose Road view to check whether any object pushes the bob backward.' },
      observations: {
        test: {
          ...OBS_COMMON,
          'Road view': 'Nothing sits behind the bob or pushes it backward — only Earth and the tilted string pull on it.',
        },
      },
    },
    'coach-gravity-vertical-lab': {
      beat: 1,
      params: { test: 'Inside bus' },
      interactiveControls: ['test'],
      ariaLabel: { en: 'Check the direction of Earth gravity. Choose Road view to compare downward weight with the tilted string pull.' },
      observations: {
        test: {
          ...OBS_COMMON,
          'Road view': 'Weight pulls straight vertically down toward Earth; only the string leans forward to speed the bob up.',
        },
      },
    },
    'coach-steady-lab': {
      beat: 2,
      params: { test: 'Road view' },
      interactiveControls: ['test'],
      ariaLabel: { en: 'Switch to Steady speed to see what happens to the bob tilt when the bus cruises evenly without accelerating.' },
      observations: {
        test: {
          ...OBS_COMMON,
          'Steady speed': 'At steady speed, the bob hangs straight vertical at 0 deg: moving forward needs zero backward or forward pull.',
        },
      },
    },
    'setup-braking': {
      beat: 3,
      params: { test: 'Inside bus' },
      interactiveControls: [],
      ariaLabel: { en: 'Now the forward-moving bus brakes smoothly. Inside the cabin, the hanging bob tilts forward toward the windshield.' },
    },
    'coach-braking-lab': {
      beat: 3,
      params: { test: 'Inside bus' },
      interactiveControls: ['test'],
      ariaLabel: { en: 'Braking bus seen from the road. Choose Road view to see which real force slows the bob down.' },
      observations: {
        test: {
          'Inside bus': 'Inside the braking bus, the bob swings forward and leans ahead of the roof hook.',
          'Road view': 'From the road, the string leans backward from the roof and pulls backward to slow the bob down with the bus.',
          'Steady speed': 'Once braking ends and speed becomes steady, the bob settles straight down at 0 deg.',
        },
      },
    },
  };

  constructor(container, config) {
    super(container, config);
    this._test = 'Inside bus';
    this._stateId = 'setup-tilted-bob';
    this._animT = RUN_S;
    this._driveT = 0;
    this._fromBobRad = 0;
  }

  _targetBobRad() {
    const isBraking = this.stage === 3 || this._stateId === 'coach-braking-lab' || this._stateId === 'setup-braking';
    const isSteady = this._test === 'Steady speed';
    const a = isSteady ? 0 : (isBraking ? -3.0 : 2.0);
    return bobEquilibriumAngle(a, FALL_RATE);
  }

  _scheduleMotion(longDrive = false) {
    if (reducedMotion() || dur(RUN_S) <= 0) return;
    this.animateFor?.(longDrive ? 18000 : 1450);
  }

  enter(stage) {
    this._stateId = stage === 0
      ? 'setup-tilted-bob'
      : stage === 2
        ? 'coach-steady-lab'
        : stage === 3
          ? 'setup-braking'
          : 'observe-road-lab';
    if (stage === 2) this._test = 'Steady speed';
    else if (stage === 1 && !this._episodeInteractiveControls) this._test = 'Road view';
    else this._test = 'Inside bus';
    const calm = reducedMotion() || dur(RUN_S) <= 0;
    this._fromBobRad = 0;
    this._animT = calm ? RUN_S : 0;
    this._driveT = 0;
    this._scheduleMotion(this._test === 'Inside bus');
  }

  applyEpisodeStateCustom(stateId) {
    this._stateId = stateId;
    const calm = reducedMotion() || dur(RUN_S) <= 0;
    const settled = stateId.startsWith('summary-') || calm;
    this._fromBobRad = settled ? this._targetBobRad() : 0;
    this._animT = settled ? RUN_S : 0;
    this._driveT = 0;
    this._scheduleMotion(this._test === 'Inside bus' && !settled);
  }

  getControlValue(id) {
    return id === 'test' ? this._test : super.getControlValue(id);
  }

  onControlChange(id, v) {
    if (id !== 'test' || !this._guard('test')) return;
    const prevRad = this._targetBobRad();
    this._test = String(v);
    const calm = reducedMotion() || dur(RUN_S) <= 0;
    this._fromBobRad = calm ? this._targetBobRad() : prevRad;
    this._animT = calm ? RUN_S : 0;
    this._scheduleMotion(this._test === 'Inside bus');
    this.requestUiUpdate?.();
  }

  pointerDown(p) {
    if (!p || !this._guard('test')) return false;
    if (p.x < 10 || p.x > W - 10 || p.y < 10 || p.y > H - 10) return false;
    const prevRad = this._targetBobRad();
    const next = this._stateId === 'coach-steady-lab'
      ? (this._test === 'Steady speed' ? 'Road view' : 'Steady speed')
      : (this._test === 'Road view' ? 'Inside bus' : 'Road view');
    this._test = next;
    const calm = reducedMotion() || dur(RUN_S) <= 0;
    this._fromBobRad = calm ? this._targetBobRad() : prevRad;
    this._animT = calm ? RUN_S : 0;
    this.recordObservation('test', next);
    this._scheduleMotion(this._test === 'Inside bus');
    this.requestUiUpdate?.();
    return true;
  }

  update(d) {
    if (this._animT < RUN_S) {
      this._animT = Math.min(RUN_S, this._animT + d);
    }
    if (!reducedMotion() && dur(RUN_S) > 0) {
      this._driveT += d;
    }
  }

  busy() {
    return this._animT < RUN_S;
  }

  draw(ctx, c) {
    drawBackdrop(ctx, c, 'plain', { setting: 'sky' });
    const u = clamp01(this._animT / RUN_S);
    const isSetupTilted = this._stateId === 'setup-tilted-bob' && this._test === 'Inside bus';
    const isSetupBraking = this._stateId === 'setup-braking' && this._test === 'Inside bus';
    const isBraking = this.stage === 3 || this._stateId === 'coach-braking-lab' || this._stateId === 'setup-braking';
    const isSteady = this._test === 'Steady speed';
    const isRoad = this._test === 'Road view';

    const calm = reducedMotion() || dur(RUN_S) <= 0;
    const a = isSteady ? 0 : (isBraking ? -3.0 : 2.0);
    const targetBobRad = bobEquilibriumAngle(a, FALL_RATE);
    let bobRad = targetBobRad;
    if (!calm && this._animT < RUN_S) {
      const damp = Math.exp(-3.4 * this._animT);
      const osc = damp * Math.cos(9.5 * this._animT);
      bobRad = targetBobRad + (this._fromBobRad - targetBobRad) * osc;
    } else if (!calm && this._test === 'Inside bus') {
      bobRad = targetBobRad + Math.sin(this._driveT * 4.2) * 0.008;
    }
    const leanRad = lurchAngle(a, 4.0, { maxTilt: 0.24 });
    const deg = Math.round(Math.abs(targetBobRad) / D2R);

    let busX = 340;
    let camOffset = 0;
    let rollM = 0;
    if (isRoad) {
      const frac = isBraking ? (2 * u - u * u) : (u * u);
      busX = lerp(246, 392, frac);
      rollM = (busX - 246) / 24;
    } else if (isSteady) {
      busX = lerp(250, 386, u);
      rollM = (busX - 250) / 24;
      camOffset = 65 * u;
    } else {
      // Keep the road posts, lane dashes, and bus wheels visibly moving in Inside bus & setup states
      const speedPx = isBraking ? 95 : 125;
      camOffset = calm ? 0 : this._driveT * speedPx;
      rollM = camOffset / 24;
    }

    drawRoadWithPosts(ctx, c, ROAD_Y, camOffset);

    const bus = drawCityBus(ctx, c, {
      x: busX,
      y: ROAD_Y,
      length: BUS_LEN,
      inside: true,
      tone: 6,
      seatTone: 1,
      lean: leanRad,
      roll: rollM,
      pendulum: null,
    });

    const pend = drawCleanPendulumBay(ctx, c, bus, busX, ROAD_Y, BUS_LEN, {
      angle: bobRad,
      len: PEND_LEN,
      bobR: BOB_R,
      hookFrac: HOOK_FRAC,
    });
    bus.anchors.hook = pend.hook;
    bus.anchors.bob = pend.bob;

    drawStandingPassenger(ctx, c, { bus, lurchAngle: leanRad });

    const bob = bus.anchors.bob;
    const hook = bus.anchors.hook;
    if (hook && Math.abs(bobRad) > 0.025) {
      drawAngleArc(ctx, c, {
        cx: hook.x,
        cy: hook.y,
        r: 26,
        startAngle: Math.PI / 2,
        endAngle: Math.PI / 2 + bobRad,
        col: c.accent,
        label: null,
      });
    }

    // ZERO force arrows on pre-answer setup states (setup-tilted-bob, setup-braking)
    const showRealArrows = !isSetupTilted && !isSetupBraking && (isRoad || isSteady);
    const placed = [];

    if (showRealArrows && bob) {
      const tx = W_PX * (a / FALL_RATE);
      drawArrow(ctx, c, {
        x: bob.x,
        y: bob.y,
        dx: 0,
        dy: W_PX,
        kind: 'gravity',
        width: 8,
        dot: true,
      });
      drawArrow(ctx, c, {
        x: bob.x,
        y: bob.y,
        dx: tx,
        dy: -W_PX,
        kind: 'tension',
        width: 8,
        dot: false,
      });
      if (Math.abs(tx) > 4) {
        drawDashedForwardArrow(ctx, c, bob.x, bob.y, tx, c.s2);
      }

      const wPill = drawBadgePill(ctx, c, 'Weight', bob.x + 64, bob.y + 38, {
        bg: c.bgSurface,
        rim: arrowCol(c, 'gravity'),
        size: 18,
        frame: FRAME,
        avoid: placed,
      });
      if (wPill) placed.push(wPill);

      const tPill = drawBadgePill(ctx, c, 'String pull', bob.x + (isBraking ? -84 : 84), bob.y - 44, {
        bg: c.bgSurface,
        rim: arrowCol(c, 'tension'),
        size: 18,
        frame: FRAME,
        avoid: placed,
      });
      if (tPill) placed.push(tPill);

      if (Math.abs(tx) > 4) {
        const netText = isBraking ? 'Slows bob' : 'Net forward';
        const netPill = drawBadgePill(ctx, c, netText, bob.x + (isBraking ? -96 : 98), bob.y - 4, {
          bg: c.bgSurface,
          rim: c.s2,
          size: 18,
          frame: FRAME,
          avoid: placed,
        });
        if (netPill) placed.push(netPill);
      }
    }

    if (this._stateId === 'coach-no-pusher-lab' && isRoad && bus.anchors.standing) {
      const sx = bus.anchors.standing.x - 44;
      const sy = bus.anchors.standing.y - 54;
      ctx.save();
      ctx.setLineDash([6, 4]);
      ctx.strokeStyle = c.s7;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(sx, sy, 22, 0, TAU);
      ctx.stroke();
      ctx.restore();
      const np = drawBadgePill(ctx, c, 'No pusher behind', 132, 92, {
        bg: c.bgSurface,
        rim: c.s7,
        size: 18,
        frame: FRAME,
        avoid: placed,
      });
      if (np) placed.push(np);
    }

    // Top status badges (use bgSurface/raised for strong contrast in all themes)
    const statusText = isSetupBraking
      ? 'Braking: forward tilt'
      : isSetupTilted
        ? 'Inside accelerating bus'
        : isSteady
          ? 'Road: steady speed (0 deg)'
          : isRoad && isBraking
            ? 'Road: string pulls back'
            : isRoad
              ? 'Road: 2 real forces'
              : 'Inside bus: tilted';
    const statusRim = isSteady ? c.s3 : (isRoad ? c.s7 : c.stroke);
    const sBadge = drawBadgePill(ctx, c, statusText, 168, 28, {
      bg: c.bgSurface,
      rim: statusRim,
      size: 20,
      frame: FRAME,
      avoid: placed,
    });
    if (sBadge) placed.push(sBadge);

    const angleLabel = isSteady ? 'Tilt: 0 deg' : (isBraking ? `Fwd: ${deg} deg` : `Tilt: ${deg} deg`);
    const aBadge = drawBadgePill(ctx, c, angleLabel, 584, 28, {
      bg: c.bgSurface,
      rim: c.s1,
      size: 20,
      frame: FRAME,
      avoid: placed,
    });
    if (aBadge) placed.push(aBadge);

    if (this._guard('test')) {
      drawBadgePill(ctx, c, 'Tap bus to test', W / 2, H - 18, {
        bg: c.bgSurface,
        rim: c.accent,
        size: 16,
        frame: FRAME,
      });
    }
    void font;
  }
}
