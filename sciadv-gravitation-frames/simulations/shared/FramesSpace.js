// FramesSpace.js - Shared space, orbit, whirled-ring, and Earth gravity cutaway cast for
// sciadv-gravitation-frames. Reuses/extends ../L05/RingThreadKit.js (left untouched).
// Deep space backdrop wins in BOTH light and dark themes using theme tokens ONLY.
import {
  W, H, mix, alpha, lighten, darken, luma, inkOn, font, rr, ellipse,
  mulberry32, clamp, clamp01,
} from 'simulations/base/kit/SimLook.js';
import { drawSpeedometer } from 'simulations/base/kit/SimTrack.js';
import {
  RING_R, PIVOT_R, PULL_PX, VEL_PX, BALANCE_REV,
  pullCol, velCol, orbitPoint, threadUnit, tangentUnit,
  drawPivot, drawRing, drawThread, drawFray, drawKeptPath, drawRightAngle, drawRideArrows,
} from '../L05/RingThreadKit.js';
import { drawArrow, drawBadgePill } from './FramesArrows.js';

export {
  RING_R, PIVOT_R, PULL_PX, VEL_PX, BALANCE_REV,
  pullCol, velCol, orbitPoint, threadUnit, tangentUnit,
  drawPivot, drawRing, drawThread, drawFray, drawKeptPath, drawRightAngle, drawRideArrows,
};

const TAU = Math.PI * 2;
const D2R = Math.PI / 180;
const isDay = (c) => luma(c.bgDeep) > 0.5;
const steelOf = (c) => lighten(mix(c.waste, c.glass, 0.3), 0.24);

/** Reference Earth constants matching textbook worked examples (pp. 21-23). */
export const EARTH_R_KM = 6400;
export const G_SURFACE = 9.8;
export const ESCAPE_RATIO = Math.SQRT2; // ~1.4142 v_c

// ---- Pure Gravity & Orbital Physics Helpers --------------------------------------------

/**
 * gravityAtHeight(hKm, R, g0)
 * Exact inverse-square gravity above Earth's surface: g_h = g0 * (R / (R + h))^2.
 * At h = 800 km, R = 6400 km, g0 = 9.8 -> 7.743... -> 7.74 m/s^2.
 */
export function gravityAtHeight(hKm, R = EARTH_R_KM, g0 = G_SURFACE) {
  const h = Math.max(0, hKm);
  const ratio = R / (R + h);
  return g0 * ratio * ratio;
}

/**
 * gravityAtDepth(dKm, R, g0)
 * Uniform-density shell-theorem gravity inside Earth: g_d = g0 * (1 - d / R).
 * At d = 5760 km (9R/10), g_d = 0.98 = g/10. At centre d = R, g_d = 0.
 */
export function gravityAtDepth(dKm, R = EARTH_R_KM, g0 = G_SURFACE) {
  const d = clamp(dKm, 0, R);
  return g0 * (1 - d / R);
}

/**
 * orbitStep(speedRatio, t, o)
 * Pure stateless symplectic Velocity-Verlet orbit stepper from periapsis (r0, 0) with
 * initial tangential speed v0 = speedRatio * v_c.
 * - speedRatio = 1.0 -> exact circle of radius r0.
 * - 1.0 < speedRatio < sqrt(2) (~1.414) -> exact closed ellipse (NEVER spirals in!).
 * - speedRatio >= sqrt(2) -> exact parabolic / hyperbolic escape trajectory.
 * - speedRatio < 1.0 -> inner ellipse (marks `crashed` if r <= rBody).
 * o: { cx = 340, cy = 260, r0 = 110, rBody = 36, omega0 = 1.0, trailSteps = 48, ccw = true }
 */
