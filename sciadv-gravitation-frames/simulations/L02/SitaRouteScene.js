// SitaRouteScene.js - Exact textbook 0..5 x 0..6 km grid (PDF p.3 / printed p.12) on SimScene canvas.
// Sita's 3-leg school route: A(1,1) House -> B(3,1) Bus stop -> C(3,5) Signal -> D(4,5) School.
// Serves blk-l02-s04 (3 beats):
//   - b0: crisp 0..5 x 0..6 km grid + faint dotted guide + mini SimFigure Sita at A(1,1) + card (Foot/Bus/Total: —).
//   - b1: auto-plays 2.2 s trip (Sita walks A->B 2 km, mini city bus drives B->C 4 km & C->D 1 km, Total ticks to 7 km).
//   - b2: keeps ALL 3 solid road legs (7 km) drawn AND animates (0.9 s) dashed displacement arrow A->D (5 km, 53 deg N of E).
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  alpha, mix, darken, lighten, luma, inkOn, font, rr, clamp01, lerp,
  drawBackdrop,
} from 'simulations/base/kit/SimLook.js';
import { walkPhase } from 'simulations/base/kit/SimFigure.js';
import { indicate } from 'simulations/base/kit/SimFocus.js';
import { dur } from 'simulations/base/kit/SimAnim.js';
import { drawSita } from '../shared/FramesActors.js';
import { drawArrow } from '../shared/FramesArrows.js';

const TAU = Math.PI * 2;
const STAGE_W = 680;
const STAGE_H = 440;
const FOCUS_PULSE_S = 0.6;
const TRIP_DUR_S = 2.2;
const DISP_DUR_S = 0.9;

const MAP3 = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
];

// Exact book coordinates on x = 0..5 km (5 cols), y = 0..6 km (6 rows)
const PTS = {
  A: [1, 1],
  B: [3, 1],
  C: [3, 5],
  D: [4, 5],
};
const LEGS = [
  { id: 'AB', from: 'A', to: 'B', km: 2, mode: 'foot', label: '2 km' },
  { id: 'BC', from: 'B', to: 'C', km: 4, mode: 'bus',  label: '4 km' },
  { id: 'CD', from: 'C', to: 'D', km: 1, mode: 'bus',  label: '1 km' },
];

function drawCrispText(ctx, c, text, x, y, o = {}) {
  const sz = Math.max(26, o.size ?? 26);
  ctx.save();
  ctx.font = font(c, o.weight ?? 800, sz, o.display !== false);
  ctx.textAlign = o.align ?? 'center';
  ctx.textBaseline = o.baseline ?? 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = o.halo ?? 6;
  ctx.strokeStyle = alpha(c.bgSurface, 0.92);
  ctx.strokeText(text, x, y);
  ctx.fillStyle = o.col ?? c.label;
  ctx.fillText(text, x, y);
  ctx.restore();
}

// Compact top-down / map-view Quill city bus token-matched to FramesVehicles (c.s6)
function drawMiniBus(ctx, c, x, y, angleRad = 0) {
  const body = c.s6;
  const rim = darken(body, 0.45);
  const roof = lighten(body, 0.22);
  const glass = mix(c.glass, c.bgSurface, 0.25);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angleRad);
  // Subtle drop shadow
  rr(ctx, -17, -8, 34, 18, 5);
  ctx.fillStyle = alpha(darken(c.bgDeep, 0.5), 0.28);
  ctx.fill();
  // Main chassis
  rr(ctx, -17, -10, 34, 20, 5);
  ctx.fillStyle = body;
  ctx.fill();
  ctx.strokeStyle = rim;
  ctx.lineWidth = 2.2;
  ctx.stroke();
  // Roof panel
  rr(ctx, -12, -6.5, 20, 13, 3);
  ctx.fillStyle = roof;
  ctx.fill();
  // Front windshield
  rr(ctx, 9, -6.5, 5, 13, 2);
  ctx.fillStyle = glass;
  ctx.fill();
  ctx.strokeStyle = darken(glass, 0.35);
  ctx.lineWidth = 1.4;
  ctx.stroke();
  // Headlights
  ctx.fillStyle = c.gold;
  ctx.fillRect(14, -7.5, 2.5, 3.5);
  ctx.fillRect(14, 4, 2.5, 3.5);
  ctx.restore();
}

