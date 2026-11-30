// biotechStyle.js - shared Quill drawing primitives, palette tokens, cues, and SimFigure wrapper
// for courses/sciadv-biotech. Tokens only (zero #hex/rgb/rgba literals).
import {
  mix, alpha, lighten, darken, luma, rr, font, inkOn, clamp01,
} from 'simulations/base/kit/SimLook.js';
import { figureFor, drawFigure } from 'simulations/base/kit/SimFigure.js';

export const TAU = Math.PI * 2;
export const isDay = (c) => luma(c.bgDeep) > 0.5;

/** Semantic biology colours derived strictly from theme tokens. */
export function bioPalette(c) {
  const day = isDay(c);
  const bacterium = mix(c.s3, c.s7, 0.32);
  const yeast = day ? mix(c.gold, c.s8, 0.22) : mix(c.gold, c.s8, 0.28);
  const leaf = day ? darken(mix(c.s3, c.good, 0.35), 0.14) : mix(c.s3, c.good, 0.3);
  const stem = darken(mix(c.s3, c.s8, 0.32), day ? 0.34 : 0.24);
  const cotton = day ? lighten(c.glass, 0.88) : lighten(c.label, 0.04);
  const cottonShade = day ? mix(c.glass, c.labelMuted, 0.38) : mix(c.glass, c.stroke, 0.45);
  const steel = day ? lighten(mix(c.waste, c.glass, 0.42), 0.36) : mix(c.labelMuted, c.glass, 0.35);
  const broth = mix(c.s3, c.s2, 0.44);
  const riceWhite = day ? lighten(mix(c.gold, c.glass, 0.65), 0.78) : lighten(mix(c.gold, c.label, 0.7), 0.12);
  const riceGold = mix(c.s2, c.s8, 0.44);
  const cloth = day ? mix(c.bgSurface, c.s2, 0.14) : mix(c.label, c.raised, 0.36);
  const oil = darken(mix(c.waste, c.bgDeep, 0.52), day ? 0.56 : 0.42);
  return {
    day,
    bacterium,
    bacteriumInner: lighten(bacterium, day ? 0.42 : 0.26),
    chromosome: mix(c.s5, c.s4, 0.36),
    plasmid: mix(c.s8, c.s2, 0.34),
    gene: c.s1,
    yeast,
    yeastInner: lighten(yeast, day ? 0.38 : 0.24),
    restriction: mix(c.s6, c.s4, 0.22),
    ligase: c.s3,
    protease: c.s6,
    amylase: c.s5,
    lipase: c.s7,
    leaf,
    stem,
    cotton,
    cottonShade,
    cottonRim: day ? mix(c.stroke, c.labelMuted, 0.55) : mix(c.stroke, c.glass, 0.35),
    riceWhite,
    riceGold,
    ceramic: mix(c.s1, c.stroke, day ? 0.28 : 0.22),
    caterpillar: mix(c.s3, c.s2, 0.46),
    caterpillarStripe: darken(mix(c.s8, c.s2, 0.42), 0.22),
    gutWall: mix(c.s4, c.s8, 0.42),
    alkaline: day ? mix(c.s7, c.bgSurface, 0.72) : mix(c.s7, c.bgSurface, 0.74),
    acidic: day ? mix(c.s2, c.bgSurface, 0.7) : mix(c.s8, c.bgSurface, 0.76),
    btCrystal: lighten(c.s7, day ? 0.14 : 0.24),
    cloth,
    stainProtein: mix(c.s2, c.s8, 0.4),
    stainStarch: mix(c.waste, c.s2, 0.34),
    stainFat: mix(c.s8, c.s6, 0.34),
    oil,
    oilSheen: mix(c.s5, c.s7, 0.45),
    steel,
    broth,
    water: c.water,
    waterDeep: day ? darken(c.water, 0.26) : darken(c.water, 0.46),
    coolant: mix(c.water, c.glass, 0.35),
    danger: c.bad,
    warm: c.flame,
  };
}

