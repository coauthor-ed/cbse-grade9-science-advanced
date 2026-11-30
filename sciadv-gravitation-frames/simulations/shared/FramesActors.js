// FramesActors.js - Shared named character cast for sciadv-gravitation-frames built strictly
// on SimFigure (zero stick figures, zero blobs, hands gripping props). Theme tokens ONLY.
import {
  mix, alpha, lighten, darken, luma, rr, ellipse, clamp, clamp01,
} from 'simulations/base/kit/SimLook.js';
import { drawFigure, figureLook, walkPhase } from 'simulations/base/kit/SimFigure.js';
import { drawBusStander } from 'simulations/base/kit/SimVehicles.js';

const TAU = Math.PI * 2;
const isDay = (c) => luma(c.bgDeep) > 0.5;
const paleOf = (c) => darken(luma(c.label) > luma(c.bgSurface) ? c.label : c.bgSurface, 0.05);
const steelOf = (c) => (isDay(c) ? lighten(mix(c.waste, c.glass, 0.3), 0.3) : lighten(mix(c.waste, c.glass, 0.3), 0.14));

/**
 * Consistent character look presets across all 8 lessons (plain everyday Indian school/casual wear).
 */
export const ACTOR_PRESETS = {
  anu:       { skin: 1, hair: 0, hairStyle: 'ponytail', outfit: 'kurti', top: 'teal', bottom: 'navy', shoe: 'charcoal', seed: 11 },
  ravi:      { skin: 2, hair: 0, hairStyle: 'short',    outfit: 'shirt', top: 'sky',  bottom: 'khaki', shoe: 'brown',    seed: 23 },
  sita:      { skin: 1, hair: 0, hairStyle: 'braid',    outfit: 'kurti', top: 'mustard', bottom: 'denim', shoe: 'brown', seed: 37 },
  passenger: { skin: 2, hair: 0, hairStyle: 'short',    outfit: 'tee',   top: 'coral', bottom: 'denim', shoe: 'charcoal', seed: 41 },
  astronaut: { skin: 1, hair: 0, hairStyle: 'short',    outfit: 'uniform', top: 'cream', bottom: 'cream', trim: 'sky', shoe: 'charcoal', seed: 53 },
  student:   { skin: 0, hair: 0, hairStyle: 'short',    outfit: 'shirt', top: 'sage', bottom: 'navy', shoe: 'charcoal', seed: 67 },
};

export function actorLook(c, name, overrides = {}) {
  const base = ACTOR_PRESETS[name] ?? ACTOR_PRESETS.ravi;
  return figureLook(c, { ...base, ...overrides });
}

// ---- Shared Pure Motion Helpers --------------------------------------------------------

/**
 * walkerStep(u, x0, t, height)
 * Pure stateless walk helper returning { x, phase, facing } using SimFigure.walkPhase (zero foot slip).
 */
export function walkerStep(u, x0, t, height = 110, pxPerM = 40) {
  const distM = u * Math.max(0, t);
  const distPx = distM * pxPerM;
  const facing = u < -1e-4 ? -1 : 1;
  const phase = Math.abs(u) < 1e-4 ? 0 : walkPhase(Math.abs(distPx), height, Math.abs(u) > 2.4 ? 'run' : 'walk');
  return { x: x0 + distPx, distM, phase, facing, moving: Math.abs(u) >= 1e-4 };
}

/**
 * lurchAngle(a, t, o)
 * Pure damped passenger lurch response (radians, matching SimVehicles.drawBusStander:
 * + = forward toward nose on braking a < 0, - = backward toward rear on forward start a > 0),
 * clamped to +-0.26 rad (~15 deg) for natural balance.
 */
export function lurchAngle(a, t, o = {}) {
  const maxTilt = o.maxTilt ?? 0.26;
  const eq = clamp(-Math.atan(a / (o.g ?? 10)), -maxTilt, maxTilt);
  if (Math.abs(eq) < 1e-4) return 0;
  const tt = Math.max(0, t);
  const zeta = o.zeta ?? 0.42, wn = o.omega ?? 5.0;
  if (tt >= (o.settleT ?? 3.0)) return eq;
  const wd = wn * Math.sqrt(Math.max(0.05, 1 - zeta * zeta));
  const env = Math.exp(-zeta * wn * tt) * (Math.cos(wd * tt) + (zeta / Math.sqrt(1 - zeta * zeta)) * Math.sin(wd * tt));
  return clamp(eq * (1 - env), -maxTilt, maxTilt);
}

/**
 * freeFallDrift(t, o)
 * Synchronized astronaut + tool orbital free-fall drift: both accelerate/drop identically,
 * so relative vertical separation is strictly zero (illustrating "falling together").
 */
