// TwoWalkersScene.js - Meena in a moving city bus viewed from three camera frames
// (Bus frame, Road frame, Meena's frame). Serves L01 s01 (blk-l01-s01).
// Uses shared cast (FramesVehicles, FramesActors, FramesArrows), real camera switch
// via frameTransform, anti-spoiler b0 (seated: 0 / 10 m/s) and b1 (walking: 1.5 / ? m/s),
// full reveal on b2 (1.5 / 11.5 / 0 m/s), static WORLDS, CONTINUOUS = false, and Focus cues.
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  alpha, mix, darken, lighten, luma, rr, clamp, clamp01, font,
  drawBackdrop, drawCard,
} from 'simulations/base/kit/SimLook.js';
import { dur } from 'simulations/base/kit/SimAnim.js';
import { drawCityBus, frameTransform } from '../shared/FramesVehicles.js';
import { drawAnu, drawRavi, walkerStep } from '../shared/FramesActors.js';
import { drawArrow, drawBadgePill } from '../shared/FramesArrows.js';

const STAGE_W = 680;
const STAGE_H = 440;
const ROAD_Y = 368;
const BUS_LEN = 360;
const ORIGIN_X = 285;
const CAM_ROAD_X = 75;
const BUS_TRAVEL_PX = 150;     // world bus travel over one bounded run (steady 10 m/s)
const MEENA_WALK_PX = 100;     // Meena aisle walk over one bounded run (steady 1.5 m/s)
const SEAT_OFF = -52;          // Meena's seat x offset relative to bus centre
const RAVI_WORLD_X = 350;      // Ravi stands on the right roadside, always clear of the bus
const POST_SPACING = 170;
const DASH_PERIOD = 50;

const DUR_B0 = 2.6;            // Beat 0: seated glide (2.6 s)
const DUR_B1 = 2.4;            // Beat 1: aisle walk with road masked (2.4 s)
const DUR_B2 = 2.6;            // Beat 2: active-frame walk (2.6 s)
const FOCUS_PULSE_S = 0.6;

const MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
];

const FRAME_LABELS = {
  bus: 'Bus frame',
  road: 'Road frame',
  walker: "Meena's frame",
};

const isDay = (c) => luma(c.bgDeep) > 0.5;

function drawOutdoorRoad(ctx, c, roadY, camX, originX) {
  const day = isDay(c);
  // Quiet low-contrast outdoor sky + distant horizon band
  const sky = day ? mix(c.glass, c.bgSurface, 0.72) : mix(c.bgDeep, c.bgSurface, 0.45);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, STAGE_W, roadY - 12);

  // Subtle distant hillside / town skyline silhouette
  const horizonCol = mix(c.waste, c.bgSurface, day ? 0.68 : 0.74);
  ctx.fillStyle = horizonCol;
  ctx.fillRect(0, roadY - 46, STAGE_W, 38);

  // Roadside footpath band behind the road edge
  const pathCol = mix(c.bgSurface, c.waste, day ? 0.24 : 0.3);
  ctx.fillStyle = pathCol;
  ctx.fillRect(0, roadY - 18, STAGE_W, 24);

  // World-space lamp posts moving strictly by frameTransform
  const postCol = mix(c.waste, c.label, day ? 0.22 : 0.16);
  const firstIdx = Math.floor((camX - originX - 60) / POST_SPACING);
  const lastIdx = Math.ceil((camX + (STAGE_W - originX) + 60) / POST_SPACING);
  ctx.save();
  for (let i = firstIdx; i <= lastIdx; i++) {
    const sx = frameTransform(i * POST_SPACING, camX, originX, 1);
    if (sx < -36 || sx > STAGE_W + 36) continue;
    // Tall slender lamp post behind the bus
    rr(ctx, sx - 4, roadY - 178, 8, 166, 3);
    ctx.fillStyle = alpha(postCol, 0.62);
    ctx.fill();
    // Lamp arm + warm lantern head
    rr(ctx, sx - 16, roadY - 182, 32, 10, 4);
    ctx.fillStyle = alpha(darken(postCol, 0.2), 0.72);
    ctx.fill();
    rr(ctx, sx - 11, roadY - 174, 22, 10, 5);
    ctx.fillStyle = alpha(c.gold, day ? 0.78 : 0.92);
    ctx.fill();
  }
  ctx.restore();

  // Ground apron below road
  const verge = mix(c.bgDeep, c.s3, day ? 0.14 : 0.08);
  ctx.fillStyle = verge;
  ctx.fillRect(0, roadY + 28, STAGE_W, STAGE_H - (roadY + 28));

  // Asphalt road slab
  const roadBase = mix(c.bgDeep, c.label, day ? 0.26 : 0.18);
  ctx.save();
  rr(ctx, 10, roadY + 4, STAGE_W - 20, 30, 8);
  ctx.fillStyle = darken(roadBase, 0.42);
  ctx.fill();
  rr(ctx, 10, roadY, STAGE_W - 20, 30, 8);
  ctx.fillStyle = roadBase;
  ctx.fill();
  ctx.fillStyle = alpha(lighten(roadBase, 0.4), 0.65);
  ctx.fillRect(16, roadY + 2, STAGE_W - 32, 3);

  // Scrolling road centre dashes synced to camera position
  ctx.save();
  rr(ctx, 14, roadY + 4, STAGE_W - 28, 22, 5);
  ctx.clip();
  ctx.fillStyle = alpha(c.gold, 0.88);
  const off = ((camX % DASH_PERIOD) + DASH_PERIOD) % DASH_PERIOD;
  for (let x = 14 - off; x < STAGE_W + DASH_PERIOD; x += DASH_PERIOD) {
    rr(ctx, x, roadY + 13, 26, 4.5, 2.5);
    ctx.fill();
  }
  ctx.restore();

  rr(ctx, 10, roadY, STAGE_W - 20, 30, 8);
  ctx.strokeStyle = darken(roadBase, 0.44);
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.restore();
}