/** Cushion-shaded rounded rectangle: flat fill, lower/right shade, top-left highlight, bold rim. */
export function cushionBody(ctx, x, y, w, h, r, col, opts = {}) {
  const rad = Math.min(r, w / 2, h / 2);
  rr(ctx, x, y, w, h, rad);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.save();
  rr(ctx, x, y, w, h, rad);
  ctx.clip();
  ctx.fillStyle = darken(col, opts.shade ?? 0.17);
  if (opts.side) ctx.fillRect(x + w * (opts.split ?? 0.62), y, w, h);
  else ctx.fillRect(x, y + h * (opts.split ?? 0.62), w, h);
  if (opts.hi !== false) {
    ctx.fillStyle = alpha(lighten(col, 0.46), opts.hiAlpha ?? 0.72);
    if (opts.side) {
      rr(ctx, x + Math.max(2, w * 0.11), y + Math.min(6, h * 0.1), Math.max(2.5, w * 0.14), Math.max(4, h - Math.min(12, h * 0.2)), 3);
    } else {
      rr(ctx, x + Math.min(8, w * 0.1), y + Math.max(2, h * 0.11), Math.max(4, w - Math.min(16, w * 0.2)), Math.max(2.5, h * 0.16), 3);
    }
    ctx.fill();
  }
  ctx.restore();
  rr(ctx, x, y, w, h, rad);
  ctx.strokeStyle = opts.rimCol ?? darken(col, opts.rim ?? 0.4);
  ctx.lineWidth = opts.lw ?? 2.4;
  ctx.stroke();
}

