// FramesVehicles.js - Shared Quill vehicles and kinematics/frame steppers for
// sciadv-gravitation-frames: city bus (exterior + cutaway with roof pendulum),
// train carriage + station pillar, lab trolley with rolling ball, lift car with
// cable & floor scale, and toy ramp car on inclined track. Theme tokens ONLY.
import {
  mix, alpha, lighten, darken, luma, inkOn, font, rr, ellipse, drawShadow, clamp, clamp01, lerp,
} from 'simulations/base/kit/SimLook.js';
import { drawBus, drawCar } from 'simulations/base/kit/SimVehicles.js';
import { drawBall } from 'simulations/base/kit/SimApparatus.js';

const TAU = Math.PI * 2;
const D2R = Math.PI / 180;
const isDay = (c) => luma(c.bgDeep) > 0.5;
const steelOf = (c) => (isDay(c) ? lighten(mix(c.waste, c.glass, 0.3), 0.3) : lighten(mix(c.waste, c.glass, 0.3), 0.14));
const tyreOf = (c) => darken(mix(c.waste, c.stroke, 0.25), isDay(c) ? 0.38 : 0.28);
const woodOf = (c) => darken(mix(c.s8, c.s2, 0.45), isDay(c) ? 0.18 : 0.34);
const paleOf = (c) => darken(luma(c.label) > luma(c.bgSurface) ? c.label : c.bgSurface, 0.06);
const toneOf = (c, t) => (typeof t === 'number' ? c['s' + (((Math.max(1, t | 0) - 1) % 8) + 1)] : (c[t] ?? c.s1));

function cushionRect(ctx, x, y, w, h, r, col, o = {}) {
  if (o.lip) {
    ctx.save(); ctx.translate(0, o.lip);
    rr(ctx, x, y, w, h, r); ctx.fillStyle = darken(col, 0.44); ctx.fill();
    ctx.restore();
  }
  rr(ctx, x, y, w, h, r); ctx.fillStyle = col; ctx.fill();
  ctx.save(); rr(ctx, x, y, w, h, r); ctx.clip();
  ctx.fillStyle = darken(col, o.shade ?? 0.17);
  ctx.fillRect(x, y + h * (o.split ?? 0.64), w, h);
  ctx.fillStyle = alpha(lighten(col, 0.44), 0.72);
  rr(ctx, x + Math.min(8, w * 0.08), y + Math.max(2, h * 0.1), w - Math.min(16, w * 0.16), Math.max(3, h * 0.12), 2.5);
  ctx.fill();
  ctx.restore();
  rr(ctx, x, y, w, h, r);
  ctx.strokeStyle = o.rim ?? darken(col, 0.4);
  ctx.lineWidth = o.lw ?? 2.5;
  ctx.stroke();
}

function drawSpokedWheel(ctx, c, x, y, r, ang = 0) {
  const tyre = tyreOf(c), hub = steelOf(c);
  ctx.beginPath(); ctx.arc(x, y + 2, r, 0, TAU); ctx.fillStyle = darken(tyre, 0.42); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = tyre; ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, r * 0.56, 0, TAU); ctx.fillStyle = hub; ctx.fill();
  ctx.strokeStyle = darken(hub, 0.4); ctx.lineWidth = Math.max(2, r * 0.14); ctx.lineCap = 'round';
  ctx.beginPath();
  for (let i = 0; i < 5; i++) {
    const a = ang + (i * TAU) / 5;
    ctx.moveTo(x + Math.cos(a) * r * 0.16, y + Math.sin(a) * r * 0.16);
    ctx.lineTo(x + Math.cos(a) * r * 0.48, y + Math.sin(a) * r * 0.48);
  }
  ctx.stroke();
  ctx.beginPath(); ctx.arc(x, y, r * 0.16, 0, TAU); ctx.fillStyle = lighten(hub, 0.3); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, r - 1, 0, TAU); ctx.strokeStyle = darken(tyre, 0.4); ctx.lineWidth = 2.5; ctx.stroke();
}

// ---- Shared Pure Kinematics & Frame Steppers -------------------------------------------

/** Exact uniform-acceleration position x(u, a, t) = u*t + 0.5*a*t^2. */
export function kinematicX(u, a, t) {
  return u * t + 0.5 * a * t * t;
}