export function orbitStep(speedRatio, t, o = {}) {
  const cx = o.cx ?? 340, cy = o.cy ?? 260;
  const r0 = o.r0 ?? 110, rBody = o.rBody ?? 34;
  const omega0 = o.omega0 ?? 1.0; // circular angular speed (rad/s)
  const dir = o.ccw === false ? 1 : -1; // -1 = CCW on screen (y down)
  // Set gravitational parameter mu so v_c = omega0 * r0 => mu = omega0^2 * r0^3
  const mu = omega0 * omega0 * r0 * r0 * r0;
  const vc = omega0 * r0;
  const tt = Math.max(0, t);

  let x = r0, y = 0;
  let vx = 0, vy = dir * speedRatio * vc;
  const dt = 0.004;
  const steps = Math.min(4000, Math.round(tt / dt));
  const trailEvery = Math.max(1, Math.floor(steps / (o.trailSteps ?? 60)));
  const trail = [{ x: cx + x, y: cy + y }];
  let crashed = false;

  const accel = (px, py) => {
    const r2 = px * px + py * py;
    const r = Math.sqrt(r2);
    const invR3 = r > 1e-4 ? -mu / (r2 * r) : 0;
    return [invR3 * px, invR3 * py, r];
  };

  let [ax, ay, r] = accel(x, y);
  for (let i = 1; i <= steps; i++) {
    // Velocity Verlet (symplectic -> conserves orbital energy, closed ellipses stay closed!)
    const nx = x + vx * dt + 0.5 * ax * dt * dt;
    const ny = y + vy * dt + 0.5 * ay * dt * dt;
    const [nax, nay, nr] = accel(nx, ny);
    vx += 0.5 * (ax + nax) * dt;
    vy += 0.5 * (ay + nay) * dt;
    x = nx; y = ny; ax = nax; ay = nay; r = nr;
    if (i % trailEvery === 0 || i === steps) trail.push({ x: cx + x, y: cy + y });
    if (r <= rBody) { crashed = true; break; }
  }

  return {
    x: cx + x, y: cy + y, vx, vy, r,
    speed: Math.hypot(vx, vy),
    escaped: speedRatio >= ESCAPE_RATIO - 1e-4,
    closed: speedRatio < ESCAPE_RATIO - 1e-4 && !crashed,
    crashed,
    trail,
  };
}

/**
 * tangentFlyOff(cx, cy, r, cutAngle, speedPx, dtAfterCut, ccw)
 * Exact straight-line tangential release when thread or gravity cuts (NEVER radially outward).
 */
export function tangentFlyOff(cx, cy, r, cutAngle, speedPx, dtAfterCut, ccw = false) {
  const sx = cx + Math.cos(cutAngle) * r;
  const sy = cy + Math.sin(cutAngle) * r;
  // Screen y down: +angle is CW, tangent is (-sin, cos); CCW tangent is (sin, -cos)
  const dir = ccw ? -1 : 1;
  const tx = -Math.sin(cutAngle) * dir;
  const ty = Math.cos(cutAngle) * dir;
  const dt = Math.max(0, dtAfterCut);
  return {
    start: { x: sx, y: sy },
    x: sx + tx * speedPx * dt,
    y: sy + ty * speedPx * dt,
    tx, ty,
    angle: Math.atan2(ty, tx),
  };
}

// ---- Deep Space Backdrop (Wins in Both Light & Dark Themes) ----------------------------

/**
 * drawSpaceBackdrop(ctx, c, o)
 * Context-true deep space backdrop that stays deep night indigo in BOTH light and dark themes
 * using strictly theme tokens (never outdoor sky+grass).
 */
export function drawSpaceBackdrop(ctx, c, o = {}) {
  const x = o.x ?? 0, y = o.y ?? 0, w = o.w ?? W, h = o.h ?? H;
  // In light theme, c.label is dark ink; in dark theme, c.bgDeep is dark indigo.
  const deepBase = isDay(c) ? darken(mix(c.label, c.s5, 0.2), 0.32) : darken(c.bgDeep, 0.14);
  const deepMid = isDay(c) ? darken(mix(c.label, c.s1, 0.25), 0.14) : mix(c.bgDeep, c.bgSurface, 0.45);
  const starCol = isDay(c) ? c.bgDeep : c.setStar;

  ctx.save();
  ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  const grad = ctx.createRadialGradient(x + w * 0.35, y + h * 0.28, 20, x + w * 0.5, y + h * 0.5, Math.max(w, h) * 0.78);
  grad.addColorStop(0, deepMid);
  grad.addColorStop(1, deepBase);
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, w, h);

  const rnd = mulberry32(o.seed ?? 42);
  const count = o.stars ?? 48;
  for (let i = 0; i < count; i++) {
    const sx = x + rnd() * w;
    const sy = y + rnd() * h;
    const sr = 0.8 + rnd() * 1.7;
    const a = 0.3 + rnd() * 0.65;
    ctx.beginPath(); ctx.arc(sx, sy, sr, 0, TAU);
    ctx.fillStyle = alpha(starCol, a);
    ctx.fill();
  }
  ctx.restore();
  return { deepBase, starCol };
}

// ---- Celestial Bodies & Apparatus ------------------------------------------------------

