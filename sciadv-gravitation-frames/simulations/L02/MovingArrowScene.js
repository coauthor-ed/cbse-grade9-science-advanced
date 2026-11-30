// MovingArrowScene.js - Clean top-down Quill street map with school bus at steady 20 km/h.
// Serves blk-l02-s08 (3 beats, closing bridge to L03; zero mention of acceleration):
//   b0: auto-plays 1.6 s straight east run Start -> Bend 1; steady 20 km/h, fixed teal vel-arrow,
//       dashed disp-arrow growing east from Start. Deep link settles cleanly at Bend 1.
//   b1: auto-plays 3.6 s full rounded run Start -> Bend 1 -> Bend 2 -> School; speed holds at
//       20 km/h while teal vel-arrow turns smoothly (0 -> 41 deg N of E -> 0) and dashed disp-arrow
//       stretches continuously from Start to bus. Deep link settles at School with both arrows shown.
//   b2: pulses vel-arrow (0.5 s) with two crisp visual callouts beside the bus ("Turns direction"
//       with arc / "Changes speed" with length tick), settling cleanly at School.
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  alpha, mix, darken, lighten, luma, font, rr, stadium, clamp01,
  drawShadow,
} from 'simulations/base/kit/SimLook.js';
import { indicate } from 'simulations/base/kit/SimFocus.js';
import { dur } from 'simulations/base/kit/SimAnim.js';
import { drawArrow, drawBadgePill } from '../shared/FramesArrows.js';

const TAU = Math.PI * 2;
const STAGE_W = 680;
const STAGE_H = 440;
const FOCUS_PULSE_S = 0.6;

// Waypoints: leg 1 east (0 deg), leg 2 north-east (40.9 deg N of E), leg 3 east (0 deg)
const ROUTE = [[72, 344], [266, 344], [416, 214], [558, 214]];
const CORNER_R = 32;
const ROAD_W = 46;
const BUS_LEN = 58;
const BUS_W = 26;
const VEL_LEN = 66;
const KMH_SHOWN = 20;

const DUR_B0 = 1.6;
const DUR_B1 = 2.2;
const DUR_B2_PULSE = 0.55;

const MAP3 = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
];

// Subtle low-contrast top-down city blocks arranged around the street (no sky+grass, no white boxes)
const CITY_BLOCKS = [
  { x: 24,  y: 96,  w: 162, h: 120, roof: [42, 114, 72, 48] },
  { x: 204, y: 96,  w: 104, h: 108, roof: [220, 114, 56, 46] },
  { x: 24,  y: 232, w: 148, h: 72,  roof: [40, 246, 62, 40] },
  { x: 468, y: 36,  w: 186, h: 100, roof: [520, 52, 92, 54], school: true },
  { x: 356, y: 316, w: 130, h: 98,  roof: [374, 334, 60, 44] },
  { x: 504, y: 280, w: 152, h: 134, roof: [524, 298, 70, 52] },
];