export class TwoWalkersScene extends SimScene {
  static WIDTH = STAGE_W;
  static HEIGHT = STAGE_H;
  static BEAT_STEP_MAP = MAP;
  static NOTE_STAGE = -1;
  static IRIS = false;
  static CONTINUOUS = false;
  static CONTROLS_IN_SIGHT = true;
  static FOCUS_IDS = ['meena', 'bus', 'roadside', 'bus-readout', 'frame-camera', 'speed-readout'];
  static WORLDS = {
    bus:    { label: { en: 'Bus frame' },     params: { frame: 'bus' } },
    road:   { label: { en: 'Road frame' },    params: { frame: 'road' } },
    walker: { label: { en: "Meena's frame" }, params: { frame: 'walker' } },
  };
  static CONTROLS = [
    { type: 'button', id: 'walk', label: 'Walk' },
  ];
  static ARIA_LABEL = 'Meena rides and then walks down the aisle of a moving city bus while Ravi watches from the roadside. Switch between Bus frame, Road frame, and Meena\'s frame to move the camera with each watcher and compare their speed reports.';

  constructor(container, config) {
    super(container, config);
    const initFrame = config?.world && TwoWalkersScene.WORLDS[config.world] ? config.world : 'bus';
    this._frame = initFrame;   // 'bus' | 'road' | 'walker'
    this._animT = 0;           // bounded run elapsed time (s)
    this._runToken = null;     // { stage, dur }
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

  _runDurationFor(stage) {
    if (stage === 0) return DUR_B0;
    if (stage === 1) return DUR_B1;
    return DUR_B2;
  }

  _startRun(stage) {
    const total = this._runDurationFor(stage);
    const d = dur(total);
    if (d <= 0) {
      this._animT = total;
      this._runToken = null;
      this.mode = '';
      return;
    }
    this._animT = 0;
    this._runToken = { stage, total };
    this.mode = 'walk';
    this.animateFor?.(Math.round((total + 0.3) * 1000));
    this.requestUiUpdate?.();
  }

  enter(stage) {
    if (stage === 0 || stage === 1) {
      this._frame = 'bus';
    }
    this._startRun(stage);
  }

  applyWorldParams(rest, worldId) {
    const next = rest?.frame || worldId;
    if (next && FRAME_LABELS[next]) {
      this._frame = next;
    }
    this._startRun(this.stage);
    this.requestUiUpdate?.();
  }

  worldValues() {
    return { frame: this._frame };
  }

  update(d) {
    const run = this._runToken;
    if (!run) return;
    this._animT = Math.min(run.total, this._animT + d);
    if (this._animT >= run.total) {
      this._animT = run.total;
      this._runToken = null;
      this.mode = '';
      this.requestUiUpdate?.();
    }
  }

  busy() {
    if (this._runToken) return true;
    if (this._narrFocus.narrated && (this.clock - this._narrFocus.since) < FOCUS_PULSE_S) return true;
    return false;
  }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'walk') {
      this._startRun(this.stage);
    }
    this.requestUiUpdate?.();
  }

  _isFocused(id) {
    return this._narrFocus.narrated && this._narrFocus.on.has(id);
  }

  _drawFocusRing(ctx, c, x, y, w, h, r = 14) {
    const pulse = 0.65 + 0.35 * Math.sin(Math.min(1, (this.clock - this._narrFocus.since) / FOCUS_PULSE_S) * Math.PI);
    ctx.save();
    rr(ctx, x - 5, y - 5, w + 10, h + 10, r);
    ctx.strokeStyle = alpha(c.accent, 0.38 * pulse);
    ctx.lineWidth = 4;
    ctx.stroke();
    rr(ctx, x - 2, y - 2, w + 4, h + 4, r);
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
  }

  _kinematics() {
    const stage = this.stage;
    const total = this._runDurationFor(stage);
    const u = clamp01(this._animT / Math.max(0.01, total));
    const walking = stage >= 1;
    const moving = !!this._runToken;

    const busWorldX = BUS_TRAVEL_PX * u;
    const meenaRelBus = walking ? MEENA_WALK_PX * u : 0;
    const meenaWorldX = busWorldX + SEAT_OFF + meenaRelBus;

    let camX = busWorldX;
    if (this._frame === 'road') {
      camX = CAM_ROAD_X;
    } else if (this._frame === 'walker') {
      camX = meenaWorldX;
    }

    const busScreenX = frameTransform(busWorldX, camX, ORIGIN_X, 1);
    const meenaScreenX = frameTransform(meenaWorldX, camX, ORIGIN_X, 1);
    const raviScreenX = frameTransform(RAVI_WORLD_X, camX, ORIGIN_X, 1);
    const busRollM = busWorldX / (BUS_LEN / 12);

    // Stride phase from true walking distance along the bus aisle (zero foot slip)
    const walkStep = walkerStep(walking ? 1.5 : 0, 0, walking ? this._animT : 0, 92, 42);

    return {
      u, walking, moving, camX,
      busScreenX, meenaScreenX, raviScreenX,
      busRollM, walkPhase: walkStep.phase,
    };
  }

  _reportedSpeed(frame) {
    if (this.stage === 0) {
      if (frame === 'road') return { num: 10, text: '10 m/s', masked: false };
      return { num: 0, text: '0 m/s', masked: false };
    }
    if (this.stage === 1) {
      if (frame === 'bus') return { num: 1.5, text: '1.5 m/s', masked: false };
      if (frame === 'walker') return { num: 0, text: '0 m/s', masked: false };
      return { num: null, text: '?', masked: true };
    }
    if (frame === 'bus') return { num: 1.5, text: '1.5 m/s', masked: false };
    if (frame === 'road') return { num: 11.5, text: '11.5 m/s', masked: false };
    return { num: 0, text: '0 m/s', masked: false };
  }

  _drawReadoutCards(ctx, c) {
    // Left camera badge (data-narr="frame-camera")
    const camLabel = FRAME_LABELS[this._frame] || 'Bus frame';
    const camAccent = this._frame === 'bus' ? c.s1 : this._frame === 'road' ? c.s3 : c.s5;
    const camBox = drawBadgePill(ctx, c, camLabel, 114, 42, {
      bg: camAccent, size: 26,
      frame: { x: 10, y: 8, w: STAGE_W - 20, h: 80 },
    });

    // Right readout card (bus-readout + speed-readout)
    const cardX = 248, cardY = 10, cardW = 418, cardH = 88;
    drawCard(ctx, c, cardX, cardY, cardW, cardH, 1, { accent: camAccent });

    const busR = this._reportedSpeed('bus');
    const roadR = this._reportedSpeed('road');
    const meenaR = this._reportedSpeed('walker');

    let busRowBox = null;
    let speedRowBox = null;

    ctx.save();
    ctx.textBaseline = 'middle';

    if (this.stage < 2) {
      // Two crisp rows on Beat 0 (0 / 10 m/s) and Beat 1 (1.5 / ? masked)
      const r1Y = cardY + 26;
      const r2Y = cardY + 62;
      const activeBus = this._frame === 'bus';
      const activeRoad = this._frame === 'road';

      if (activeBus) {
        rr(ctx, cardX + 8, r1Y - 16, cardW - 16, 32, 8);
        ctx.fillStyle = alpha(c.s1, 0.16);
        ctx.fill();
      }
      if (activeRoad) {
        rr(ctx, cardX + 8, r2Y - 16, cardW - 16, 32, 8);
        ctx.fillStyle = alpha(c.s3, 0.16);
        ctx.fill();
      }

      ctx.font = font(c, 700, 26, false);
      ctx.fillStyle = c.labelMuted;
      ctx.textAlign = 'left';
      ctx.fillText('Bus:', cardX + 18, r1Y);
      ctx.fillText('Road:', cardX + 18, r2Y);

      ctx.font = font(c, 800, 26, true);
      ctx.textAlign = 'right';
      ctx.fillStyle = c.label;
      ctx.fillText(busR.text, cardX + cardW - 18, r1Y);
      ctx.fillStyle = roadR.masked ? c.warning : c.label;
      ctx.fillText(roadR.text, cardX + cardW - 18, r2Y);

      busRowBox = { x0: cardX + 6, y0: r1Y - 17, w: cardW - 12, h: 34 };
      speedRowBox = { x0: cardX + 6, y0: r2Y - 17, w: cardW - 12, h: 34 };
    } else {
      // Beat 2: Three compact columns inside the readout card showing all 3 true speeds
      const cols = [
        { key: 'bus', title: 'Bus', val: busR.text, col: c.s1 },
        { key: 'road', title: 'Road', val: roadR.text, col: c.s3 },
        { key: 'walker', title: 'Meena', val: meenaR.text, col: c.s5 },
      ];
      const cw = (cardW - 24) / 3;
      cols.forEach((col, i) => {
        const cx = cardX + 12 + i * cw + cw / 2;
        const bx = cardX + 12 + i * cw + 2;
        const active = this._frame === col.key;
        if (active) {
          rr(ctx, bx, cardY + 8, cw - 4, cardH - 16, 10);
          ctx.fillStyle = alpha(col.col, 0.2);
          ctx.fill();
          ctx.strokeStyle = col.col;
          ctx.lineWidth = 2.5;
          ctx.stroke();
        }
        ctx.font = font(c, 700, 26, false);
        ctx.textAlign = 'center';
        ctx.fillStyle = active ? c.label : c.labelMuted;
        ctx.fillText(col.title, cx, cardY + 29);

        ctx.font = font(c, 800, 26, true);
        ctx.fillStyle = active ? col.col : c.label;
        ctx.fillText(col.val, cx, cardY + 62);

        if (col.key === 'bus') busRowBox = { x0: bx, y0: cardY + 6, w: cw - 4, h: cardH - 12 };
      });
      speedRowBox = { x0: cardX, y0: cardY, w: cardW, h: cardH };
    }
    ctx.restore();

    return { camBox, busRowBox, speedRowBox };
  }

  draw(ctx, c) {
    drawBackdrop(ctx, c, 'dots');
    const st = this._kinematics();

    drawOutdoorRoad(ctx, c, ROAD_Y, st.camX, ORIGIN_X);

    // City bus cutaway (data-narr="bus")
    const bus = drawCityBus(ctx, c, {
      x: st.busScreenX,
      y: ROAD_Y,
      length: BUS_LEN,
      tone: 6,
      inside: true,
      roll: st.busRollM,
      ground: false,
    });

    // Meena inside the bus (seated on Beat 0, walking down aisle on Beats 1-2)
    const figH = 92;
    const floorY = bus.anchors.floor;
    const seat0 = bus.anchors.seats?.[1] ?? { x: st.busScreenX + SEAT_OFF, y: floorY - 26 };
    const meenaX = st.walking ? st.meenaScreenX : seat0.x;
    const meenaPose = st.walking
      ? (st.moving ? { name: 'walk', phase: st.walkPhase } : 'stand')
      : 'sit';

    drawAnu(ctx, c, {
      x: meenaX,
      y: floorY,
      height: figH,
      facing: 1,
      pose: meenaPose,
      mood: st.walking && st.moving ? 'happy' : 'smile',
      noShadow: true,
    });

    // Roadside observer Ravi on the right roadside footpath (data-narr="roadside")
    let raviBox = null;
    if (st.raviScreenX > -40 && st.raviScreenX < STAGE_W + 40) {
      drawRavi(ctx, c, {
        x: st.raviScreenX,
        y: ROAD_Y - 2,
        height: 98,
        facing: -1,
        pose: 'stand',
        clipboard: true,
        mood: 'smile',
      });
      raviBox = { x0: st.raviScreenX - 30, y0: ROAD_Y - 106, w: 60, h: 108 };
      if (st.raviScreenX > 48 && st.raviScreenX < STAGE_W - 48) {
        drawBadgePill(ctx, c, 'Ravi', st.raviScreenX, ROAD_Y - 122, {
          bg: c.raised, size: 26,
          frame: { x: 8, y: 106, w: STAGE_W - 16, h: STAGE_H - 114 },
        });
      }
    }

    // Active-frame speed arrow above Meena (never spoils 11.5 m/s on Beat 1!)
    const rep = this._reportedSpeed(this._frame);
    const arrowY = bus.box.y0 - 24;
    if (!rep.masked && rep.num > 0.05) {
      const len = clamp(42 + rep.num * 10, 56, 168);
      drawArrow(ctx, c, {
        x: clamp(meenaX - len * 0.35, 24, STAGE_W - len - 24),
        y: arrowY,
        dx: len,
        dy: 0,
        kind: 'velocity',
        width: 11,
        dot: true,
        label: rep.text,
        labelSize: 26,
        labelSide: -1,
        frame: { x: 10, y: 106, w: STAGE_W - 20, h: STAGE_H - 116 },
      });
    } else if (rep.masked) {
      drawBadgePill(ctx, c, 'Road: ?', clamp(meenaX, 90, STAGE_W - 90), arrowY, {
        bg: c.warning, size: 26,
        frame: { x: 10, y: 106, w: STAGE_W - 20, h: STAGE_H - 116 },
      });
    } else {
      drawBadgePill(ctx, c, '0 m/s', clamp(meenaX, 80, STAGE_W - 80), arrowY, {
        bg: c.raised, size: 26,
        frame: { x: 10, y: 106, w: STAGE_W - 20, h: STAGE_H - 116 },
      });
    }

    // Top camera & speed readout cards
    const ui = this._drawReadoutCards(ctx, c);

    // Focus cue rings for all 6 registered data-narr IDs
    if (this._isFocused('frame-camera') && ui.camBox) {
      this._drawFocusRing(ctx, c, ui.camBox.x0, ui.camBox.y0, ui.camBox.w, ui.camBox.h, 14);
    }
    if (this._isFocused('bus-readout') && ui.busRowBox) {
      this._drawFocusRing(ctx, c, ui.busRowBox.x0, ui.busRowBox.y0, ui.busRowBox.w, ui.busRowBox.h, 10);
    }
    if (this._isFocused('speed-readout') && ui.speedRowBox) {
      this._drawFocusRing(ctx, c, ui.speedRowBox.x0, ui.speedRowBox.y0, ui.speedRowBox.w, ui.speedRowBox.h, 12);
    }
    if (this._isFocused('meena')) {
      this._drawFocusRing(ctx, c, meenaX - 30, floorY - figH - 8, 60, figH + 14, 14);
    }
    if (this._isFocused('bus') && bus.box) {
      this._drawFocusRing(ctx, c, bus.box.x0, bus.box.y0, bus.box.w, bus.box.h, 16);
    }
    if (this._isFocused('roadside')) {
      const rx = raviBox ? raviBox.x0 : 480;
      const ry = raviBox ? raviBox.y0 : ROAD_Y - 106;
      const rw = raviBox ? raviBox.w : 140;
      const rh = raviBox ? raviBox.h : 108;
      this._drawFocusRing(ctx, c, rx, ry, rw, rh, 14);
    }
  }

  testState() {
    const rep = this._reportedSpeed(this._frame);
    return {
      stage: this.stage,
      frame: this._frame,
      world: this.currentWorld?.() ?? this._frame,
      walking: this.stage >= 1,
      running: !!this._runToken,
      speed: rep.num,
      speedText: rep.text,
      masked: rep.masked,
    };
  }
}