function distToSeg(px, py, ax, ay, bx, by) {
  const abx = bx - ax, aby = by - ay;
  const len2 = abx * abx + aby * aby || 1;
  const t = clamp01(((px - ax) * abx + (py - ay) * aby) / len2);
  return Math.hypot(px - (ax + abx * t), py - (ay + aby * t));
}

export class SitaRouteScene extends SimScene {
  static WIDTH = STAGE_W;
  static HEIGHT = STAGE_H;
  static SETTING = 'none';
  static IRIS = false;
  static NOTE_STAGE = -1;
  static CONTINUOUS = false;
  static CONTROLS_IN_SIGHT = true;
  static BEAT_STEP_MAP = MAP3;
  static FOCUS_IDS = ['grid-map', 'point-a', 'point-d', 'road-legs', 'distance-card', 'disp-arrow'];
  static CONTROLS = [
    { type: 'button', id: 'play', label: 'Play trip' },
  ];
  static ARIA_LABEL = 'Kilometre map grid from 0 to 5 km east and 0 to 6 km north showing Sita travelling from house A(1,1) to bus stop B(3,1), traffic signal C(3,5), and school D(4,5): 7 km of road distance versus 5 km straight displacement at 53 degrees north of east.';

  constructor(container, config) {
    super(container, config);
    this._animKind = 'fade'; // 'fade' | 'trip' | 'disp' | 'full'
    this._animT = 0;
    this._animDur = 0.4;
    this._selectedLeg = -1;
    this._tappedLegs = new Set();
    this._tapCelebrated = false;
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
    this._selectedLeg = -1;
    this._tappedLegs.clear();
    if (stage === 0) {
      this._animKind = 'fade';
      this._animDur = dur(0.4);
      this._animT = this._animDur > 0 ? 0 : this._animDur;
      if (this._animDur > 0) this.animateFor?.(700);
    } else if (stage === 1) {
      this._animKind = 'trip';
      this._animDur = dur(TRIP_DUR_S);
      this._animT = this._animDur > 0 ? 0 : this._animDur;
      if (this._animDur > 0) this.animateFor?.(2500);
    } else {
      // Beat 2: all 3 road legs (7 km) already drawn, dashed displacement arrow animates 0.9 s!
      this._animKind = 'disp';
      this._animDur = dur(DISP_DUR_S);
      this._animT = this._animDur > 0 ? 0 : this._animDur;
      if (this._animDur > 0) this.animateFor?.(1250);
    }
  }

  update(d) {
    if (this._animDur > 0 && this._animT < this._animDur) {
      this._animT = Math.min(this._animDur, this._animT + d);
    }
  }

  busy() {
    if (this._animDur > 0 && this._animT < this._animDur) return true;
    if (this._narrFocus.narrated && (this.clock - this._narrFocus.since) < FOCUS_PULSE_S) return true;
    return false;
  }

