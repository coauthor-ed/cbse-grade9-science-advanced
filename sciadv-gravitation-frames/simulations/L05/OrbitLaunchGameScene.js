// OrbitLaunchGameScene - mini-game (blk-l05-s08): launch a satellite horizontally along the
// tangent from a tall tower above Earth and discover a launch speed (km/s) that closes one
// full orbit around Earth without falling back or escaping into space.
// Physics: real Earth inverse-square symplectic Velocity-Verlet (GM = 398600 km^3/s^2,
// R = 6400 km, rSky = 24000 km, 1 anim s = 4800 real s). Deep-space Quill look via
// FramesSpace + FramesArrows; compact 680x340 fold-safe layout; theme tokens only.
import { SimScene } from 'simulations/base/kit/SimScene.js';
import { withChallenge } from 'simulations/base/ChallengeMode.js';
import { popAt, alpha, clamp } from 'simulations/base/kit/SimLook.js';
import { EARTH_R_KM, drawSpaceBackdrop, drawEarthGlobe, drawSatellite } from '../shared/FramesSpace.js';
import { drawArrow, drawBadgePill, arrowCol } from '../shared/FramesArrows.js';

const FRAME_W = 680;
const FRAME_H = 340;
const CX = 340;
const CY = 180;
const FRAME_RECT = { x: 10, y: 10, w: FRAME_W - 20, h: FRAME_H - 20 };

// Real Earth orbital parameters (radial distances strictly to scale: 37 px = 6400 km)
const GM_KM3_S2 = 398600;
const R_EARTH_KM = EARTH_R_KM;          // 6400 km -> 37 px
const R_SKY_KM = 24000;                 // 24000 km -> 138.75 px
const SC = 37 / R_EARTH_KM;             // 0.00578125 design px per km
const TIME_SCALE = 4800;                // 1 anim s = 4800 real s (~3.0 s circular lap at 6400 km)
const DT_SUB_REAL = 20;                 // max real-second Verlet substep for energy conservation
const WIN_TOL_KM = 600;                 // return-to-tower closure radius (km)
const POP_S = 0.9;                      // seconds for verdict pop / impact ring to settle

const H_MIN = 6400;
const H_MAX = 12800;
const H_STEP = 800;
const H_DEF = 6400;

const V_MIN = 2.0;
const V_MAX = 8.5;
const V_STEP = 0.1;
const V_DEF = 3.2;                      // strictly inside crash window (< 4.56 km/s) at 6400 km

const MAP0 = [[{ idx: 0 }]];

export class OrbitLaunchGameScene extends withChallenge(SimScene) {
  static WIDTH = FRAME_W;
  static HEIGHT = FRAME_H;
  static PORTRAIT_HEIGHT = 320;
  static CONTROLS_IN_SIGHT = true;
  static BEAT_STEP_MAP = MAP0;
  static CONTINUOUS = false;
  static NOTE_STAGE = -1;
  static ARIA_LABEL = 'Orbit launch game: pick a tower height in kilometres and launch speed in kilometres per second, then launch the satellite along the tangent to close one full orbit around Earth.';
  static OBJECTIVE = {
    prompt: {
      en: 'Pick tower height (km) and launch speed (km/s) to close one full orbit around Earth.',
    },
  };
  static SCORING = { tolerance: 0.02 };
  static CONTROLS = [
    { type: 'slider', id: 'height', label: 'Tower height', min: H_MIN, max: H_MAX, step: H_STEP, value: H_DEF, suffix: ' km' },
    { type: 'slider', id: 'speed', label: 'Launch speed', min: V_MIN, max: V_MAX, step: V_STEP, value: V_DEF, suffix: ' km/s' },
    { type: 'button', id: 'launch', label: 'Launch' },
    { type: 'button', id: 'reset', label: 'Reset' },
  ];

  constructor(container, config) {
    super(container, config);
    this._h = H_DEF;                    // tower height above surface, km
    this._v = V_DEF;                    // tangential launch speed, km/s
    this._craft = null;                 // { x, y, vx, vy, sx, sy, sweep, t } in km & km/s (y up)
    this._trace = [];                   // [{ x, y }] world km points of current flight
    this._outcome = null;               // 'fell' | 'orbit' | 'away'
    this._outcomeT = POP_S;
    this._outcomeBorn = -99;
    this._endPt = null;                 // { x, y } screen coords of final craft spot
    this._prevAng = Math.PI / 2;
    this._tangentDot = 0;
  }