export function freeFallDrift(t, o = {}) {
  const tt = Math.max(0, t);
  const dropPx = 0.5 * (o.dropAccel ?? 18) * tt * tt;
  const bob = Math.sin(tt * 1.4) * (o.bobPx ?? 4);
  return {
    dy: Math.min(o.maxDrop ?? 46, dropPx),
    floatBob: bob,
    toolAngle: (o.baseAngle ?? -0.25) + Math.sin(tt * 1.1) * 0.14,
  };
}

// ---- Named Cast Drawers ----------------------------------------------------------------

/**
 * drawAnu(ctx, c, o)
 * Anu (bus / schoolyard walker). o: { x, y, height = 116, facing = 1, walking = true,
 * phase = 0, mood = 'smile', hands, t = 0 }
 */
export function drawAnu(ctx, c, o = {}) {
  const height = o.height ?? 116;
  const pose = o.pose ?? (o.walking ? { name: 'walk', phase: o.phase ?? 0 } : 'stand');
  const look = actorLook(c, 'anu', { mood: o.mood ?? 'smile', t: o.t ?? 0, ...o.look });
  return drawFigure(ctx, c, {
    x: o.x ?? 260, y: o.y ?? 390, height, build: 'teen', facing: o.facing ?? 1, pose, hands: o.hands,
  }, look, { noShadow: o.noShadow });
}

/**
 * drawRavi(ctx, c, o)
 * Ravi (road / corridor observer). o: { x, y, height = 120, facing = 1, pose = 'stand',
 * mood = 'smile', clipboard = false, t = 0 }
 */
export function drawRavi(ctx, c, o = {}) {
  const height = o.height ?? 120;
  const x = o.x ?? 160, y = o.y ?? 390, f = o.facing ?? 1;
  const look = actorLook(c, 'ravi', { mood: o.mood ?? 'smile', t: o.t ?? 0, ...o.look });
  const clipPt = o.clipboard ? { x: x + f * height * 0.22, y: y - height * 0.52 } : null;
  const between = o.clipboard ? (g) => {
    const bx = clipPt.x - 10, by = clipPt.y - 16;
    rr(g, bx, by, 20, 26, 4); g.fillStyle = darken(mix(c.s8, c.s2, 0.45), 0.15); g.fill();
    g.strokeStyle = darken(c.waste, 0.45); g.lineWidth = 2; g.stroke();
    rr(g, bx + 3, by + 4, 14, 18, 2); g.fillStyle = paleOf(c); g.fill();
  } : undefined;
  return drawFigure(ctx, c, {
    x, y, height, build: 'teen', facing: f,
    pose: o.pose ?? 'stand',
    hands: o.hands ?? (clipPt ? [clipPt, null] : undefined),
  }, look, { between, noShadow: o.noShadow });
}

/**
 * drawSita(ctx, c, o)
 * Sita (coordinate grid / route walker). o: { x, y, height = 112, facing = 1, walking = false,
 * phase = 0, mood = 'smile', t = 0 }
 */
export function drawSita(ctx, c, o = {}) {
  const height = o.height ?? 112;
  const pose = o.pose ?? (o.walking ? { name: 'walk', phase: o.phase ?? 0 } : 'stand');
  const look = actorLook(c, 'sita', { mood: o.mood ?? 'smile', t: o.t ?? 0, ...o.look });
  return drawFigure(ctx, c, {
    x: o.x ?? 200, y: o.y ?? 360, height, build: 'teen', facing: o.facing ?? 1, pose, hands: o.hands,
  }, look, { noShadow: o.noShadow });
}

/**
 * drawStandingPassenger(ctx, c, o)
 * Standing bus or lift passenger who tilts cleanly about the feet by `lurchAngle` while
 * gripping a bus strap or vertical handrail with zero grip gap.
 * Pass `o.bus` (result of drawCityBus({ inside: true })) to auto-mount on bus floor & strap,
 * OR pass `{ x, y, height, facing, lurchAngle, grip: { x, y }, poleX }`.
 */