/**
 * drawSun(ctx, c, o)
 * Chunky Quill Sun with soft radial emitter glow (emitter glow is explicitly allowed).
 */
export function drawSun(ctx, c, o = {}) {
  const cx = o.cx ?? 340, cy = o.cy ?? 260, r = o.r ?? 36;
  const col = c.gold;
  ctx.save();
  // Soft radial emitter glow
  const glowR = r * 2.5;
  const g = ctx.createRadialGradient(cx, cy, r * 0.6, cx, cy, glowR);
  g.addColorStop(0, alpha(col, 0.48));
  g.addColorStop(0.5, alpha(c.s8, 0.18));
  g.addColorStop(1, alpha(col, 0));
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(cx, cy, glowR, 0, TAU); ctx.fill();

  // Short warm corona rays
  ctx.strokeStyle = alpha(col, 0.62); ctx.lineWidth = 3; ctx.lineCap = 'round';
  const nRays = o.rays ?? 10;
  for (let i = 0; i < nRays; i++) {
    const a = (i / nRays) * TAU + (o.rot ?? 0);
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * (r + 5), cy + Math.sin(a) * (r + 5));
    ctx.lineTo(cx + Math.cos(a) * (r + 12), cy + Math.sin(a) * (r + 12));
    ctx.stroke();
  }
  // Disc + cushion + highlight + rim
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.fillStyle = col; ctx.fill();
  ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.clip();
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.arc(cx - r * 0.22, cy - r * 0.22, r * 0.96, 0, TAU, true);
  ctx.fillStyle = mix(col, c.s8, 0.45); ctx.fill('evenodd');
  ctx.restore();
  ctx.beginPath(); ctx.arc(cx - r * 0.28, cy - r * 0.3, r * 0.24, 0, TAU);
  ctx.fillStyle = alpha(lighten(col, 0.65), 0.85); ctx.fill();
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU);
  ctx.strokeStyle = darken(c.s8, 0.35); ctx.lineWidth = 2.5; ctx.stroke();
  ctx.restore();
  return { cx, cy, r };
}

/**
 * drawEarthGlobe(ctx, c, o)
 * Chunky Quill Earth globe with ocean fill, stylized rounded continents, cushion shade,
 * top-left highlight, and optional 800 km altitude tower sticking out of the north pole.
 */
export function drawEarthGlobe(ctx, c, o = {}) {
  const cx = o.cx ?? 340, cy = o.cy ?? 260, r = o.r ?? 64;
  const ocean = c.s1, land = c.s3;
  ctx.save();
  // Thin atmospheric halo
  ctx.beginPath(); ctx.arc(cx, cy, r + 5, 0, TAU);
  ctx.fillStyle = alpha(c.glass, 0.2); ctx.fill();

  // Ocean disc + clipped continents + cushion shade
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.fillStyle = ocean; ctx.fill();
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.clip();
  ctx.fillStyle = land;
  ellipse(ctx, cx - r * 0.28, cy - r * 0.18, r * 0.34, r * 0.24, -0.3); ctx.fill();
  ellipse(ctx, cx + r * 0.24, cy + r * 0.14, r * 0.32, r * 0.28, 0.4); ctx.fill();
  ellipse(ctx, cx + r * 0.16, cy - r * 0.48, r * 0.26, r * 0.15, 0.15); ctx.fill();
  // Lower-right cushion crescent shade
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.arc(cx - r * 0.22, cy - r * 0.22, r * 0.98, 0, TAU, true);
  ctx.fillStyle = alpha(darken(ocean, 0.42), 0.55); ctx.fill('evenodd');
  // Top-left gloss arc
  ctx.beginPath(); ctx.arc(cx, cy, r * 0.78, Math.PI * 1.08, Math.PI * 1.44);
  ctx.strokeStyle = alpha(lighten(c.glass, 0.6), 0.78); ctx.lineWidth = Math.max(3, r * 0.08); ctx.lineCap = 'round'; ctx.stroke();
  ctx.restore();

  // Rim
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU);
  ctx.strokeStyle = darken(ocean, 0.45); ctx.lineWidth = 3; ctx.stroke();

  // Optional radial altitude tower (e.g. 800 km tower in L07)
  let towerTip = null;
  if (o.towerH > 0) {
    const th = o.towerH;
    const steel = steelOf(c);
    ctx.strokeStyle = darken(steel, 0.38); ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx, cy - r + 2); ctx.lineTo(cx, cy - r - th); ctx.stroke();
    ctx.strokeStyle = steel; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(cx, cy - r + 2); ctx.lineTo(cx, cy - r - th); ctx.stroke();
    // Tower platform cap
    rr(ctx, cx - 10, cy - r - th - 4, 20, 7, 3);
    ctx.fillStyle = c.gold; ctx.fill();
    ctx.strokeStyle = darken(c.gold, 0.45); ctx.lineWidth = 2; ctx.stroke();
    towerTip = { x: cx, y: cy - r - th - 4 };
  }
  ctx.restore();
  return { cx, cy, r, northPole: { x: cx, y: cy - r }, towerTip };
}