// Polyline with rounded corners -> dense samples + cumulative arc length + straight leg-1 end fraction.
function buildRoute(pts) {
  const P = [];
  const push = (x, y) => P.push({ x, y });
  const pt = (q) => (Array.isArray(q) ? { x: q[0], y: q[1] } : q);
  const line = (a, b, step) => {
    const A = pt(a), B = pt(b);
    const d = Math.hypot(B.x - A.x, B.y - A.y);
    const n = Math.max(2, Math.round(d / step));
    for (let k = 1; k <= n; k++) {
      push(A.x + (B.x - A.x) * k / n, A.y + (B.y - A.y) * k / n);
    }
  };
  const bez = (p0, pc, p1, n) => {
    for (let k = 1; k <= n; k++) {
      const t = k / n, mt = 1 - t;
      push(
        mt * mt * p0.x + 2 * mt * t * pc.x + t * t * p1.x,
        mt * mt * p0.y + 2 * mt * t * pc.y + t * t * p1.y,
      );
    }
  };
  push(pts[0][0], pts[0][1]);
  let prev = pts[0];
  let leg1EndIdx = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    const p = pts[i], a = pts[i - 1], b = pts[i + 1];
    const la = Math.hypot(p[0] - a[0], p[1] - a[1]);
    const lb = Math.hypot(b[0] - p[0], b[1] - p[1]);
    const r = Math.min(CORNER_R, la / 2 - 4, lb / 2 - 4);
    const p0 = { x: p[0] + (a[0] - p[0]) / la * r, y: p[1] + (a[1] - p[1]) / la * r };
    const p1 = { x: p[0] + (b[0] - p[0]) / lb * r, y: p[1] + (b[1] - p[1]) / lb * r };
    line(prev, p0, 8);
    if (i === 1) leg1EndIdx = P.length - 1;
    bez(p0, { x: p[0], y: p[1] }, p1, 14);
    prev = p1;
  }
  line(prev, pts[pts.length - 1], 8);
  const cum = [0];
  for (let i = 1; i < P.length; i++) {
    cum.push(cum[i - 1] + Math.hypot(P[i].x - P[i - 1].x, P[i].y - P[i - 1].y));
  }
  const len = cum[cum.length - 1];
  const uLeg1 = cum[leg1EndIdx] / len;
  return { path: P, cum, len, uLeg1 };
}

function drawCrispText(ctx, c, text, x, y, o = {}) {
  const sz = Math.max(26, o.size ?? 26);
  ctx.save();
  ctx.font = font(c, o.weight ?? 800, sz, o.display !== false);
  ctx.textAlign = o.align ?? 'center';
  ctx.textBaseline = o.baseline ?? 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = o.halo ?? 6;
  ctx.strokeStyle = alpha(c.bgSurface, 0.94);
  ctx.strokeText(text, x, y);
  ctx.fillStyle = o.col ?? c.label;
  ctx.fillText(text, x, y);
  ctx.restore();
}

export class MovingArrowScene extends SimScene {
  static WIDTH = STAGE_W;
  static HEIGHT = STAGE_H;
  static SETTING = 'none';
  static IRIS = false;
  static NOTE_STAGE = -1;
  static CONTINUOUS = false;
  static CONTROLS_IN_SIGHT = true;
  static BEAT_STEP_MAP = MAP3;
  static FOCUS_IDS = ['bus', 'vel-arrow', 'speed-card', 'disp-arrow'];
  static CONTROLS = [{ type: 'button', id: 'replay', label: 'Replay' }];
  static ARIA_LABEL = 'Top-down street map showing a school bus moving at a steady 20 km/h. First it travels straight east to Bend 1 with a fixed velocity arrow, then it drives around two bends to School while the teal velocity arrow turns with the road and the dashed displacement arrow stretches from Start to the bus.';