/** Exact uniform-acceleration velocity v(u, a, t) = u + a*t. */
export function kinematicV(u, a, t) {
  return u + a * t;
}

/** Equilibrium backward tilt angle (radians) of a roof pendulum under forward acceleration a. */
export function bobEquilibriumAngle(a, gInternal = 10) {
  return Math.atan(a / gInternal);
}

/**
 * bobAngle(a, t, o)
 * Pure stateless damped-pendulum tilt angle (radians; + = tilted toward rear when bus
 * accelerates forward, - = tilted toward front when braking). Settles cleanly at equilibrium.
 */
export function bobAngle(a, t, o = {}) {
  const gInternal = o.g ?? 10;
  const eq = Math.atan(a / gInternal);
  if (Math.abs(eq) < 1e-5) return 0;
  const zeta = o.zeta ?? 0.34;
  const wn = o.omega ?? 4.5;
  const tt = Math.max(0, t);
  if (tt >= (o.settleT ?? 3.6)) return eq;
  const wd = wn * Math.sqrt(Math.max(0.05, 1 - zeta * zeta));
  const decay = Math.exp(-zeta * wn * tt);
  const env = decay * (Math.cos(wd * tt) + (zeta / Math.sqrt(1 - zeta * zeta)) * Math.sin(wd * tt));
  return eq * (1 - env);
}

/**
 * frameTransform(worldX, frameX, viewOriginX, pxPerM)
 * Moves the camera (never the object) when switching reference frames.
 */
export function frameTransform(worldX, frameX, viewOriginX = 340, pxPerM = 40) {
  return viewOriginX + (worldX - frameX) * pxPerM;
}

/**
 * trolleyStep(state, t)
 * Pure stepper for lab trolley with resting ball.
 * state: { x0 = 0, u = 0, a = 0, halfDeckM = 0.6, ballR = 0.12 }
 * When a = 0 (constant glide), ball stays centered (ballRelX = 0).
 * When a != 0, ball rolls backward relative to the accelerating trolley deck, clamped to end-stops.
 */
export function trolleyStep(state, t) {
  const tt = Math.max(0, t);
  const x0 = state.x0 ?? 0, u = state.u ?? 0, a = state.a ?? 0;
  const maxRel = Math.max(0.1, (state.halfDeckM ?? 0.6) - (state.ballR ?? 0.12));
  const trolleyX = x0 + kinematicX(u, a, tt);
  const v = kinematicV(u, a, tt);
  // Rolling solid sphere on accelerating deck has relative acceleration -(5/7)*a
  const rawRel = -0.5 * (5 / 7) * a * tt * tt;
  const ballRelX = clamp(rawRel, -maxRel, maxRel);
  const ballWorldX = trolleyX + ballRelX;
  const ballRoll = ballRelX / Math.max(0.05, state.ballR ?? 0.12);
  return { trolleyX, v, ballRelX, ballWorldX, ballRoll, hitStop: Math.abs(rawRel) >= maxRel };
}

/**
 * liftStep(mode, t, o)
 * Pure stepper for lift car in shaft.
 * mode: 'steady' | 'rise' | 'brake' | 'cut'
 * o: { mass = 50, a = 2, y0 = 0, dur = 1.6, g = 10 }
 * Returns { y, v, a, scaleN, cableCut, cutGap } (y in metres upward from y0; scaleN in N).
 */
export function liftStep(mode, t, o = {}) {
  const tt = clamp(t, 0, o.dur ?? 1.8);
  const mass = o.mass ?? 50;
  const gInt = o.g ?? 10;
  const magA = Math.abs(o.a ?? 2);
  const y0 = o.y0 ?? 0;
  if (mode === 'cut') {
    const a = -gInt;
    const y = y0 + 0.5 * a * tt * tt;
    return { y, v: a * tt, a, scaleN: 0, cableCut: true, cutGap: Math.min(48, Math.abs(y) * 8 + 10) };
  }
  if (mode === 'rise') {
    const a = magA;
    return { y: y0 + 0.5 * a * tt * tt, v: a * tt, a, scaleN: Math.round(mass * (gInt + a)), cableCut: false, cutGap: 0 };
  }
  if (mode === 'brake') {
    const a = -magA;
    const u0 = o.u ?? magA * (o.dur ?? 1.8);
    return { y: y0 + u0 * tt + 0.5 * a * tt * tt, v: Math.max(0, u0 + a * tt), a, scaleN: Math.round(mass * (gInt + a)), cableCut: false, cutGap: 0 };
  }
  const u = o.u ?? 1.5;
  return { y: y0 + u * tt, v: u, a: 0, scaleN: Math.round(mass * gInt), cableCut: false, cutGap: 0 };
}