/**
 * drawEarthCutaway(ctx, c, o)
 * Layered Earth cross-section for L07 shell theorem & altitude/depth scenes:
 * - Outer shell (from R-d to R) dimmed with subtle hatch (cancelling shell)
 * - Inner sphere (radius R-d) bright warm glow/fill (active pulling mass)
 * - Vertical radial shaft down to depth `dFrac * R` + optional altitude tower above surface.
 * o: { cx = 310, cy = 270, r = 136, depthFrac = 0.45 (0..1), heightFrac = 0, showDimLabels = false }
 */
export function drawEarthCutaway(ctx, c, o = {}) {
  const cx = o.cx ?? 310, cy = o.cy ?? 270, R = o.r ?? 136;
  const dFrac = clamp01(o.depthFrac ?? 0.45);
  const hFrac = Math.max(0, o.heightFrac ?? 0);
  const innerR = Math.max(4, R * (1 - dFrac));
  const outerCol = mix(c.s1, c.waste, 0.45);
  const innerCol = c.s8;
  const coreCol = c.gold;

  ctx.save();
  // Dimmed outer shell (cancelling shell)
  ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU);
  ctx.fillStyle = alpha(darken(outerCol, 0.22), 0.72); ctx.fill();
  // Subtle concentric hatch in outer shell so it reads as dimmed/cancelled
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU);
  ctx.arc(cx, cy, innerR, 0, TAU, true);
  ctx.clip('evenodd');
  ctx.strokeStyle = alpha(c.labelMuted, 0.18); ctx.lineWidth = 2;
  for (let off = -R * 2; off <= R * 2; off += 14) {
    ctx.beginPath(); ctx.moveTo(cx + off, cy - R); ctx.lineTo(cx + off + R, cy + R); ctx.stroke();
  }
  ctx.restore();

  // Outer crust rim
  ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU);
  ctx.strokeStyle = c.s1; ctx.lineWidth = 6; ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, R + 2, 0, TAU);
  ctx.strokeStyle = darken(c.s1, 0.42); ctx.lineWidth = 2.5; ctx.stroke();

  // Bright inner sphere of radius (R - d)
  if (innerR > 4) {
    // Soft focus halo on active inner sphere
    ctx.beginPath(); ctx.arc(cx, cy, innerR + 6, 0, TAU);
    ctx.fillStyle = alpha(coreCol, 0.24); ctx.fill();

    ctx.beginPath(); ctx.arc(cx, cy, innerR, 0, TAU);
    ctx.fillStyle = innerCol; ctx.fill();
    ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, innerR, 0, TAU); ctx.clip();
    ctx.beginPath(); ctx.arc(cx, cy, innerR * 0.52, 0, TAU);
    ctx.fillStyle = coreCol; ctx.fill();
    ctx.beginPath(); ctx.arc(cx, cy, innerR, 0, TAU); ctx.arc(cx - innerR * 0.2, cy - innerR * 0.2, innerR * 0.96, 0, TAU, true);
    ctx.fillStyle = alpha(darken(innerCol, 0.32), 0.55); ctx.fill('evenodd');
    ctx.restore();
    ctx.beginPath(); ctx.arc(cx, cy, innerR, 0, TAU);
    ctx.strokeStyle = lighten(coreCol, 0.25); ctx.lineWidth = 3; ctx.stroke();
  }

  // Radial shaft from surface down to centre
  const shaftW = 12;
  rr(ctx, cx - shaftW / 2, cy - R - 2, shaftW, R + 2, 4);
  ctx.fillStyle = darken(c.bgDeep, 0.1); ctx.fill();
  ctx.strokeStyle = steelOf(c); ctx.lineWidth = 2; ctx.stroke();

  // Centre marker O
  ctx.beginPath(); ctx.arc(cx, cy, 5, 0, TAU);
  ctx.fillStyle = c.label; ctx.fill();

  // Optional altitude tower above north pole
  const towerPx = hFrac * R;
  let probePt = { x: cx, y: cy - R + dFrac * R };
  if (towerPx > 0) {
    const steel = steelOf(c);
    ctx.strokeStyle = steel; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(cx, cy - R); ctx.lineTo(cx, cy - R - towerPx); ctx.stroke();
    probePt = { x: cx, y: cy - R - towerPx };
  }
  ctx.restore();

  return {
    cx, cy, R, innerR,
    surface: { x: cx, y: cy - R },
    centre: { x: cx, y: cy },
    probeAt: probePt,
  };
}