  constructor(container, config) {
    super(container, config);
    const r = buildRoute(ROUTE);
    this._path = r.path;
    this._cum = r.cum;
    this._len = r.len;
    this._uLeg1 = r.uLeg1;
    this._u = r.uLeg1;
    this._uTarget = r.uLeg1;
    this._rolling = false;
    this._dur = dur(DUR_B0);
    this._elapsed = 0;
    this._pulseT = 0;
    this._pulseDur = 0;
    this._runs = 0;
    this._speedShown = KMH_SHOWN;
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

  enter(stage) {
    this._runs = 0;
    this._pulseT = 0;
    this._pulseDur = 0;
    if (stage === 0) {
      this._uTarget = this._uLeg1;
      const dS = dur(DUR_B0);
      if (dS > 0) {
        this._u = 0;
        this._dur = dS;
        this._elapsed = 0;
        this._rolling = true;
        this.animateFor?.(1800);
      } else {
        this._u = this._uLeg1;
        this._dur = 0;
        this._elapsed = 0;
        this._rolling = false;
      }
    } else if (stage === 1) {
      this._uTarget = 1;
      const dS = dur(DUR_B1);
      if (dS > 0) {
        this._u = 0;
        this._dur = dS;
        this._elapsed = 0;
        this._rolling = true;
        this.animateFor?.(2500);
      } else {
        this._u = 1;
        this._dur = 0;
        this._elapsed = 0;
        this._rolling = false;
      }
    } else {
      // Beat 2: bus settled at School, pulse vel-arrow (0.55 s) with two visual callouts
      this._u = 1;
      this._uTarget = 1;
      this._rolling = false;
      this._dur = 0;
      this._elapsed = 0;
      this._pulseDur = dur(DUR_B2_PULSE);
      this._pulseT = this._pulseDur > 0 ? 0 : this._pulseDur;
      if (this._pulseDur > 0) this.animateFor?.(850);
    }
  }

  _startReplay() {
    if (this._rolling) return;
    const isLeg1Only = this.stage === 0;
    this._uTarget = isLeg1Only ? this._uLeg1 : 1;
    const rawS = isLeg1Only ? DUR_B0 : DUR_B1;
    const dS = dur(rawS);
    this._pulseT = 0;
    this._pulseDur = 0;
    if (dS > 0) {
      this._u = 0;
      this._dur = dS;
      this._elapsed = 0;
      this._rolling = true;
      this.animateFor?.(isLeg1Only ? 1800 : 2500);
    } else {
      this._u = this._uTarget;
      this._rolling = false;
      this._runs += 1;
    }
    this.requestUiUpdate?.();
  }

  update(d) {
    if (this._rolling) {
      this._elapsed += d;
      const frac = this._dur > 0 ? clamp01(this._elapsed / this._dur) : 1;
      // Constant-speed traversal along sampled arc length
      this._u = this._uTarget * frac;
      if (frac >= 1) {
        this._u = this._uTarget;
        this._rolling = false;
        this._runs += 1;
        this.requestUiUpdate?.();
      }
    }
    if (this._pulseDur > 0 && this._pulseT < this._pulseDur) {
      this._pulseT = Math.min(this._pulseDur, this._pulseT + d);
    }
  }

  busy() {
    if (this._rolling) return true;
    if (this._pulseDur > 0 && this._pulseT < this._pulseDur) return true;
    if (this._narrFocus.narrated && (this.clock - this._narrFocus.since) < FOCUS_PULSE_S) return true;
    return false;
  }

  _ptAt(u) {
    const t = clamp01(u) * this._len;
    const cum = this._cum;
    let i = 1;
    while (i < cum.length - 1 && cum[i] < t) i++;
    const a = this._path[i - 1], b = this._path[i];
    const seg = cum[i] - cum[i - 1] || 1;
    const k = (t - cum[i - 1]) / seg;
    return {
      x: a.x + (b.x - a.x) * k,
      y: a.y + (b.y - a.y) * k,
      ang: Math.atan2(b.y - a.y, b.x - a.x),
    };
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
    ctx.strokeStyle = alpha(c.accent, 0.34 + 0.30 * ind.k);
    ctx.lineWidth = 9;
    ctx.stroke();
    rr(ctx, x - pad, y - pad, w + pad * 2, h + pad * 2, r + 4);
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 3.5;
    ctx.stroke();
    ctx.restore();
  }

  _drawMapGround(ctx, c) {
    const day = luma(c.bgSurface) > 0.5;
    // Matte slate-parchment map ground (context-true top-down map, zero sky+grass)
    const ground = day
      ? mix(c.bgSurface, c.bgDeep, 0.30)
      : mix(c.bgDeep, c.bgSurface, 0.28);
    ctx.fillStyle = ground;
    ctx.fillRect(0, 0, STAGE_W, STAGE_H);

    // Subtle secondary map grid lanes for cartographic depth
    ctx.save();
    ctx.strokeStyle = alpha(c.stroke, day ? 0.14 : 0.18);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let x = 194; x < STAGE_W; x += 170) {
      ctx.moveTo(x, 0); ctx.lineTo(x, STAGE_H);
    }
    for (let y = 224; y < STAGE_H; y += 160) {
      ctx.moveTo(0, y); ctx.lineTo(STAGE_W, y);
    }
    ctx.stroke();

    // Subtle low-contrast top-down city blocks (flat fill + cushion shade + rim, never white boxes)
    const blockBase = day
      ? mix(c.bgSurface, c.waste, 0.32)
      : mix(c.bgSurface, c.raised, 0.55);
    const blockRim = darken(blockBase, day ? 0.24 : 0.32);
    const roofBase = mix(blockBase, c.s6, day ? 0.16 : 0.14);
    const schoolRoof = mix(blockBase, c.s3, day ? 0.24 : 0.22);

    for (const b of CITY_BLOCKS) {
      // Soft ground lip
      rr(ctx, b.x, b.y + 3, b.w, b.h, 12);
      ctx.fillStyle = alpha(darken(ground, 0.35), 0.32);
      ctx.fill();
      // Parcel fill + rim
      rr(ctx, b.x, b.y, b.w, b.h, 12);
      ctx.fillStyle = blockBase;
      ctx.fill();
      ctx.strokeStyle = alpha(blockRim, 0.65);
      ctx.lineWidth = 2;
      ctx.stroke();
      // Inner top-down building roof block
      const [rx, ry, rw, rh] = b.roof;
      const rc = b.school ? schoolRoof : roofBase;
      rr(ctx, rx, ry + 2.5, rw, rh, 7);
      ctx.fillStyle = alpha(darken(rc, 0.36), 0.45);
      ctx.fill();
      rr(ctx, rx, ry, rw, rh, 7);
      ctx.fillStyle = rc;
      ctx.fill();
      ctx.strokeStyle = alpha(darken(rc, 0.32), 0.7);
      ctx.lineWidth = 1.8;
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawRoad(ctx, c) {
    const p = this._path;
    const day = luma(c.bgSurface) > 0.5;
    const asphalt = day
      ? mix(c.bgDeep, c.label, 0.34)
      : mix(c.bgSurface, c.waste, 0.36);
    const kerb = darken(asphalt, 0.40);
    const lane = day ? lighten(asphalt, 0.55) : alpha(c.gold, 0.85);

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const trace = () => {
      ctx.beginPath();
      ctx.moveTo(p[0].x, p[0].y);
      for (let i = 1; i < p.length; i++) ctx.lineTo(p[i].x, p[i].y);
    };

    // Road drop lip
    ctx.save();
    ctx.translate(0, 4);
    trace();
    ctx.strokeStyle = alpha(kerb, 0.45);
    ctx.lineWidth = ROAD_W + 6;
    ctx.stroke();
    ctx.restore();

    // Outer kerb rim
    trace();
    ctx.strokeStyle = kerb;
    ctx.lineWidth = ROAD_W + 6;
    ctx.stroke();

    // Warm-grey asphalt road body
    trace();
    ctx.strokeStyle = asphalt;
    ctx.lineWidth = ROAD_W;
    ctx.stroke();

    // Dashed centre line
    trace();
    ctx.strokeStyle = lane;
    ctx.lineWidth = 3;
    ctx.setLineDash([14, 14]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  _drawStops(ctx, c) {
    const stops = [
      { pt: ROUTE[0], label: 'Start',  lx: 72,  ly: 396, ring: c.accent },
      { pt: ROUTE[1], label: 'Bend 1', lx: 266, ly: 396, ring: null },
      { pt: ROUTE[2], label: 'Bend 2', lx: 384, ly: 158, ring: null },
      { pt: ROUTE[3], label: 'School', lx: 558, ly: 160, ring: c.s3 },
    ];
    for (const s of stops) {
      const [x, y] = s.pt;
      ctx.save();
      if (s.ring) {
        ctx.beginPath();
        ctx.arc(x, y, 14, 0, TAU);
        ctx.strokeStyle = alpha(s.ring, 0.85);
        ctx.lineWidth = 3;
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(x, y, 8, 0, TAU);
      ctx.fillStyle = c.bgSurface;
      ctx.fill();
      ctx.strokeStyle = s.ring ?? c.label;
      ctx.lineWidth = 2.8;
      ctx.stroke();
      ctx.restore();
      drawCrispText(ctx, c, s.label, s.lx, s.ly, { size: 26, col: c.label });
    }
  }

  _drawSpeedCard(ctx, c) {
    const x = 18, y = 14, w = 264, h = 62;
    const day = luma(c.bgSurface) > 0.5;
    const fill = day ? mix(c.bgSurface, c.raised, 0.35) : mix(c.bgSurface, c.raised, 0.72);
    const rim = darken(c.s7, day ? 0.32 : 0.25);

    ctx.save();
    rr(ctx, x, y + 3.5, w, h, 14);
    ctx.fillStyle = alpha(darken(fill, 0.45), 0.36);
    ctx.fill();
    rr(ctx, x, y, w, h, 14);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = rim;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Left teal accent bar matching velocity arrow grammar
    ctx.save();
    rr(ctx, x, y, w, h, 14);
    ctx.clip();
    ctx.fillStyle = c.s7;
    ctx.fillRect(x, y, 8, h);
    ctx.restore();

    ctx.font = font(c, 800, 26, true);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`Speed: ${this._speedShown} km/h`, x + 22, y + h / 2 + 1);
    ctx.restore();

    return { x0: x, y0: y, w, h };
  }

  _drawTopDownBus(ctx, c, x, y, ang) {
    drawShadow(ctx, c, x, y + 4, BUS_LEN * 0.54, BUS_W * 0.48);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);

    const body = c.gold;
    const rim = darken(body, 0.42);
    const hw = BUS_LEN / 2;
    const hh = BUS_W / 2;

    // Lower body rim + flat fill
    stadium(ctx, -hw, -hh, BUS_LEN, BUS_W);
    ctx.fillStyle = body;
    ctx.fill();

    // Subtle cushion shade on bottom side
    ctx.save();
    stadium(ctx, -hw, -hh, BUS_LEN, BUS_W);
    ctx.clip();
    ctx.fillStyle = alpha(darken(body, 0.22), 0.55);
    ctx.fillRect(-hw, 3, BUS_LEN, hh);
    ctx.restore();

    // Chunky rim
    stadium(ctx, -hw, -hh, BUS_LEN, BUS_W);
    ctx.strokeStyle = rim;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Lit roof panel
    rr(ctx, -hw + 9, -hh + 5, BUS_LEN - 20, BUS_W - 10, 6);
    ctx.fillStyle = lighten(body, 0.16);
    ctx.fill();
    ctx.strokeStyle = alpha(rim, 0.55);
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Front windscreen & rear glass
    ctx.fillStyle = darken(c.glass, 0.22);
    rr(ctx, hw - 10, -hh + 3, 7, BUS_W - 6, 2.5);
    ctx.fill();
    rr(ctx, -hw + 3, -hh + 4, 4.5, BUS_W - 8, 2);
    ctx.fill();

    // Side window strips
    ctx.fillStyle = alpha(darken(c.glass, 0.25), 0.9);
    rr(ctx, -hw + 11, -hh + 1.5, BUS_LEN - 24, 3, 1.5);
    ctx.fill();
    rr(ctx, -hw + 11, hh - 4.5, BUS_LEN - 24, 3, 1.5);
    ctx.fill();

    // Roof hatch
    rr(ctx, -5, -5, 11, 10, 2.5);
    ctx.fillStyle = darken(body, 0.18);
    ctx.fill();

    // Front headlight pips
    ctx.fillStyle = lighten(c.gold, 0.55);
    ctx.beginPath();
    ctx.arc(hw - 1.5, -hh + 5.5, 2.3, 0, TAU);
    ctx.arc(hw - 1.5, hh - 5.5, 2.3, 0, TAU);
    ctx.fill();

    ctx.restore();
  }

  _drawBeat2Callouts(ctx, c) {
    // Two crisp visual cues beside the bus at School (zero mention of acceleration — L03 fence!)
    const day = luma(c.bgSurface) > 0.5;
    const cardBg = day ? mix(c.bgSurface, c.raised, 0.35) : mix(c.bgSurface, c.raised, 0.72);
    const x = 354, w = 304, h = 50;
    const rows = [
      { y: 292, text: 'Turns direction', icon: 'turn', col: c.s7 },
      { y: 356, text: 'Changes speed',   icon: 'len',  col: c.s2 },
    ];
    for (const row of rows) {
      ctx.save();
      rr(ctx, x, row.y + 3, w, h, 12);
      ctx.fillStyle = alpha(darken(cardBg, 0.42), 0.32);
      ctx.fill();
      rr(ctx, x, row.y, w, h, 12);
      ctx.fillStyle = cardBg;
      ctx.fill();
      ctx.strokeStyle = darken(row.col, 0.30);
      ctx.lineWidth = 2.4;
      ctx.stroke();

      // Icon disc on left of callout
      const icx = x + 28, icy = row.y + h / 2;
      ctx.beginPath();
      ctx.arc(icx, icy, 16, 0, TAU);
      ctx.fillStyle = alpha(row.col, 0.20);
      ctx.fill();
      ctx.strokeStyle = row.col;
      ctx.lineWidth = 2.4;
      ctx.stroke();

      ctx.strokeStyle = row.col;
      ctx.fillStyle = row.col;
      ctx.lineCap = 'round';
      ctx.lineWidth = 2.6;
      if (row.icon === 'turn') {
        // Curved turn arc + tiny arrowhead
        ctx.beginPath();
        ctx.arc(icx, icy + 3, 9, -Math.PI * 0.85, -Math.PI * 0.15, false);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(icx + 9, icy - 1);
        ctx.lineTo(icx + 4, icy - 5);
        ctx.lineTo(icx + 9, icy - 7);
        ctx.closePath();
        ctx.fill();
      } else {
        // Horizontal length-tick arrow
        ctx.beginPath();
        ctx.moveTo(icx - 9, icy);
        ctx.lineTo(icx + 9, icy);
        ctx.moveTo(icx - 9, icy - 5);
        ctx.lineTo(icx - 9, icy + 5);
        ctx.moveTo(icx + 9, icy - 5);
        ctx.lineTo(icx + 9, icy + 5);
        ctx.stroke();
      }

      ctx.font = font(c, 800, 26, true);
      ctx.fillStyle = c.label;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(row.text, x + 54, row.y + h / 2 + 1);
      ctx.restore();
    }
  }

  draw(ctx, c) {
    this._drawMapGround(ctx, c);
    this._drawRoad(ctx, c);
    this._drawStops(ctx, c);

    const startPt = this._ptAt(0);
    const bus = this._ptAt(this._u);
    const hx = Math.cos(bus.ang);
    const hy = Math.sin(bus.ang);

    // Displacement arrow: Start -> bus rear/centre (dashed primary accent)
    const dispDx = bus.x - startPt.x;
    const dispDy = bus.y - startPt.y;
    const dispLen = Math.hypot(dispDx, dispDy);
    let dispEndX = bus.x;
    let dispEndY = bus.y;
    if (dispLen > 34) {
      const ux = dispDx / dispLen;
      const uy = dispDy / dispLen;
      dispEndX = bus.x - ux * 28;
      dispEndY = bus.y - uy * 28;
    }

    if (this._isFocused('disp-arrow') && dispLen > 24) {
      const u = clamp01((this.clock - this._narrFocus.since) / FOCUS_PULSE_S);
      const ind = indicate(u, 0.10);
      ctx.save();
      ctx.lineCap = 'round';
      ctx.strokeStyle = alpha(c.accent, 0.34 + 0.30 * ind.k);
      ctx.lineWidth = 22 + ind.k * 6;
      ctx.beginPath();
      ctx.moveTo(startPt.x, startPt.y);
      ctx.lineTo(dispEndX, dispEndY);
      ctx.stroke();
      ctx.restore();
    }

    if (dispLen > 12) {
      drawArrow(ctx, c, {
        x: startPt.x, y: startPt.y,
        x2: dispEndX, y2: dispEndY,
        kind: 'displacement',
        dashed: true,
        glow: false,
        width: 9.5,
        dot: true,
      });
    }

    // Top-down Quill school bus
    this._drawTopDownBus(ctx, c, bus.x, bus.y, bus.ang);

    // Teal velocity arrow anchored at bus nose (turns smoothly with bus heading; fixed length!)
    const velX = bus.x + hx * (BUS_LEN * 0.5 + 3);
    const velY = bus.y + hy * (BUS_LEN * 0.5 + 3);
    let pulseScale = 1;
    let pulseGlow = false;
    if (this.stage === 2 && this._pulseDur > 0 && this._pulseT < this._pulseDur) {
      const ind = indicate(clamp01(this._pulseT / this._pulseDur), 0.12);
      pulseScale = ind.s;
      pulseGlow = ind.k > 0.05;
    }
    const velArr = drawArrow(ctx, c, {
      x: velX, y: velY,
      angle: bus.ang,
      length: VEL_LEN * pulseScale,
      kind: 'velocity',
      width: 11,
      glow: pulseGlow || this._isFocused('vel-arrow'),
      dot: false,
    });

    // Speedometer readout card (always steady 20 km/h)
    const speedBox = this._drawSpeedCard(ctx, c);

    // Beat 2 visual callouts ("Turns direction" / "Changes speed", zero acceleration mention)
    if (this.stage === 2 && !this._rolling) {
      this._drawBeat2Callouts(ctx, c);
    }

    // Settled-frame arrow legend pills ease in smoothly over the final 15% of the run (no pop)
    const runFrac = this._rolling && this._dur > 0 ? clamp01(this._elapsed / this._dur) : 1;
    const easeIn = (u) => { const k = clamp01(u); return k * k * (3 - 2 * k); };
    if (this.stage === 1) {
      const a = easeIn((runFrac - 0.85) / 0.15);
      if (a > 0.02) {
        drawBadgePill(ctx, c, 'Velocity', 598, 266, { bg: c.s7, size: 26, alpha: a });
        drawBadgePill(ctx, c, 'Displacement', 252, 260, { bg: c.accent, size: 26, alpha: a });
      }
    } else if (this.stage === 0) {
      const a = easeIn((runFrac - 0.78) / 0.22);
      if (a > 0.02) {
        drawBadgePill(ctx, c, 'Velocity', 332, 286, { bg: c.s7, size: 26, alpha: a });
      }
    }

    // Focus cue rings
    if (this._isFocused('speed-card') && speedBox) {
      this._drawFocusRing(ctx, c, speedBox.x0, speedBox.y0, speedBox.w, speedBox.h, 14);
    }
    if (this._isFocused('bus')) {
      this._drawFocusRing(ctx, c, bus.x - 38, bus.y - 24, 76, 48, 16);
    }
    if (this._isFocused('vel-arrow') && velArr) {
      const vx0 = Math.min(velArr.tail.x, velArr.tip.x) - 12;
      const vy0 = Math.min(velArr.tail.y, velArr.tip.y) - 16;
      const vw = Math.max(36, Math.abs(velArr.tip.x - velArr.tail.x) + 24);
      const vh = Math.max(32, Math.abs(velArr.tip.y - velArr.tail.y) + 32);
      this._drawFocusRing(ctx, c, vx0, vy0, vw, vh, 12);
    }
  }

  onControlChange(id, v) {
    if (!this._guard(id)) return;
    if (id === 'replay' && v === true) this._startReplay();
    this.requestUiUpdate?.();
  }

  isControlDisabled(id) {
    if (id === 'replay') return this._rolling;
    return super.isControlDisabled(id);
  }

  // Tap bus to replay, strictly guarded by busy() so clicks NEVER truncate an active animateFor
  pointerDown(p) {
    if (this.busy()) return false;
    const b = this._ptAt(this._u);
    if (Math.hypot(p.x - b.x, p.y - b.y) > 46) return false;
    this._startReplay();
    return true;
  }

  testState() {
    const b = this._ptAt(this._u);
    return {
      stage: this.stage,
      running: this._rolling,
      u: Number(this._u.toFixed(3)),
      speedShown: this._speedShown,
      runs: this._runs,
      busAtBend1: Math.abs(this._u - this._uLeg1) < 0.02 && !this._rolling,
      busAtSchool: this._u >= 0.99 && !this._rolling,
      headingDeg: Math.round(-b.ang * 180 / Math.PI),
      headingLeg2Deg: Math.round(-this._ptAt(0.55).ang * 180 / Math.PI),
    };
  }
}