// ---- 1. City Bus (Exterior + Cutaway with Roof Pendulum Hook) --------------------------

/**
 * drawCityBus(ctx, c, o)
 * Wraps SimVehicles.drawBus and adds a roof pendulum hook + optional hanging bob inside cutaway.
 * o: { x, y, length = 340, tone = 6, inside = false, roll = 0, lean = 0, label, ground,
 *      pendulum: null | { angle (rad, + = rear), len, bobR, tone, hookFrac = 0.08, showVertical } }
 */
export function drawCityBus(ctx, c, o = {}) {
  const bus = drawBus(ctx, c, {
    x: o.x ?? 340,
    y: o.y ?? 410,
    length: o.length ?? 340,
    tone: o.tone ?? 6,
    seatTone: o.seatTone ?? 1,
    inside: o.inside ?? false,
    roll: o.roll ?? 0,
    lean: o.lean ?? 0,
    flip: o.flip ?? false,
    label: o.label,
    ground: o.ground ?? false,
  });

  if (o.inside) {
    const L = o.length ?? 340;
    const f = bus.f;
    const hookX = (o.x ?? 340) + f * (o.pendulum?.hookFrac ?? 0.24) * L;
    const hookY = bus.y0 + 0.075 * L;
    const steel = steelOf(c);
    // Roof ceiling hook bracket
    ctx.save();
    rr(ctx, hookX - 9, hookY - 4, 18, 8, 3);
    ctx.fillStyle = steel; ctx.fill();
    ctx.strokeStyle = darken(steel, 0.42); ctx.lineWidth = 2; ctx.stroke();
    ctx.beginPath(); ctx.arc(hookX, hookY + 5, 4.5, 0, TAU);
    ctx.fillStyle = darken(steel, 0.2); ctx.fill();
    ctx.strokeStyle = darken(steel, 0.45); ctx.lineWidth = 2; ctx.stroke();

    let bobPt = null;
    if (o.pendulum) {
      const pLen = o.pendulum.len ?? 0.21 * L;
      const bobR = o.pendulum.bobR ?? Math.max(9, 0.032 * L);
      // +angle tilts toward rear (-f direction)
      const ang = o.pendulum.angle ?? 0;
      const bx = hookX - f * Math.sin(ang) * pLen;
      const by = hookY + 5 + Math.cos(ang) * pLen;
      if (o.pendulum.showVertical) {
        ctx.setLineDash([5, 5]);
        ctx.strokeStyle = alpha(c.labelMuted, 0.65);
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(hookX, hookY + 5); ctx.lineTo(hookX, hookY + 5 + pLen + bobR); ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.strokeStyle = darken(c.label, 0.2);
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(hookX, hookY + 5); ctx.lineTo(bx, by); ctx.stroke();
      const bCol = toneOf(c, o.pendulum.tone ?? 'gold');
      ctx.beginPath(); ctx.arc(bx, by, bobR, 0, TAU); ctx.fillStyle = bCol; ctx.fill();
      ctx.save(); ctx.beginPath(); ctx.arc(bx, by, bobR, 0, TAU); ctx.clip();
      ctx.beginPath(); ctx.arc(bx, by, bobR, 0, TAU); ctx.arc(bx - bobR * 0.24, by - bobR * 0.24, bobR * 0.96, 0, TAU, true);
      ctx.fillStyle = darken(bCol, 0.22); ctx.fill('evenodd');
      ctx.restore();
      ctx.beginPath(); ctx.arc(bx - bobR * 0.28, by - bobR * 0.3, bobR * 0.22, 0, TAU);
      ctx.fillStyle = alpha(lighten(bCol, 0.55), 0.85); ctx.fill();
      ctx.beginPath(); ctx.arc(bx, by, bobR, 0, TAU);
      ctx.strokeStyle = darken(bCol, 0.45); ctx.lineWidth = 2.5; ctx.stroke();
      bobPt = { x: bx, y: by, r: bobR };
    }
    ctx.restore();
    bus.anchors.hook = { x: hookX, y: hookY + 5 };
    bus.anchors.bob = bobPt;
  }
  return bus;
}

// ---- 2. Train Carriage + Station Pillar ------------------------------------------------

/**
 * drawTrainCarriage(ctx, c, o)
 * Chunky Quill railway coach (blue/steel or any tone) with window frames, roof vents,
 * bogies and rolling wheels. o: { x, y, length = 340, height = 112, tone = 1, stripeTone = 2,
 * roll = 0, windows = 5, label, cutaway = false }
 */
export function drawTrainCarriage(ctx, c, o = {}) {
  const x = o.x ?? 340, y = o.y ?? 360, L = o.length ?? 340, H = o.height ?? 110;
  const col = toneOf(c, o.tone ?? 1), stripe = toneOf(c, o.stripeTone ?? 2);
  const steel = steelOf(c), rim = darken(col, 0.42);
  const wheelR = Math.max(11, H * 0.14);
  const bodyBot = y - wheelR * 1.45, bodyTop = bodyBot - H;
  const rollAng = ((o.roll ?? 0) * (L / 18)) / wheelR;

  ctx.save();
  drawShadow(ctx, c, x, y + 2, L * 0.52, 6, 0.85);
  // Steel rail under wheels
  if (o.rail !== false) {
    rr(ctx, x - L * 0.62, y - 3, L * 1.24, 7, 3);
    ctx.fillStyle = darken(steel, 0.22); ctx.fill();
    ctx.fillStyle = alpha(lighten(steel, 0.45), 0.8);
    ctx.fillRect(x - L * 0.6, y - 2, L * 1.2, 2);
  }
  // Undercarriage & couplers
  cushionRect(ctx, x - L * 0.47, bodyBot - 8, L * 0.94, 15, 4, darken(steel, 0.35), { shade: 0.25 });
  for (const sx of [-1, 1]) {
    rr(ctx, x + sx * L * 0.5 - (sx > 0 ? 2 : 12), bodyBot - 4, 14, 9, 3);
    ctx.fillStyle = darken(steel, 0.45); ctx.fill();
  }
  // Bogies + wheels
  for (const bx of [-0.34 * L, -0.22 * L, 0.22 * L, 0.34 * L]) {
    drawSpokedWheel(ctx, c, x + bx, y - wheelR, wheelR, rollAng);
  }
  // Roof dome + vents
  cushionRect(ctx, x - L * 0.48, bodyTop - 10, L * 0.96, 16, 8, paleOf(c), { shade: 0.16 });
  for (const vx of [-0.26 * L, 0, 0.26 * L]) {
    cushionRect(ctx, x + vx - 14, bodyTop - 16, 28, 8, 3, steel, { lw: 2 });
  }
  // Main carriage shell
  cushionRect(ctx, x - L / 2, bodyTop, L, H, 12, col, { lip: 4, split: 0.68 });
  // Waist accent stripe
  ctx.fillStyle = stripe;
  ctx.fillRect(x - L / 2 + 3, bodyTop + H * 0.58, L - 6, H * 0.13);
  ctx.strokeStyle = darken(stripe, 0.35); ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x - L / 2 + 3, bodyTop + H * 0.58); ctx.lineTo(x + L / 2 - 3, bodyTop + H * 0.58);
  ctx.moveTo(x - L / 2 + 3, bodyTop + H * 0.71); ctx.lineTo(x + L / 2 - 3, bodyTop + H * 0.71);
  ctx.stroke();

  // Windows
  const nWin = o.windows ?? 5;
  const winBandX = x - L * 0.43, winBandW = L * 0.86, gap = 10;
  const winW = (winBandW - gap * (nWin - 1)) / nWin;
  const winY = bodyTop + H * 0.14, winH = H * 0.38;
  const glass = o.cutaway ? mix(paleOf(c), col, 0.16) : mix(c.glass, c.bgDeep, 0.25);
  const windowRects = [];
  for (let i = 0; i < nWin; i++) {
    const wx = winBandX + i * (winW + gap);
    rr(ctx, wx, winY, winW, winH, 6);
    ctx.fillStyle = glass; ctx.fill();
    ctx.save(); rr(ctx, wx, winY, winW, winH, 6); ctx.clip();
    if (!o.cutaway) {
      ctx.fillStyle = alpha(lighten(glass, 0.6), 0.5);
      ctx.beginPath();
      ctx.moveTo(wx + winW * 0.16, winY); ctx.lineTo(wx + winW * 0.36, winY);
      ctx.lineTo(wx + winW * 0.12, winY + winH); ctx.lineTo(wx - winW * 0.08, winY + winH);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
    rr(ctx, wx, winY, winW, winH, 6);
    ctx.strokeStyle = rim; ctx.lineWidth = 2.5; ctx.stroke();
    windowRects.push({ x0: wx, y0: winY, w: winW, h: winH, cx: wx + winW / 2, cy: winY + winH / 2 });
  }

  if (o.label) {
    ctx.font = font(c, 800, Math.max(20, Math.min(26, H * 0.22)), true);
    ctx.fillStyle = inkOn(c, col);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(o.label), x, bodyTop + H * 0.85);
  }
  ctx.restore();
  return {
    box: { x0: x - L / 2, y0: bodyTop - 16, w: L, h: y - (bodyTop - 16) },
    windows: windowRects,
    roofY: bodyTop - 10,
    floorY: bodyBot,
  };
}