/**
 * drawMoon(ctx, c, o)
 * Chunky rimmed Moon with craters and cushion shading.
 */
export function drawMoon(ctx, c, o = {}) {
  const cx = o.cx ?? 480, cy = o.cy ?? 180, r = o.r ?? 18;
  const col = mix(c.glass, c.waste, 0.42);
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.fillStyle = col; ctx.fill();
  ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.clip();
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.arc(cx - r * 0.22, cy - r * 0.22, r * 0.96, 0, TAU, true);
  ctx.fillStyle = darken(col, 0.25); ctx.fill('evenodd');
  // 3 small craters
  ctx.fillStyle = darken(col, 0.18);
  for (const [dx, dy, cr] of [[-0.28, -0.15, 0.2], [0.24, 0.22, 0.16], [0.18, -0.3, 0.12]]) {
    ctx.beginPath(); ctx.arc(cx + dx * r, cy + dy * r, cr * r, 0, TAU); ctx.fill();
  }
  ctx.restore();
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU);
  ctx.strokeStyle = darken(col, 0.45); ctx.lineWidth = 2.5; ctx.stroke();
  ctx.restore();
  return { cx, cy, r };
}

/**
 * drawSatellite(ctx, c, o)
 * Chunky orbital satellite / space station with twin solar wing arrays.
 */
export function drawSatellite(ctx, c, o = {}) {
  const cx = o.cx ?? 460, cy = o.cy ?? 170, s = o.scale ?? 1, angle = o.angle ?? -0.25;
  const steel = steelOf(c), panel = c.s1;
  ctx.save();
  ctx.translate(cx, cy); ctx.rotate(angle); ctx.scale(s, s);
  // Solar panels
  for (const sx of [-1, 1]) {
    rr(ctx, sx > 0 ? 11 : -35, -8, 24, 16, 3);
    ctx.fillStyle = panel; ctx.fill();
    ctx.strokeStyle = darken(panel, 0.45); ctx.lineWidth = 2; ctx.stroke();
    ctx.strokeStyle = alpha(lighten(panel, 0.5), 0.7); ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(sx > 0 ? 11 : -35, 0); ctx.lineTo(sx > 0 ? 35 : -11, 0); ctx.stroke();
  }
  // Central cylindrical module
  rr(ctx, -11, -10, 22, 20, 6);
  ctx.fillStyle = steel; ctx.fill();
  ctx.strokeStyle = darken(steel, 0.45); ctx.lineWidth = 2.5; ctx.stroke();
  // Dish / beacon dot
  ctx.beginPath(); ctx.arc(0, -14, 3.5, 0, TAU);
  ctx.fillStyle = c.gold; ctx.fill();
  ctx.restore();
  return { cx, cy };
}

/**
 * drawRingOnThread(ctx, c, o)
 * High-level wrapper extending RingThreadKit with chunky hand-pivot option, slack thread,
 * cut fray, and ride arrows.
 */