  // ---- world <-> screen ----------------------------------------------------
  _r0Km() { return R_EARTH_KM + this._h; }
  _sx(xKm) { return CX + xKm * SC; }
  _sy(yKm) { return CY - yKm * SC; }
  _tipY() { return CY - this._r0Km() * SC; }

  _arrowLenPx(vKmS) {
    const u = clamp((vKmS - V_MIN) / (V_MAX - V_MIN), 0, 1);
    return 34 + u * 86;                 // 2.0..8.5 km/s -> 34..120 design px
  }

  enter(_stage) { /* single mount, no beats */ }

  _clearFlight() {
    this._craft = null;
    this._trace = [];
    this._outcome = null;
    this._outcomeT = POP_S;
    this._endPt = null;
  }

  _launch() {
    if (this._craft) return;
    const r0 = this._r0Km();
    const sx = 0, sy = r0;
    const vr = Math.max(1e-9, Math.abs(this._v));
    this._tangentDot = (sx * this._v + sy * 0) / (r0 * vr);
    this._craft = { x: sx, y: sy, vx: this._v, vy: 0, sx, sy, sweep: 0, t: 0 };
    this._prevAng = Math.PI / 2;
    this._trace = [{ x: sx, y: sy }];
    this._outcome = null;
    this._outcomeT = POP_S;
    this._endPt = null;
    this.animateFor(2500);              // rolling top-up in update() keeps longer orbits alive
    this.requestUiUpdate?.();
  }

  _accelKm(x, y) {
    const r2 = x * x + y * y;
    const r = Math.sqrt(r2);
    const k = r > 1 ? -GM_KM3_S2 / (r2 * r) : 0;
    return { x: k * x, y: k * y };
  }

  _finishFlight(kind, xKm, yKm) {
    this._craft = null;
    this._outcome = kind;
    this._outcomeT = 0;
    this._outcomeBorn = this.age;
    const px = clamp(this._sx(xKm), 24, FRAME_W - 24);
    const py = clamp(this._sy(yKm), 24, FRAME_H - 24);
    this._endPt = { x: px, y: py };
    if (kind === 'orbit') {
      this.celebrate(CX, this._tipY() - 6, 20);
      this.requestCheck?.();
    } else {
      this.oops(px, py);
    }
    this.animateFor(POP_S * 1000 + 450);
    this.requestUiUpdate?.();
  }

  update(d) {
    if (this._outcomeT < POP_S) this._outcomeT = Math.min(POP_S, this._outcomeT + d);
    const fl = this._craft;
    if (!fl) return;
    fl.t += d;
    this.animateFor(2500);
    const dtRealTotal = Math.min(Math.max(d, 0), 0.05) * TIME_SCALE;
    const subSteps = Math.max(1, Math.min(48, Math.ceil(dtRealTotal / DT_SUB_REAL)));
    const h = dtRealTotal / subSteps;

    for (let i = 0; i < subSteps && this._craft; i++) {
      const a1 = this._accelKm(fl.x, fl.y);
      const nx = fl.x + fl.vx * h + 0.5 * a1.x * h * h;
      const ny = fl.y + fl.vy * h + 0.5 * a1.y * h * h;
      const a2 = this._accelKm(nx, ny);
      fl.vx += 0.5 * (a1.x + a2.x) * h;
      fl.vy += 0.5 * (a1.y + a2.y) * h;
      fl.x = nx;
      fl.y = ny;

      const r = Math.hypot(fl.x, fl.y);
      if (r <= R_EARTH_KM) {
        this._trace.push({ x: fl.x, y: fl.y });
        this._finishFlight('fell', fl.x, fl.y);
        return;
      }
      if (r > R_SKY_KM) {
        this._trace.push({ x: fl.x, y: fl.y });
        const v2 = fl.vx * fl.vx + fl.vy * fl.vy;
        const energy = 0.5 * v2 - GM_KM3_S2 / r;
        this._finishFlight(energy >= 0 ? 'away' : 'wide', fl.x, fl.y);
        return;
      }

      const na = Math.atan2(fl.y, fl.x);
      let da = na - this._prevAng;
      if (da > Math.PI) da -= Math.PI * 2;
      if (da < -Math.PI) da += Math.PI * 2;
      this._prevAng = na;
      fl.sweep += Math.abs(da);

      if (fl.sweep >= Math.PI * 2 && Math.hypot(fl.x - fl.sx, fl.y - fl.sy) <= WIN_TOL_KM) {
        this._trace.push({ x: fl.sx, y: fl.sy });
        this._finishFlight('orbit', fl.sx, fl.sy);
        return;
      }

      const last = this._trace[this._trace.length - 1];
      if (!last || Math.hypot(fl.x - last.x, fl.y - last.y) > 220) {
        this._trace.push({ x: fl.x, y: fl.y });
        if (this._trace.length > 2400) this._trace.shift();
      }
    }
  }