/**
 * drawStationPillar(ctx, c, o)
 * Railway station platform pillar + hanging signboard + yellow platform edge.
 * o: { x, y (platform top), h = 190, w = 26, sign = 'Platform 1' }
 */
export function drawStationPillar(ctx, c, o = {}) {
  const x = o.x ?? 520, y = o.y ?? 370, h = o.h ?? 185, w = o.w ?? 26;
  const col = mix(c.waste, c.bgSurface, isDay(c) ? 0.3 : 0.15);
  ctx.save();
  // Column body + plinth
  cushionRect(ctx, x - w / 2, y - h, w, h, 4, col, { shade: 0.22 });
  cushionRect(ctx, x - w * 0.82, y - 16, w * 1.64, 16, 4, darken(col, 0.12));
  // Canopy beam cap
  cushionRect(ctx, x - w * 1.4, y - h - 14, w * 2.8, 16, 5, darken(col, 0.18));
  if (o.sign) {
    const sw = Math.max(96, String(o.sign).length * 14 + 26), sh = 34;
    cushionRect(ctx, x - sw / 2, y - h + 16, sw, sh, 7, c.gold, { lip: 3, shade: 0.14 });
    ctx.font = font(c, 800, 22, true);
    ctx.fillStyle = inkOn(c, c.gold);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(o.sign), x, y - h + 16 + sh / 2 + 1);
  }
  ctx.restore();
  return { x, topY: y - h - 14, baseY: y, box: { x0: x - w, y0: y - h - 14, w: w * 2, h: h + 14 } };
}