/** Cushion-shaded disc lit from top-left: base fill, lower-right crescent shade, highlight arc, rim. */
export function cushionDisc(ctx, x, y, r, col, opts = {}) {
  if (r <= 0.5) return;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.clip();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.arc(x - r * 0.24, y - r * 0.24, r * 0.98, 0, TAU, true);
  ctx.fillStyle = darken(col, opts.shade ?? 0.2);
  ctx.fill('evenodd');
  ctx.restore();
  if (opts.hi !== false && r >= 4) {
    ctx.beginPath();
    ctx.arc(x, y, r * 0.64, Math.PI * 1.12, Math.PI * 1.44);
    ctx.strokeStyle = alpha(lighten(col, 0.52), opts.hiAlpha ?? 0.82);
    ctx.lineWidth = Math.max(2, r * 0.16);
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.strokeStyle = opts.rimCol ?? darken(col, opts.rim ?? 0.42);
  ctx.lineWidth = opts.lw ?? Math.max(1.8, Math.min(3, r * 0.1));
  ctx.stroke();
}

/** Cushion-shaded arbitrary closed path (supplied by pathFn) with clipped lower shade, highlight & rim. */
export function cushionPath(ctx, pathFn, bounds, col, opts = {}) {
  const { x, y, w, h } = bounds;
  pathFn();
  ctx.fillStyle = col;
  ctx.fill();
  ctx.save();
  pathFn();
  ctx.clip();
  ctx.fillStyle = darken(col, opts.shade ?? 0.18);
  ctx.fillRect(x - 4, y + h * (opts.split ?? 0.6), w + 8, h * 0.6 + 8);
  if (opts.hi !== false) {
    ctx.fillStyle = alpha(lighten(col, 0.48), opts.hiAlpha ?? 0.52);
    ctx.beginPath();
    ctx.ellipse(x + w * 0.34, y + h * 0.22, Math.max(2, w * 0.3), Math.max(1.8, h * 0.12), -0.18, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
  pathFn();
  ctx.strokeStyle = opts.rimCol ?? darken(col, opts.rim ?? 0.4);
  ctx.lineWidth = opts.lw ?? 2.4;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.stroke();
}

/** Soft beat-focus glow behind an active part (only used on emitters or current focus). */
export function focusGlow(ctx, pathFn, col, width = 10) {
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  pathFn();
  ctx.strokeStyle = alpha(col, 0.2);
  ctx.lineWidth = width + 14;
  ctx.stroke();
  pathFn();
  ctx.strokeStyle = alpha(col, 0.4);
  ctx.lineWidth = width + 6;
  ctx.stroke();
  ctx.restore();
}

/**
 * Crisp "zoomed in" pill badge with magnifying glass icon and solid bottom lip.
 * Signature: drawScaleBadge(ctx, x, y, size, opts, c)
 * size = text height in design px (default 22 so phone >= 12 px).
 * opts: { label = 'zoomed in', align = 'left'|'center'|'right', bg, ink }
 */
export function drawScaleBadge(ctx, x, y, size = 22, opts = {}, c) {
  const label = opts.label ?? 'zoomed in';
  const fSize = Math.max(16, size);
  const bg = opts.bg ?? (isDay(c) ? c.s1 : mix(c.s1, c.raised, 0.22));
  const ink = opts.ink ?? inkOn(c, bg);
  const rim = darken(bg, 0.42);
  ctx.save();
  ctx.font = font(c, 700, fSize, true);
  const tw = ctx.measureText(label).width;
  const iconW = fSize * 0.95;
  const padX = fSize * 0.55;
  const padY = fSize * 0.32;
  const w = padX * 2 + iconW + fSize * 0.3 + tw;
  const h = fSize + padY * 2;
  const bx = opts.align === 'center' ? x - w / 2 : opts.align === 'right' ? x - w : x;
  const by = y - h / 2;
  const rad = h / 2;
  // Solid bottom lip (Quill chip style)
  rr(ctx, bx, by + 3, w, h, rad);
  ctx.fillStyle = rim;
  ctx.fill();
  // Main pill body
  rr(ctx, bx, by, w, h, rad);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.strokeStyle = rim;
  ctx.lineWidth = 2;
  ctx.stroke();
  // Magnifying glass icon
  const gx = bx + padX + iconW * 0.36;
  const gy = by + h * 0.46;
  const gr = iconW * 0.32;
  ctx.beginPath();
  ctx.arc(gx, gy, gr, 0, TAU);
  ctx.fillStyle = alpha(ink, 0.16);
  ctx.fill();
  ctx.strokeStyle = ink;
  ctx.lineWidth = Math.max(2.2, fSize * 0.11);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(gx + gr * 0.72, gy + gr * 0.72);
  ctx.lineTo(gx + gr * 1.48, gy + gr * 1.48);
  ctx.lineCap = 'round';
  ctx.stroke();
  // Label
  ctx.fillStyle = ink;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, bx + padX + iconW + fSize * 0.25, by + h * 0.52);
  ctx.restore();
  return { x: bx, y: by, w, h };
}

/**
 * Chunky directional process arrow with cushion shade, darker rim, optional progress reveal & pill label.
 * Signature: drawProcessArrow(ctx, x, y, size, opts, c)
 * If opts.x2/y2 are omitted, extends `size` px along opts.angle (radians, default 0 = right).
 * opts: { x2, y2, angle = 0, progress = 1, curve = 0, color, width, label, labelSize = 20 }
 */
export function drawProcessArrow(ctx, x, y, size = 90, opts = {}, c) {
  const prog = clamp01(opts.progress ?? 1);
  if (prog <= 0.02) return { x1: x, y1: y, x2: x, y2: y };
  const ang = opts.angle ?? 0;
  const tx = opts.x2 ?? (x + Math.cos(ang) * size);
  const ty = opts.y2 ?? (y + Math.sin(ang) * size);
  const dx = tx - x;
  const dy = ty - y;
  const fullLen = Math.hypot(dx, dy);
  if (fullLen < 4) return { x1: x, y1: y, x2: tx, y2: ty };
  const dir = Math.atan2(dy, dx);
  const col = opts.color ?? c.accent;
  const rim = darken(col, 0.42);
  const sw = opts.width ?? Math.max(10, Math.min(18, fullLen * 0.14));
  const headL = Math.min(fullLen * 0.42, Math.max(16, sw * 1.6));
  const headW = sw * 1.25;
  const drawLen = fullLen * prog;
  const curve = opts.curve ?? 0;

  ctx.save();
  if (Math.abs(curve) > 1) {
    // Curved chunky ribbon arrow
    const mx = (x + tx) / 2 - Math.sin(dir) * curve;
    const my = (y + ty) / 2 + Math.cos(dir) * curve;
    const steps = 18;
    const pts = [];
    for (let i = 0; i <= steps; i++) {
      const u = (i / steps) * prog;
      const iu = 1 - u;
      pts.push([iu * iu * x + 2 * iu * u * mx + u * u * tx, iu * iu * y + 2 * iu * u * my + u * u * ty]);
    }
    const endPt = pts[pts.length - 1];
    const prevPt = pts[Math.max(0, pts.length - 2)];
    const tipAng = Math.atan2(endPt[1] - prevPt[1], endPt[0] - prevPt[0]);
    const shaftEnd = [endPt[0] - Math.cos(tipAng) * headL * 0.65, endPt[1] - Math.sin(tipAng) * headL * 0.65];
    // Rim pass
    ctx.beginPath();
    pts.forEach((p, idx) => (idx ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = rim;
    ctx.lineWidth = sw + 5;
    ctx.stroke();
    // Base fill pass
    ctx.strokeStyle = col;
    ctx.lineWidth = sw;
    ctx.stroke();
    // Highlight offset
    ctx.strokeStyle = alpha(lighten(col, 0.48), 0.72);
    ctx.lineWidth = Math.max(2, sw * 0.25);
    ctx.stroke();
    // Chunky arrowhead
    ctx.translate(endPt[0], endPt[1]);
    ctx.rotate(tipAng);
    const headPath = () => {
      ctx.beginPath();
      ctx.moveTo(2, 0);
      ctx.lineTo(-headL, -headW);
      ctx.quadraticCurveTo(-headL * 0.78, 0, -headL, headW);
      ctx.closePath();
    };
    headPath();
    ctx.fillStyle = col;
    ctx.fill();
    ctx.strokeStyle = rim;
    ctx.lineWidth = 2.4;
    ctx.lineJoin = 'round';
    ctx.stroke();
    void shaftEnd;
  } else {
    // Straight chunky cushioned arrow
    ctx.translate(x, y);
    ctx.rotate(dir);
    const shaftL = Math.max(2, drawLen - headL * 0.78);
    const hw = sw / 2;
    const arrowPath = () => {
      ctx.beginPath();
      ctx.moveTo(0, -hw);
      ctx.lineTo(shaftL, -hw);
      ctx.lineTo(shaftL - 2, -headW);
      ctx.lineTo(drawLen, 0);
      ctx.lineTo(shaftL - 2, headW);
      ctx.lineTo(shaftL, hw);
      ctx.lineTo(0, hw);
      ctx.quadraticCurveTo(-hw * 0.6, 0, 0, -hw);
      ctx.closePath();
    };
    cushionPath(ctx, arrowPath, { x: -hw, y: -headW, w: drawLen + hw, h: headW * 2 }, col, { lw: 2.4, split: 0.56 });
  }
  ctx.restore();

  if (opts.label && prog > 0.55) {
    const lx = (x + tx) / 2 - Math.sin(dir) * (curve * 0.55 + (opts.labelOffset ?? -22));
    const ly = (y + ty) / 2 + Math.cos(dir) * (curve * 0.55 + (opts.labelOffset ?? -22));
    const fSize = opts.labelSize ?? 20;
    ctx.save();
    ctx.font = font(c, 700, fSize, false);
    const tw = ctx.measureText(opts.label).width;
    const pw = tw + 18;
    const ph = fSize + 10;
    rr(ctx, lx - pw / 2, ly - ph / 2, pw, ph, ph / 2);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.strokeStyle = rim;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = c.label;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(opts.label, lx, ly + 1);
    ctx.restore();
  }
  return { x1: x, y1: y, x2: x + dx * prog, y2: y + dy * prog };
}

/**
 * Draw a biotech character (scientist, farmer, student, worker) strictly via kit SimFigure.
 * Signature: drawBiotechPerson(ctx, x, y, height, opts, c)
 * (x, y) = foot/ground anchor; height = figure height in design px.
 * opts: { role = 'scientist'|'farmer'|'student'|'worker'|'teacher', pose = 'stand', facing = 1, i = 0, mood, look, hands, noShadow }
 */
export function drawBiotechPerson(ctx, x, y, height = 160, opts = {}, c) {
  const roleMap = { scientist: 'doctor', researcher: 'doctor', technician: 'worker' };
  const kitRole = roleMap[opts.role] ?? opts.role ?? 'doctor';
  const spec = figureFor(c, {
    role: kitRole,
    pose: opts.pose ?? 'stand',
    x,
    y,
    height,
    facing: opts.facing ?? 1,
    i: opts.i ?? 0,
    mood: opts.mood,
    look: opts.look,
    hands: opts.hands,
  });
  return drawFigure(ctx, c, spec, spec.look, {
    noShadow: opts.noShadow,
    behind: opts.behind,
    between: opts.between,
  });
}