  busy() { return !!this._craft || this._outcomeT < POP_S; }

  checkObjective() {
    if (!this._craft && this._outcome === 'orbit') return { ok: true };
    return null;
  }

  resetChallenge() {
    super.resetChallenge();
    this._h = H_DEF;
    this._v = V_DEF;
    this._clearFlight();
    this.requestUiUpdate?.();
  }

  // ---- host controls -------------------------------------------------------
  isControlDisabled(id) {
    return (id === 'height' || id === 'launch') && !!this._craft;
  }

  onControlChange(id, v) {
    if (!this._guard(id)) return;
    if (id === 'height') {
      if (this._craft) return;          // locked mid-flight so tower never shifts away
      const raw = clamp(Number(v), H_MIN, H_MAX);
      this._h = H_MIN + Math.round((raw - H_MIN) / H_STEP) * H_STEP;
      this._clearFlight();
    } else if (id === 'speed') {
      const s = Number(v);
      if (Number.isFinite(s)) {
        this._v = Math.round(clamp(s, V_MIN, V_MAX) * 10) / 10;
        if (!this._craft && this._outcome) this._clearFlight();
      }
    } else if (id === 'launch') {
      this._launch();
    } else if (id === 'reset') {
      if (this._craft || this._outcome || this._trace.length) {
        this._clearFlight();
      } else {
        this._h = H_DEF;
        this._v = V_DEF;
      }
    }
    this.requestUiUpdate?.();
  }

  getControlValue(id) {
    if (id === 'height') return this._h;
    if (id === 'speed') return this._v;
    return super.getControlValue(id);
  }

  pointerDown(p) {
    if (this._craft) return;
    const ty = this._tipY() - 6;
    if (Math.hypot(p.x - CX, p.y - ty) <= 44) this._launch();
  }