// ---- 3. Lab Trolley with Resting Ball --------------------------------------------------

/**
 * drawLabTrolley(ctx, c, o)
 * Chunky lab trolley on 4 rimmed wheels carrying a resting ball that can roll on acceleration.
 * o: { x, y (track top), w = 170, h = 28, tone = 8, ballOffset = 0 (px from centre),
 *      ballR = 17, ballTone = 6, ballRoll = 0 (rad), roll = 0 (px), walls = true }
 */
export function drawLabTrolley(ctx, c, o = {}) {
  const x = o.x ?? 340, y = o.y ?? 390, w = o.w ?? 170, h = o.h ?? 26;
  const col = toneOf(c, o.tone ?? 8), steel = steelOf(c);
  const wheelR = Math.max(11, h * 0.52);
  const deckY = y - wheelR * 1.65 - h;
  const rollAng = (o.roll ?? 0) / wheelR;

  ctx.save();
  drawShadow(ctx, c, x, y + 2, w * 0.54, 5, 0.8);
  // Wheels
  for (const wx of [-w * 0.34, w * 0.34]) {
    drawSpokedWheel(ctx, c, x + wx, y - wheelR, wheelR, rollAng);
  }
  // Low end bumpers so ball stays on deck
  const wallH = o.walls !== false ? 18 : 0;
  if (wallH > 0) {
    cushionRect(ctx, x - w / 2, deckY - wallH + 4, 11, wallH, 4, darken(col, 0.14), { lw: 2 });
    cushionRect(ctx, x + w / 2 - 11, deckY - wallH + 4, 11, wallH, 4, darken(col, 0.14), { lw: 2 });
  }
  // Deck slab
  cushionRect(ctx, x - w / 2, deckY, w, h, 7, col, { lip: 3, split: 0.62 });
  // Pull eye ring on right edge
  ctx.beginPath(); ctx.arc(x + w / 2 + 7, deckY + h / 2, 6, 0, TAU);
  ctx.strokeStyle = darken(steel, 0.3); ctx.lineWidth = 3.5; ctx.stroke();

  // Resting/rolling ball on deck
  const ballR = o.ballR ?? 17;
  const maxOff = Math.max(4, w / 2 - 12 - ballR);
  const bx = x + clamp(o.ballOffset ?? 0, -maxOff, maxOff);
  const by = deckY - ballR;
  drawBall(ctx, c, { x: bx, y: by, r: ballR, tone: o.ballTone ?? 6, shadowY: deckY + 1 });
  // Subtle spin stripe so rolling motion reads cleanly
  if (o.ballRoll != null) {
    const ba = o.ballRoll;
    ctx.beginPath();
    ctx.arc(bx + Math.cos(ba) * ballR * 0.42, by + Math.sin(ba) * ballR * 0.42, ballR * 0.18, 0, TAU);
    ctx.fillStyle = alpha(paleOf(c), 0.72);
    ctx.fill();
  }
  ctx.restore();

  return {
    deck: { x, y: deckY, w },
    ball: { x: bx, y: by, r: ballR },
    front: { x: x + w / 2 + 13, y: deckY + h / 2 },
    rear: { x: x - w / 2, y: deckY + h / 2 },
    box: { x0: x - w / 2, y0: by - ballR, w: w + 14, h: y - (by - ballR) },
  };
}