  _gridSpec() {
    // Exact 5 columns (0..5 km) x 6 rows (0..6 km)
    const u = 58;
    const gx = 68;
    const gy = 26;
    const gw = 5 * u; // 290 (x: 68..358)
    const gh = 6 * u; // 348 (y: 26..374)
    return {
      u, gx, gy, gw, gh,
      pt: (m) => ({ x: gx + m[0] * u, y: gy + (6 - m[1]) * u }),
    };
  }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'play') {
      this._selectedLeg = -1;
      if (this.stage === 2) {
        this._animKind = 'full';
        this._animDur = dur(TRIP_DUR_S + DISP_DUR_S);
      } else {
        this._animKind = 'trip';
        this._animDur = dur(TRIP_DUR_S);
      }
      this._animT = this._animDur > 0 ? 0 : this._animDur;
      if (this._animDur > 0) this.animateFor?.(Math.round((this._animDur + 0.35) * 1000));
      this.requestUiUpdate?.();
    }
  }

  pointerDown(p) {
    const g = this._gridSpec();
    let best = -1, bestD = 24;
    LEGS.forEach((L, idx) => {
      const a = g.pt(PTS[L.from]);
      const b = g.pt(PTS[L.to]);
      const d = distToSeg(p.x, p.y, a.x, a.y, b.x, b.y);
      if (d < bestD) { bestD = d; best = idx; }
    });
    if (best >= 0) {
      this._selectedLeg = best;
      this._tappedLegs.add(best);
      if (this._tappedLegs.size === 3 && !this._tapCelebrated) {
        this._tapCelebrated = true;
        const mid = g.pt([2.5, 3]);
        this.celebrate(mid.x, mid.y, 18);
      }
      this.animateFor?.(500);
      return true;
    }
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
    ctx.strokeStyle = alpha(c.accent, 0.32 + 0.28 * ind.k);
    ctx.lineWidth = 9;
    ctx.stroke();
    rr(ctx, x - pad, y - pad, w + pad * 2, h + pad * 2, r + 4);
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 3.5;
    ctx.stroke();
    ctx.restore();
  }

  _drawGrid(ctx, c, g) {
    const light = luma(c.bgSurface) > 0.5;
    ctx.save();
    rr(ctx, g.gx - 4, g.gy - 4, g.gw + 8, g.gh + 8, 10);
    ctx.fillStyle = alpha(c.bgSurface, light ? 0.65 : 0.48);
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, light ? 0.36 : 0.40);
    ctx.lineWidth = 2;
    ctx.stroke();

    // Exact 5 columns (0..5) and 6 rows (0..6)
    ctx.strokeStyle = alpha(c.annot, light ? 0.30 : 0.34);
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    for (let i = 0; i <= 5; i++) {
      const px = g.gx + i * g.u;
      ctx.moveTo(px, g.gy); ctx.lineTo(px, g.gy + g.gh);
    }
    for (let j = 0; j <= 6; j++) {
      const py = g.gy + j * g.u;
      ctx.moveTo(g.gx, py); ctx.lineTo(g.gx + g.gw, py);
    }
    ctx.stroke();

    // Crisp 26 px axis numbers (0..5 east, 0..6 north)
    ctx.font = font(c, 700, 26, false);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    for (let i = 0; i <= 5; i++) {
      ctx.fillText(String(i), g.gx + i * g.u, g.gy + g.gh + 10);
    }
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (let j = 0; j <= 6; j++) {
      ctx.fillText(String(j), g.gx - 12, g.gy + (6 - j) * g.u);
    }
    ctx.restore();
  }

  _tripProgress() {
    if (this._animKind === 'fade') {
      // Beat 0: only legs manually tapped show, otherwise 0
      const manualDone = this._tappedLegs.size;
      const p0 = this._tappedLegs.has(0) ? 1 : 0;
      const p1 = this._tappedLegs.has(1) ? 1 : 0;
      const p2 = this._tappedLegs.has(2) ? 1 : 0;
      return {
        legU: [p0, p1, p2],
        dispGrow: 0,
        showCounts: manualDone > 0,
        footKm: p0 * 2,
        busKm: p1 * 4 + p2 * 1,
        totalKm: p0 * 2 + p1 * 4 + p2 * 1,
        sitaAtA: true,
        actorMode: 'sita_stand',
        actorPos: PTS.A,
        actorFacing: 1,
        actorPhase: 0,
        busPos: null,
        busAngle: 0,
      };
    }

    if (this._animKind === 'disp') {
      // Beat 2: ALL 3 road legs settled at 7 km, dashed displacement arrow animates 0..1!
      const rawU = this._animDur > 0 ? clamp01(this._animT / this._animDur) : 1;
      const dEase = rawU * rawU * (3 - 2 * rawU);
      return {
        legU: [1, 1, 1],
        dispGrow: dEase,
        showCounts: true,
        footKm: 2,
        busKm: 5,
        totalKm: 7,
        sitaAtA: false,
        actorMode: 'bus_parked',
        actorPos: null,
        busPos: [4.56, 5],
        busAngle: 0,
      };
    }

    // 'trip' (Beat 1) or 'full' (Play trip on Beat 2)
    const tripT = Math.min(this._animT, TRIP_DUR_S);
    const uTrip = dur(TRIP_DUR_S) > 0 ? clamp01(tripT / TRIP_DUR_S) : 1;
    // Proportional to distance: 2/7 = 0.286, 4/7 = 0.571, 1/7 = 0.143
    const b1 = 0.30, b2 = 0.84;
    const u0 = clamp01(uTrip / b1);
    const u1 = clamp01((uTrip - b1) / (b2 - b1));
    const u2 = clamp01((uTrip - b2) / (1 - b2));

    let actorMode = 'sita_walk';
    let actorPos = null, actorPhase = 0;
    let busPos = null, busAngle = 0;
    if (uTrip < b1) {
      actorMode = 'sita_walk';
      actorPos = [lerp(1, 3, u0), 1];
      actorPhase = walkPhase(u0 * 2 * 58, 60, 'walk');
    } else if (uTrip < b2) {
      actorMode = 'bus_move';
      busPos = [3, lerp(1, 5, u1)];
      busAngle = -Math.PI / 2; // heading north
    } else {
      actorMode = uTrip < 0.995 ? 'bus_move' : 'bus_parked';
      busPos = [lerp(3, 4.56, u2), 5];
      busAngle = 0; // heading east, parks just past D(4,5) so arrowheads stay unobstructed
    }

    let dispGrow = 0;
    if (this._animKind === 'full') {
      const dT = Math.max(0, this._animT - TRIP_DUR_S);
      const dU = dur(DISP_DUR_S) > 0 ? clamp01(dT / DISP_DUR_S) : 1;
      dispGrow = dU * dU * (3 - 2 * dU);
    }

    const footKm = u0 * 2;
    const busKm = u1 * 4 + u2 * 1;
    return {
      legU: [u0, u1, u2],
      dispGrow,
      showCounts: true,
      footKm,
      busKm,
      totalKm: footKm + busKm,
      sitaAtA: false,
      actorMode,
      actorPos,
      actorFacing: 1,
      actorPhase,
      busPos,
      busAngle,
    };
  }

  _drawReadoutCard(ctx, c, st) {
    const x = 392, y = 26, w = 274, h = 196;
    const light = luma(c.bgSurface) > 0.5;
    const fill = light ? mix(c.bgSurface, c.raised, 0.35) : mix(c.bgSurface, c.raised, 0.65);
    const rim = darken(c.s2, light ? 0.32 : 0.25);

    ctx.save();
    rr(ctx, x, y + 3, w, h, 14);
    ctx.fillStyle = alpha(darken(fill, 0.45), 0.32);
    ctx.fill();
    rr(ctx, x, y, w, h, 14);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = rim;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.save();
    rr(ctx, x, y, w, h, 14);
    ctx.clip();
    ctx.fillStyle = c.s2;
    ctx.fillRect(x, y, w, 7);
    ctx.restore();

    ctx.font = font(c, 800, 26, true);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('Road distance', x + 16, y + 32);

    const fmtVal = (v) => (st.showCounts ? `${Math.round(v)} km` : '\u2014');
    const footStr = fmtVal(st.footKm);
    const busStr = st.showCounts && (st.legU[1] > 0.02 || st.legU[2] > 0.02)
      ? `${Math.round(st.busKm)} km`
      : (st.showCounts && st.legU[0] >= 1 ? '0 km' : '\u2014');
    const totStr = fmtVal(st.totalKm);

    ctx.font = font(c, 700, 26, false);
    ctx.fillStyle = c.label;
    ctx.fillText('Foot:', x + 16, y + 76);
    ctx.textAlign = 'right';
    ctx.fillStyle = light ? darken(c.s7, 0.28) : lighten(c.s7, 0.24);
    ctx.fillText(footStr, x + w - 16, y + 76);

    ctx.textAlign = 'left';
    ctx.fillStyle = c.label;
    ctx.fillText('Bus:', x + 16, y + 114);
    ctx.textAlign = 'right';
    ctx.fillStyle = light ? darken(c.s6, 0.34) : lighten(c.s6, 0.18);
    ctx.fillText(busStr, x + w - 16, y + 114);

    // Subtle divider
    ctx.strokeStyle = alpha(c.stroke, 0.35);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x + 14, y + 138);
    ctx.lineTo(x + w - 14, y + 138);
    ctx.stroke();

    ctx.font = font(c, 800, 28, true);
    ctx.textAlign = 'left';
    ctx.fillStyle = c.label;
    ctx.fillText('Total:', x + 16, y + 168);
    ctx.textAlign = 'right';
    ctx.fillStyle = light ? darken(c.s2, 0.28) : lighten(c.s2, 0.24);
    ctx.fillText(totStr, x + w - 16, y + 168);
    ctx.restore();

    return { x0: x, y0: y, w, h };
  }

  _drawLowerRightCard(ctx, c, st) {
    const x = 392, y = 240, w = 274, h = 152;
    const light = luma(c.bgSurface) > 0.5;
    const fill = light ? mix(c.bgSurface, c.raised, 0.35) : mix(c.bgSurface, c.raised, 0.65);

    if (this.stage === 2 && st.dispGrow > 0.15) {
      const a = clamp01((st.dispGrow - 0.15) / 0.45);
      const rim = darken(c.accent, light ? 0.32 : 0.25);
      ctx.save();
      ctx.globalAlpha *= a;
      rr(ctx, x, y + 3, w, h, 14);
      ctx.fillStyle = alpha(darken(fill, 0.45), 0.32);
      ctx.fill();
      rr(ctx, x, y, w, h, 14);
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.strokeStyle = rim;
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.save();
      rr(ctx, x, y, w, h, 14);
      ctx.clip();
      ctx.fillStyle = c.accent;
      ctx.fillRect(x, y, w, 7);
      ctx.restore();

      const cx = x + w / 2;
      ctx.font = font(c, 800, 26, true);
      ctx.fillStyle = c.label;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('Displacement', cx, y + 36);

      ctx.font = font(c, 800, 30, true);
      ctx.fillStyle = light ? darken(c.accent, 0.25) : lighten(c.accent, 0.25);
      ctx.fillText('5 km', cx, y + 80);

      ctx.font = font(c, 700, 26, true);
      ctx.fillStyle = c.label;
      ctx.fillText('53\u00b0 N of E', cx, y + 120);
      ctx.restore();
      return;
    }

    // Map key card on beats 0 & 1
    ctx.save();
    rr(ctx, x, y, w, h, 14);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.40);
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.font = font(c, 700, 26, false);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('A House    B Bus', x + 16, y + 38);
    ctx.fillText('C Signal   D School', x + 16, y + 78);
    ctx.fillStyle = light ? darken(c.s1, 0.25) : lighten(c.s1, 0.25);
    ctx.fillText('1 square = 1 km', x + 16, y + 120);
    ctx.restore();
  }

  draw(ctx, c) {
    drawBackdrop(ctx, c, 'plain', { setting: 'none' });
    const g = this._gridSpec();
    this._drawGrid(ctx, c, g);

    const st = this._tripProgress();
    const pA = g.pt(PTS.A);
    const pB = g.pt(PTS.B);
    const pC = g.pt(PTS.C);
    const pD = g.pt(PTS.D);
    const light = luma(c.bgSurface) > 0.5;

    // Faint dotted road guide A-B-C-D always visible
    ctx.save();
    ctx.setLineDash([7, 7]);
    ctx.strokeStyle = alpha(c.annot, light ? 0.58 : 0.62);
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(pA.x, pA.y);
    ctx.lineTo(pB.x, pB.y);
    ctx.lineTo(pC.x, pC.y);
    ctx.lineTo(pD.x, pD.y);
    ctx.stroke();
    ctx.restore();

    // Solid animated road legs
    const legCols = [c.s7, c.s2, c.s2];
    LEGS.forEach((L, idx) => {
      const a = g.pt(PTS[L.from]);
      const b = g.pt(PTS[L.to]);
      const u = st.legU[idx];
      const isSel = this._selectedLeg === idx;
      if (u > 0.01) {
        drawArrow(ctx, c, {
          x: a.x, y: a.y, x2: b.x, y2: b.y,
          col: isSel ? c.s4 : legCols[idx],
          width: isSel ? 12 : 9.5,
          grow: u,
          dot: false,
        });
      }
      // Crisp leg length labels (appear once leg > 55% drawn or tapped)
      if (u > 0.55 || isSel) {
        const lCol = isSel
          ? (light ? darken(c.s4, 0.25) : lighten(c.s4, 0.25))
          : (light ? darken(legCols[idx], 0.28) : lighten(legCols[idx], 0.24));
        if (idx === 0) {
          drawCrispText(ctx, c, '2 km', (a.x + b.x) / 2, a.y + 28, { size: 26, col: lCol });
        } else if (idx === 1) {
          drawCrispText(ctx, c, '4 km', a.x + 44, (a.y + b.y) / 2, { size: 26, col: lCol });
        } else {
          drawCrispText(ctx, c, '1 km', (a.x + b.x) / 2, a.y - 28, { size: 26, col: lCol });
        }
      }
    });

    // Dashed displacement arrow A(1,1) -> D(4,5) on beat 2 (or after full replay)
    if (st.dispGrow > 0.02) {
      drawArrow(ctx, c, {
        x: pA.x, y: pA.y, x2: pD.x, y2: pD.y,
        kind: 'displacement',
        dashed: true,
        width: 10.5,
        grow: st.dispGrow,
        dot: true,
      });
      const pillAlpha = clamp01((st.dispGrow - 0.25) / 0.45);
      if (pillAlpha > 0.02) {
        // Compact 2-line Quill pill tucked cleanly inside empty upper-left grid pocket (zero overlap!)
        const bx = 76, by = 114, bw = 138, bh = 68, brad = 14;
        const bg = c.accent;
        const rim = darken(bg, 0.42);
        ctx.save();
        ctx.globalAlpha *= pillAlpha;
        rr(ctx, bx, by + 3.5, bw, bh, brad);
        ctx.fillStyle = darken(bg, 0.44);
        ctx.fill();
        rr(ctx, bx, by, bw, bh, brad);
        ctx.fillStyle = bg;
        ctx.fill();
        ctx.strokeStyle = rim;
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.font = font(c, 800, 26, true);
        ctx.fillStyle = inkOn(c, bg);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('5 km,', bx + bw / 2, by + 22);
        ctx.fillText('53\u00b0 N of E', bx + bw / 2, by + 48);
        ctx.restore();
      }
    }

    // Landmarks A, B, C, D with exact book-style clear placement
    const marks = [
      { id: 'A', pt: pA, dx: -24, dy: 24, col: c.s1 },
      { id: 'B', pt: pB, dx: 24,  dy: 24, col: c.s7 },
      { id: 'C', pt: pC, dx: -24, dy: -22, col: c.s2 },
      { id: 'D', pt: pD, dx: 24,  dy: -30, col: c.accent },
    ];
    for (const m of marks) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(m.pt.x, m.pt.y, 8.5, 0, TAU);
      ctx.fillStyle = m.col;
      ctx.fill();
      ctx.strokeStyle = darken(m.col, 0.45);
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.restore();
      drawCrispText(ctx, c, m.id, m.pt.x + m.dx, m.pt.y + m.dy, { size: 26, col: c.label });
    }

    // Mini SimFigure Sita (walking A->B or standing at A on b0) and mini city bus (B->C->D)
    if (st.actorMode === 'sita_stand') {
      drawSita(ctx, c, { x: pA.x - 18, y: pA.y + 4, height: 60, facing: 1, walking: false, look: { top: 'mustard' } });
    } else if (st.actorMode === 'sita_walk' && st.actorPos) {
      const sp = g.pt(st.actorPos);
      drawSita(ctx, c, { x: sp.x, y: sp.y - 4, height: 60, facing: 1, walking: true, phase: st.actorPhase, look: { top: 'mustard' } });
    } else if (st.busPos) {
      const bp = g.pt(st.busPos);
      drawMiniBus(ctx, c, bp.x, bp.y, st.busAngle);
    }

    // Right readout cards
    const distCard = this._drawReadoutCard(ctx, c, st);
    this._drawLowerRightCard(ctx, c, st);

    // Focus cue rings for all 6 registered FOCUS_IDS
    if (this._isFocused('grid-map')) {
      this._drawFocusRing(ctx, c, g.gx - 6, g.gy - 6, g.gw + 12, g.gh + 12, 12);
    }
    if (this._isFocused('point-a')) {
      this._drawFocusRing(ctx, c, pA.x - 32, pA.y - 24, 64, 64, 16);
    }
    if (this._isFocused('point-d')) {
      this._drawFocusRing(ctx, c, pD.x - 28, pD.y - 36, 68, 64, 16);
    }
    if (this._isFocused('road-legs')) {
      this._drawFocusRing(ctx, c, pA.x - 16, pC.y - 16, (pD.x - pA.x) + 32, (pB.y - pC.y) + 32, 14);
    }
    if (this._isFocused('distance-card') && distCard) {
      this._drawFocusRing(ctx, c, distCard.x0, distCard.y0, distCard.w, distCard.h, 14);
    }
    if (this._isFocused('disp-arrow')) {
      this._drawFocusRing(ctx, c, pA.x - 18, pD.y - 18, (pD.x - pA.x) + 36, (pA.y - pD.y) + 36, 14);
    }
  }

  testState() {
    const st = this._tripProgress();
    return {
      stage: this.stage,
      footKm: Math.round(st.footKm),
      busKm: Math.round(st.busKm),
      totalKm: Math.round(st.totalKm),
      dispKm: st.dispGrow > 0.5 ? 5 : 0,
      arrow: st.dispGrow > 0.5,
      selectedLeg: this._selectedLeg,
      gridCols: 5,
      gridRows: 6,
    };
  }
}