export function drawStandingPassenger(ctx, c, o = {}) {
  const tilt = clamp(o.lurchAngle ?? o.tilt ?? 0, -0.26, 0.26);
  const autoMood = Math.abs(tilt) > 0.14 ? 'oops' : Math.abs(tilt) > 0.06 ? 'effort' : 'smile';
  const look = actorLook(c, 'passenger', { mood: o.mood ?? autoMood, t: o.t ?? 0, ...o.look });

  if (o.bus) {
    return drawBusStander(ctx, c, o.bus, look, {
      height: o.height ?? o.bus.anchors.figureHeight,
      build: o.build ?? 'adult',
      tilt,
    });
  }

  const x = o.x ?? 340, y = o.y ?? 390, height = o.height ?? 128, f = o.facing ?? 1;
  // Optional vertical grab pole drawn behind near arm so hand wraps cleanly around it
  if (o.poleX != null) {
    const px = o.poleX, pTop = o.poleTop ?? (y - height * 1.18);
    ctx.save();
    rr(ctx, px - 4, pTop, 8, y - pTop, 3);
    ctx.fillStyle = c.gold; ctx.fill();
    ctx.strokeStyle = darken(c.gold, 0.42); ctx.lineWidth = 2; ctx.stroke();
    ctx.restore();
  }

  const grip = o.grip ?? (o.poleX != null ? { x: o.poleX, y: y - height * 0.64 } : null);
  let localHand = null;
  if (grip) {
    // Convert world grip point into tilted figure frame so hand lands EXACTLY on pole/strap
    const a = -f * tilt;
    const gx = grip.x - x, gy = grip.y - y;
    localHand = { x: x + gx * Math.cos(a) - gy * Math.sin(a), y: y + gx * Math.sin(a) + gy * Math.cos(a) };
  }
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(f * tilt);
  ctx.translate(-x, -y);
  const sk = drawFigure(ctx, c, {
    x, y, height, build: o.build ?? 'adult', facing: f,
    pose: o.pose ?? 'stand',
    hands: o.hands ?? (localHand ? [localHand, null] : undefined),
  }, look, { noShadow: o.noShadow });
  ctx.restore();
  return Object.assign(sk ?? {}, { tilt, grip });
}

/**
 * drawFloatingTool(ctx, c, o)
 * Chunky steel space wrench floating beside the astronaut in free fall.
 */
export function drawFloatingTool(ctx, c, o = {}) {
  const x = o.x ?? 420, y = o.y ?? 250, len = o.len ?? 46, angle = o.angle ?? -0.35;
  const steel = steelOf(c), rim = darken(steel, 0.45);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  // Handle bar
  rr(ctx, -len * 0.45, -5.5, len * 0.9, 11, 5);
  ctx.fillStyle = steel; ctx.fill();
  ctx.strokeStyle = rim; ctx.lineWidth = 2.5; ctx.stroke();
  // C-jaw ends
  for (const sx of [-1, 1]) {
    const jx = sx * len * 0.46;
    ctx.beginPath();
    ctx.arc(jx, 0, 10, sx > 0 ? 0.55 : Math.PI + 0.55, sx > 0 ? TAU - 0.55 : Math.PI - 0.55);
    ctx.lineTo(jx, 0);
    ctx.closePath();
    ctx.fillStyle = steel; ctx.fill();
    ctx.strokeStyle = rim; ctx.lineWidth = 2.5; ctx.stroke();
  }
  ctx.restore();
  return { x, y, len };
}

/**
 * drawAstronaut(ctx, c, o)
 * SimFigure astronaut in white/pale spacesuit with translucent glass visor helmet
 * (face remains clearly visible) + optional floating wrench/tool falling alongside.
 * o: { x, y, height = 118, facing = 1, tilt = -0.14, tool = true, toolOffset = { dx: 64, dy: -56 },
 *      toolAngle = -0.35, mood = 'happy', t = 0 }
 */