// ---- 4. Lift Car with Hoist Cable, Shaft Rails & Floor Scale ---------------------------

/**
 * drawLiftCar(ctx, c, o)
 * Elevator cabin inside vertical shaft rails with overhead hoist cable (cuttable!) and
 * built-in floor weighing scale reading `scaleN` N.
 * o: { cx = 340, floorY = 390, w = 210, h = 230, shaftTop = 44, shaftBot = 468,
 *      tone = 1, cableCut = false, cutGap = 24, scaleN = 500, scaleMax = 800,
 *      showScale = true, showShaft = true }
 */
export function drawLiftCar(ctx, c, o = {}) {
  const cx = o.cx ?? 340, floorY = o.floorY ?? 390, w = o.w ?? 210, h = o.h ?? 230;
  const shaftTop = o.shaftTop ?? 44, shaftBot = o.shaftBot ?? 468;
  const roofY = floorY - h;
  const steel = steelOf(c), wallCol = mix(paleOf(c), toneOf(c, o.tone ?? 1), 0.14);
  const frameCol = toneOf(c, o.tone ?? 1);

  ctx.save();
  // Vertical shaft rails + subtle floor ticks
  if (o.showShaft !== false) {
    const railOff = w / 2 + 16;
    rr(ctx, cx - railOff - 10, shaftTop, (railOff + 10) * 2, shaftBot - shaftTop, 10);
    ctx.fillStyle = alpha(darken(c.bgSurface, isDay(c) ? 0.08 : 0.25), 0.72);
    ctx.fill();
    ctx.strokeStyle = darken(steel, 0.35); ctx.lineWidth = 2.5; ctx.stroke();
    for (const sx of [-1, 1]) {
      cushionRect(ctx, cx + sx * railOff - 5, shaftTop + 4, 10, shaftBot - shaftTop - 8, 3, steel, { lw: 2 });
    }
    // Overhead hoist pulley
    ctx.beginPath(); ctx.arc(cx, shaftTop + 14, 14, 0, TAU);
    ctx.fillStyle = steel; ctx.fill();
    ctx.strokeStyle = darken(steel, 0.45); ctx.lineWidth = 2.5; ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, shaftTop + 14, 5, 0, TAU);
    ctx.fillStyle = darken(steel, 0.45); ctx.fill();
  }

  // Hoist cable (intact vs snapped with frayed ends)
  const cableTop = shaftTop + 14, cableBot = roofY - 8;
  const cableCol = darken(steel, 0.35);
  if (o.cableCut) {
    const mid = (cableTop + cableBot) * 0.5;
    const gap = Math.min((cableBot - cableTop) * 0.42, (o.cutGap ?? 22) * 0.5);
    ctx.strokeStyle = cableCol; ctx.lineWidth = 4.5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx, cableTop); ctx.lineTo(cx, mid - gap); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx, mid + gap); ctx.lineTo(cx, cableBot); ctx.stroke();
    // Frayed strands in warn/bad tone
    ctx.strokeStyle = c.bad; ctx.lineWidth = 2.5;
    for (const dir of [-1, 0, 1]) {
      ctx.beginPath(); ctx.moveTo(cx, mid - gap); ctx.lineTo(cx + dir * 7, mid - gap + 9); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx, mid + gap); ctx.lineTo(cx + dir * 7, mid + gap - 9); ctx.stroke();
    }
  } else {
    ctx.strokeStyle = darken(cableCol, 0.2); ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(cx, cableTop); ctx.lineTo(cx, cableBot); ctx.stroke();
    ctx.strokeStyle = lighten(steel, 0.25); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(cx - 1, cableTop); ctx.lineTo(cx - 1, cableBot); ctx.stroke();
  }

  // Roof hitch + cabin frame
  cushionRect(ctx, cx - 18, roofY - 12, 36, 14, 5, steel, { lw: 2 });
  // Cabin interior back wall
  rr(ctx, cx - w / 2, roofY, w, h, 10);
  ctx.fillStyle = wallCol; ctx.fill();
  // Subtle interior handrail & wall seams
  ctx.strokeStyle = alpha(darken(wallCol, 0.25), 0.65); ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - w * 0.2, roofY + 14); ctx.lineTo(cx - w * 0.2, floorY - 12);
  ctx.moveTo(cx + w * 0.2, roofY + 14); ctx.lineTo(cx + w * 0.2, floorY - 12);
  ctx.stroke();
  cushionRect(ctx, cx - w * 0.44, floorY - h * 0.42, w * 0.88, 7, 3, steel, { lw: 2 });

  // Outer cabin rim + roof & floor slabs
  rr(ctx, cx - w / 2, roofY, w, h, 10);
  ctx.strokeStyle = darken(frameCol, 0.42); ctx.lineWidth = 4; ctx.stroke();
  cushionRect(ctx, cx - w / 2 - 4, roofY - 4, w + 8, 15, 6, frameCol, { lw: 2.5 });
  cushionRect(ctx, cx - w / 2 - 4, floorY - 10, w + 8, 18, 6, frameCol, { lip: 3, lw: 2.5 });

  // Built-in floor weighing scale
  let scaleTopY = floorY - 10;
  if (o.showScale !== false) {
    const sw = Math.min(114, w * 0.56), sh = o.showScaleText === false ? 18 : 24;
    const sx = cx - sw / 2, sy = floorY - 10 - sh;
    scaleTopY = sy;
    cushionRect(ctx, sx, sy, sw, sh, 6, steel, { lip: 2, lw: 2.5 });
    if (o.showScaleText !== false) {
      // Readout face
      const reading = `${Math.round(o.scaleN ?? 500)} N`;
      const dw = sw - 16, dh = sh - 6;
      rr(ctx, cx - dw / 2, sy + 3, dw, dh, 4);
      ctx.fillStyle = o.cableCut ? c.bad : mix(c.bgDeep, c.label, 0.12);
      ctx.fill();
      ctx.font = font(c, 800, 18, true);
      ctx.fillStyle = inkOn(c, o.cableCut ? c.bad : mix(c.bgDeep, c.label, 0.12));
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(reading, cx, sy + 3 + dh / 2 + 1);
    } else {
      // Clean high-contrast scale platform pad (readout displayed in large companion card)
      const dw = sw - 18, dh = 6;
      rr(ctx, cx - dw / 2, sy + 4, dw, dh, 3);
      ctx.fillStyle = o.cableCut ? c.bad : darken(steel, 0.28);
      ctx.fill();
    }
  }
  ctx.restore();

  return {
    floor: { x: cx, y: floorY - 10 },
    scaleTop: { x: cx, y: scaleTopY },
    standPoint: { x: cx, y: scaleTopY },
    cableAnchor: { x: cx, y: roofY - 12 },
    roofY,
    box: { x0: cx - w / 2 - 4, y0: roofY - 12, w: w + 8, h: h + 20 },
  };
}