  // ---- drawing -------------------------------------------------------------
  draw(ctx, c) {
    // 1. Deep-space starfield (never outdoor sky/clouds/grass)
    drawSpaceBackdrop(ctx, c, { x: 0, y: 0, w: FRAME_W, h: FRAME_H, stars: 56, seed: 508 });

    // 2. Faint dashed circular sky boundary at rSky = 180 px (24000 km)
    const skyR = R_SKY_KM * SC;
    ctx.save();
    ctx.setLineDash([8, 8]);
    ctx.strokeStyle = alpha(c.glass, 0.44);
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(CX, CY, skyR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // 3. Flight path trace
    if (this._trace.length > 1) {
      const traceCol = this._outcome === 'orbit' ? c.good
        : this._outcome === 'fell' ? c.bad
        : (this._outcome === 'away' || this._outcome === 'wide') ? c.warning
        : arrowCol(c, 'velocity');
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(this._sx(this._trace[0].x), this._sy(this._trace[0].y));
      for (let i = 1; i < this._trace.length; i++) {
        ctx.lineTo(this._sx(this._trace[i].x), this._sy(this._trace[i].y));
      }
      ctx.strokeStyle = alpha(traceCol, 0.28);
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.strokeStyle = traceCol;
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.restore();
    }

    // 4. Chunky Quill Earth globe + north-pole launch tower
    const earthR = R_EARTH_KM * SC;     // 48 px
    const towerH = this._h * SC;        // 48..96 px
    const globe = drawEarthGlobe(ctx, c, { cx: CX, cy: CY, r: earthR, towerH });
    const satPerchY = globe.towerTip.y - 5;

    // 5. Satellite + live tangent velocity arrow
    const usedBoxes = [];
    // Quiet top-left tower height badge (outside rSky = 180 circle, clear of top verdict)
    const hBox = drawBadgePill(ctx, c, `h = ${this._h} km`, 96, 32, {
      bg: c.bgSurface, ink: c.label, rim: c.stroke, size: 26, frame: FRAME_RECT,
    });
    if (hBox) usedBoxes.push(hBox);

    if (this._craft) {
      const fl = this._craft;
      const sx = this._sx(fl.x);
      const sy = this._sy(fl.y);
      const speedKmS = Math.hypot(fl.vx, fl.vy);
      const vAng = Math.atan2(-fl.vy, fl.vx);
      const vLen = clamp(speedKmS * 9.5, 28, 86);
      drawArrow(ctx, c, {
        x: sx + Math.cos(vAng) * 14,
        y: sy + Math.sin(vAng) * 14,
        angle: vAng,
        length: vLen,
        kind: 'velocity',
        width: 9,
        dot: false,
      });
      drawSatellite(ctx, c, { cx: sx, cy: sy, scale: 0.54, angle: vAng * 0.25 - 0.18 });
      drawBadgePill(ctx, c, `${speedKmS.toFixed(1)} km/s`, FRAME_W - 86, 32, {
        bg: arrowCol(c, 'velocity'), size: 26, frame: FRAME_RECT, avoid: usedBoxes,
      });
    } else if (!this._outcome) {
      // Perched on tower tip: live scaled tangent velocity arrow + km/s pill badge
      const aStartX = CX + 17;
      const aLen = this._arrowLenPx(this._v);
      const arr = drawArrow(ctx, c, {
        x: aStartX,
        y: satPerchY,
        angle: 0,
        length: aLen,
        kind: 'velocity',
        width: 11,
        dot: false,
      });
      drawSatellite(ctx, c, { cx: CX, cy: satPerchY, scale: 0.54, angle: -0.22 });
      drawBadgePill(ctx, c, `${this._v.toFixed(1)} km/s`, arr.tip.x + 68, satPerchY, {
        bg: arrowCol(c, 'velocity'), size: 26, frame: FRAME_RECT, avoid: usedBoxes,
      });
    } else {
      // Settled outcome: satellite at return/impact/exit spot + crisp verdict pill
      const endX = this._outcome === 'orbit' ? CX : (this._endPt?.x ?? CX);
      const endY = this._outcome === 'orbit' ? satPerchY : (this._endPt?.y ?? satPerchY);
      drawSatellite(ctx, c, { cx: endX, cy: endY, scale: 0.54, angle: -0.22 });

      if (this._outcome !== 'orbit' && this._outcomeT < POP_S) {
        const ringCol = this._outcome === 'fell' ? c.bad : c.warning;
        const tFrac = this._outcomeT / POP_S;
        ctx.save();
        ctx.strokeStyle = alpha(ringCol, 1 - tFrac * 0.75);
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(endX, endY, 12 + tFrac * 26, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      const pop = popAt(this.age, this._outcomeBorn) || { scale: 1, alpha: 1 };
      const txt = this._outcome === 'orbit'
        ? 'One full orbit!'
        : this._outcome === 'fell'
          ? 'Fell back to Earth'
          : this._outcome === 'wide'
            ? 'Too wide \u2014 swung past view'
            : 'Escaped into space';
      const bg = this._outcome === 'orbit' ? c.good
        : this._outcome === 'fell' ? c.bad
        : c.warning;
      drawBadgePill(ctx, c, txt, CX, 24, {
        bg, size: 26, alpha: pop.alpha, frame: FRAME_RECT, avoid: usedBoxes,
      });
    }
  }

  // ---- probes --------------------------------------------------------------
  testState() {
    return {
      flying: !!this._craft,
      outcome: this._outcome,
      height: this._h,
      speed: this._v,
      r0Km: this._r0Km(),
      trace: this._trace.length,
      win: this.solved,
      heightLocked: this.isControlDisabled('height'),
      tangentDot: Math.round(this._tangentDot * 1000) / 1000,
    };
  }
}