export function drawAstronaut(ctx, c, o = {}) {
  const x = o.x ?? 310, y = o.y ?? 320, height = o.height ?? 118, f = o.facing ?? 1;
  const tilt = o.tilt ?? -0.14;
  const suitCol = paleOf(c);
  const look = actorLook(c, 'astronaut', { mood: o.mood ?? 'happy', t: o.t ?? 0, ...o.look });

  ctx.save();
  ctx.translate(x, y - height * 0.5);
  ctx.rotate(tilt);
  ctx.translate(-x, -(y - height * 0.5));
  // Life-support backpack behind torso
  const packW = height * 0.16, packH = height * 0.28;
  rr(ctx, x - f * height * 0.15 - packW / 2, y - height * 0.72, packW, packH, 6);
  ctx.fillStyle = darken(suitCol, 0.12); ctx.fill();
  ctx.strokeStyle = darken(suitCol, 0.45); ctx.lineWidth = 2.5; ctx.stroke();

  const sk = drawFigure(ctx, c, {
    x, y, height, build: 'adult', facing: f,
    pose: o.pose ?? { name: 'relax', lean: -0.06, crouch: 0.18 },
    hands: o.hands,
  }, look, { noShadow: true });

  // Translucent helmet dome around head (face stays readable!)
  if (sk?.anchors?.head) {
    const hd = sk.anchors.head;
    const hr = hd.r * 1.38;
    // Neck collar ring
    rr(ctx, hd.x - hr * 0.72, hd.y + hr * 0.68, hr * 1.44, 7, 3.5);
    ctx.fillStyle = c.s1; ctx.fill();
    ctx.strokeStyle = darken(c.s1, 0.45); ctx.lineWidth = 2; ctx.stroke();
    // Glass bubble
    ctx.beginPath(); ctx.arc(hd.x, hd.y - 1, hr, 0, TAU);
    ctx.fillStyle = alpha(c.glass, 0.22); ctx.fill();
    ctx.strokeStyle = darken(c.glass, 0.32); ctx.lineWidth = 3; ctx.stroke();
    // Top-left curved specular highlight
    ctx.beginPath(); ctx.arc(hd.x, hd.y - 1, hr * 0.78, Math.PI * 1.12, Math.PI * 1.44);
    ctx.strokeStyle = alpha(lighten(c.glass, 0.65), 0.85); ctx.lineWidth = 3.5; ctx.lineCap = 'round'; ctx.stroke();
  }
  ctx.restore();

  let toolPos = null;
  if (o.tool !== false) {
    const dx = o.toolOffset?.dx ?? f * height * 0.56;
    const dy = o.toolOffset?.dy ?? -height * 0.52;
    toolPos = drawFloatingTool(ctx, c, { x: x + dx, y: y + dy, len: o.toolLen ?? 44, angle: o.toolAngle ?? -0.32 });
  }
  return { sk, tool: toolPos };
}

/**
 * drawDoorPusher(ctx, c, o)
 * Student pushing a classroom door (either side-view via SimFigure `pose: 'push'` gripping `pushPoint`,
 * or `topDown: true` top-down head+shoulders+reaching hands pressed squarely onto `pushPoint`).
 */
export function drawDoorPusher(ctx, c, o = {}) {
  const look = actorLook(c, 'student', { mood: o.mood ?? 'effort', t: o.t ?? 0, ...o.look });
  if (o.topDown) {
    // Top-down view for L08 top-down door diagrams: rounded shoulders, head, reaching hand gripping pushPoint
    const pt = o.pushPoint ?? { x: 420, y: 260 };
    const pushAngle = o.pushAngle ?? -Math.PI / 2; // direction of push (toward door)
    const bx = pt.x - Math.cos(pushAngle) * 34, by = pt.y - Math.sin(pushAngle) * 34;
    const shirtCol = c.s3, hairCol = darken(c.waste, 0.55), skinCol = look.skin;
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(pushAngle + Math.PI / 2); // local -y points toward pushPoint
    // Extended arm reaching directly to door contact (0, -34)
    rr(ctx, 7, -34, 12, 30, 6);
    ctx.fillStyle = shirtCol; ctx.fill();
    ctx.strokeStyle = darken(shirtCol, 0.42); ctx.lineWidth = 2.5; ctx.stroke();
    // Hand palm flat against door at (13, -34)
    ctx.beginPath(); ctx.arc(13, -34, 7.5, 0, TAU);
    ctx.fillStyle = skinCol; ctx.fill();
    ctx.strokeStyle = darken(skinCol, 0.4); ctx.lineWidth = 2.5; ctx.stroke();
    // Shoulders torso oval
    ellipse(ctx, 0, 0, 24, 14);
    ctx.fillStyle = shirtCol; ctx.fill();
    ctx.strokeStyle = darken(shirtCol, 0.42); ctx.lineWidth = 2.5; ctx.stroke();
    // Head from above (dark hair cap + highlight)
    ctx.beginPath(); ctx.arc(0, -1, 13.5, 0, TAU);
    ctx.fillStyle = hairCol; ctx.fill();
    ctx.strokeStyle = darken(hairCol, 0.45); ctx.lineWidth = 2.5; ctx.stroke();
    ctx.beginPath(); ctx.arc(-4, -5, 4, 0, TAU);
    ctx.fillStyle = alpha(lighten(hairCol, 0.4), 0.65); ctx.fill();
    ctx.restore();
    return { grip: pt, body: { x: bx, y: by } };
  }

  const x = o.x ?? 220, y = o.y ?? 390, height = o.height ?? 136, f = o.facing ?? 1;
  const pushPoint = o.pushPoint ?? { x: x + f * height * 0.34, y: y - height * 0.58 };
  return drawFigure(ctx, c, {
    x, y, height, build: 'teen', facing: f,
    pose: { name: 'push', lean: 0.14 },
    hands: [pushPoint, pushPoint],
  }, look, { noShadow: o.noShadow });
}