// ---- 5. Toy Ramp Car on Gentle Inclined Track ------------------------------------------

/**
 * drawInclinedRamp(ctx, c, o)
 * Wooden/metal gentle inclined ramp track with support wedge and metre tick marks.
 * o: { x0 = 60, y0 = 260 (top-left), len = 540, slopeDeg = 12, thickness = 18 }
 * Returns { at(sPx), normal, tangent, slopeRad, end: {x, y}, box }.
 */
export function drawInclinedRamp(ctx, c, o = {}) {
  const x0 = o.x0 ?? 60, y0 = o.y0 ?? 260, len = o.len ?? 540;
  const slopeRad = (o.slopeDeg ?? 10) * D2R;
  const th = o.thickness ?? 18;
  const tx = Math.cos(slopeRad), ty = Math.sin(slopeRad);
  const nx = -ty, ny = tx;
  const x1 = x0 + tx * len, y1 = y0 + ty * len;
  const groundY = Math.max(y0, y1) + th + 14;
  const wood = woodOf(c), steel = steelOf(c);

  ctx.save();
  // Support block under elevated end
  if (Math.abs(slopeRad) > 0.01) {
    const highX = slopeRad > 0 ? x0 + 26 : x1 - 26;
    const highY = slopeRad > 0 ? y0 + th : y1 + th;
    cushionRect(ctx, highX - 22, highY - 2, 44, groundY - highY + 2, 5, darken(wood, 0.14));
  }
  // Baseline ground strip
  rr(ctx, Math.min(x0, x1) - 16, groundY - 4, Math.abs(x1 - x0) + 32, 12, 4);
  ctx.fillStyle = darken(steel, 0.22); ctx.fill();

  // Ramp plank rotated along slope
  ctx.translate(x0, y0);
  ctx.rotate(slopeRad);
  cushionRect(ctx, 0, 0, len, th, 5, wood, { lip: 3, shade: 0.18 });
  // Subtle ruler ticks along ramp edge
  if (o.ticks !== false) {
    const step = o.tickStepPx ?? 45;
    ctx.strokeStyle = alpha(inkOn(c, wood), 0.55);
    ctx.lineWidth = 2;
    for (let s = step; s < len - 10; s += step) {
      ctx.beginPath(); ctx.moveTo(s, 1); ctx.lineTo(s, 8); ctx.stroke();
    }
  }
  ctx.restore();

  return {
    at: (sPx) => ({ x: x0 + tx * sPx, y: y0 + ty * sPx }),
    tangent: { x: tx, y: ty },
    normal: { x: nx, y: ny },
    slopeRad,
    start: { x: x0, y: y0 },
    end: { x: x1, y: y1 },
    groundY,
  };
}