export function drawRingOnThread(ctx, c, o = {}) {
  const cx = o.cx ?? 340, cy = o.cy ?? 260, r = o.r ?? 110, ang = o.angle ?? -0.5;
  const ring = o.ringPos ?? orbitPoint(cx, cy, r, ang);
  if (o.keptPath !== false) drawKeptPath(ctx, c, cx, cy, r);
  const end = drawThread(ctx, c, cx, cy, ring.x, ring.y, {
    slack: o.slack ?? 0, cutAt: o.cutAt, t: o.t ?? 0, col: o.threadCol,
  });
  if (o.cutAt != null && o.cutAt < 0.99) drawFray(ctx, c, end.x, end.y, end.ang, 11, o.t ?? 0, o.threadCol);
  drawPivot(ctx, c, cx, cy, o.pivotKind ?? 'finger');
  drawRing(ctx, c, ring.x, ring.y, o.ringR ?? RING_R);
  if (o.showArrows) {
    const tu = threadUnit(ring, { x: cx, y: cy });
    if (o.legacyArrows) {
      drawRideArrows(ctx, c, ring.x, ring.y, tu.x, tu.y, {
        pullA: o.pullA ?? 1, velA: o.velA ?? 1, labels: o.labels,
      });
    } else {
      const vx = tu.y, vy = -tu.x;
      const pullA = o.pullA ?? 1, velA = o.velA ?? 1;
      const used = [];
      if (pullA > 0.02) {
        const pa = drawArrow(ctx, c, {
          x: ring.x + tu.x * (RING_R + 2), y: ring.y + tu.y * (RING_R + 2),
          angle: Math.atan2(tu.y, tu.x), length: o.pullLen ?? 56, kind: 'tension', width: 11,
          dot: false, alpha: pullA, label: o.labels !== false ? 'Pull' : null,
          labelSize: 22, labelSide: -1, avoid: used,
        });
        if (pa.labelBox) used.push(pa.labelBox);
      }
      if (velA > 0.02) {
        drawArrow(ctx, c, {
          x: ring.x + vx * (RING_R + 2), y: ring.y + vy * (RING_R + 2),
          angle: Math.atan2(vy, vx), length: o.velLen ?? 68, kind: 'velocity', width: 11,
          dot: false, alpha: velA, label: o.labels !== false ? 'Velocity' : null,
          labelSize: 22, labelAt: 'tip', avoid: used,
        });
      }
      if (pullA > 0.15 && velA > 0.15) {
        drawRightAngle(ctx, c, ring.x, ring.y, tu, { x: vx, y: vy }, mix(c.gold, c.s7, 0.5));
      }
    }
  }
  return { pivot: { x: cx, y: cy }, ring, threadEnd: end };
}

/**
 * drawGravityProbe(ctx, c, o)
 * Chunky scientific gravity-sensor capsule with beacon light and optional value tag.
 */
export function drawGravityProbe(ctx, c, o = {}) {
  const x = o.x ?? 310, y = o.y ?? 110, r = o.r ?? 13;
  const body = c.s7, rim = darken(body, 0.45);
  ctx.save();
  // Antenna + glowing beacon
  ctx.strokeStyle = steelOf(c); ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(x, y - r); ctx.lineTo(x, y - r - 10); ctx.stroke();
  ctx.beginPath(); ctx.arc(x, y - r - 11, 4, 0, TAU);
  ctx.fillStyle = c.gold; ctx.fill();
  // Probe pod
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = body; ctx.fill();
  ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.clip();
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.arc(x - r * 0.25, y - r * 0.25, r * 0.95, 0, TAU, true);
  ctx.fillStyle = darken(body, 0.24); ctx.fill('evenodd');
  ctx.restore();
  ctx.beginPath(); ctx.arc(x - r * 0.3, y - r * 0.3, r * 0.25, 0, TAU);
  ctx.fillStyle = alpha(lighten(body, 0.6), 0.85); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.strokeStyle = rim; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.restore();
  let labelBox = null;
  if (o.label) {
    labelBox = drawBadgePill(ctx, c, o.label, x + r + 52, y, { bg: body, size: o.labelSize ?? 26 });
  }
  return { x, y, r, labelBox };
}

/**
 * drawGDial(ctx, c, o)
 * Live `g` dial gauge in m/s^2 (wraps SimTrack.drawSpeedometer cleanly for L07).
 * o: { x = 550, y = 210, r = 82, gValue = 9.8, max = 12, label }
 */
export function drawGDial(ctx, c, o = {}) {
  const val = clamp(o.gValue ?? G_SURFACE, 0, o.max ?? 12);
  const x = o.x ?? 550, y = o.y ?? 210, r = o.r ?? 86;
  const digital = o.digital ?? `${val.toFixed(2)} m/s²`;
  const dialFont = Math.max(24, o.size ?? Math.round(r * 0.27));
  const unit = o.unit ?? 'm/s²';
  const res = drawSpeedometer(ctx, c, {
    x, y, r,
    max: o.max ?? 12, value: val, unit: '',
    major: 2, minor: 1, digital, tone: o.tone ?? 7, size: dialFont,
  });
  if (unit) {
    const face = darken(luma(c.label) > luma(c.bgSurface) ? c.label : c.bgSurface, 0.05);
    ctx.save();
    ctx.font = font(c, 700, dialFont, false);
    ctx.fillStyle = inkOn(c, face);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(unit, x, y + r * 0.64);
    ctx.restore();
  }
  return res;
}