/**
 * drawToyRampCar(ctx, c, o)
 * Compact chunky toy car positioned along a flat or inclined track.
 * o: { x, y (wheel contact point), length = 104, slopeDeg = 0, tone = 6, roll = 0, flip = false, label }
 */
export function drawToyRampCar(ctx, c, o = {}) {
  const x = o.x ?? 200, y = o.y ?? 300, L = o.length ?? 104;
  const slopeRad = (o.slopeDeg ?? 0) * D2R;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(slopeRad);
  const car = drawCar(ctx, c, {
    x: 0, y: 0, length: L, tone: o.tone ?? 6, roll: o.roll ?? 0, flip: o.flip ?? false, label: o.label,
  });
  ctx.restore();
  const tx = Math.cos(slopeRad), ty = Math.sin(slopeRad);
  const nx = ty, ny = -tx; // upward normal from track
  return {
    centre: { x: x + nx * L * 0.26, y: y + ny * L * 0.26 },
    nose: { x: x + tx * L * 0.5 + nx * L * 0.16, y: y + ty * L * 0.5 + ny * L * 0.16 },
    tail: { x: x - tx * L * 0.5 + nx * L * 0.16, y: y - ty * L * 0.5 + ny * L * 0.16 },
    wheelContact: { x, y },
    slopeRad,
    raw: car,
  };
}
