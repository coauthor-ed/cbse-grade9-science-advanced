// FramesArrows.js - Shared chunky rimmed physics arrows, angle arcs, and zero-overlap pill
// badges for sciadv-gravitation-frames. Theme tokens ONLY (from SimLook loadColors).
// Pure stateless drawing + vector interpolation helpers. Angles in RADIANS (0 = right, +CW
// screen sense, y down) unless a helper explicitly names *Deg.
import {
  W, H, mix, alpha, lighten, darken, luma, inkOn, font, rr, stadium,
  clamp, clamp01, lerp, pill, chipSize, placeLabels,
} from 'simulations/base/kit/SimLook.js';

const TAU = Math.PI * 2;
const D2R = Math.PI / 180;
export const DEFAULT_LABEL_PX = 26;

/**
 * Canonical arrow colour grammar across L01-L08 (resolved from scene colours `c`).
 * - velocity: teal (s7)
 * - real force / gravity / tension: gold; normal / reaction: emerald (s3)
 * - pseudo force: distinct warm coral-warn (warning+bad), ALWAYS dashed + soft glow (accelerating frame ONLY)
 * - displacement: primary accent; resultant: amber (s2)
 * - acceleration: pink (s4); air resistance / drag: orange (s8)
 */
export const ARROW_STYLE = {
  velocity:     { token: 's7',      ink: 's7ink',  dashed: false, glow: false, width: 13 },
  force:        { token: 'gold',    ink: 's2ink',  dashed: false, glow: false, width: 14 },
  gravity:      { token: 'gold',    ink: 's2ink',  dashed: false, glow: false, width: 14 },
  tension:      { token: 'gold',    ink: 's2ink',  dashed: false, glow: false, width: 13 },
  normal:       { token: 's3',      ink: 's3ink',  dashed: false, glow: false, width: 13 },
  pseudo:       { token: 'pseudo',  ink: 'bad',    dashed: true,  glow: true,  width: 14 },
  displacement: { token: 'accent',  ink: 's1ink',  dashed: false, glow: false, width: 13 },
  resultant:    { token: 's2',      ink: 's2ink',  dashed: false, glow: false, width: 14 },
  acceleration: { token: 's4',      ink: 's4ink',  dashed: false, glow: false, width: 12 },
  drag:         { token: 's8',      ink: 's8ink',  dashed: false, glow: false, width: 12 },
};

export function arrowCol(c, kind = 'force') {
  if (kind === 'pseudo') return mix(c.warning, c.bad, 0.55);
  const st = ARROW_STYLE[kind];
  if (!st) return c[kind] ?? c.accent;
  return c[st.token] ?? c.accent;
}

export function arrowInk(c, kind = 'force') {
  if (kind === 'pseudo') return luma(c.bgSurface) > 0.5 ? darken(mix(c.warning, c.bad, 0.65), 0.12) : mix(c.warning, c.bad, 0.45);
  const st = ARROW_STYLE[kind];
  if (!st) return c.label;
  return c[st.ink] ?? c[st.token] ?? c.label;
}

function poly(ctx, pts) {
  ctx.beginPath();
  for (let i = 0; i < pts.length; i++) {
    if (i === 0) ctx.moveTo(pts[i][0], pts[i][1]);
    else ctx.lineTo(pts[i][0], pts[i][1]);
  }
  ctx.closePath();
}

function measurePill(ctx, c, text, size = DEFAULT_LABEL_PX, display = true) {
  const sz = Math.max(14, size);
  ctx.save();
  ctx.font = font(c, 800, sz, display);
  const tw = ctx.measureText(String(text)).width;
  ctx.restore();
  return { w: Math.ceil(tw + sz * 0.95), h: Math.ceil(sz * 1.48) };
}

/**
 * drawBadgePill(ctx, c, text, x, y, o)
 * Chunky Quill pill badge (>= 26 design px by default) with solid lip, rim, and contrast-safe ink.
 * Optionally clamps inside `o.frame` and nudges away from `o.avoid` rects [{ x0, y0, w, h }].
 * Returns { x0, y0, w, h, cx, cy }.
 */
export function drawBadgePill(ctx, c, text, x, y, o = {}) {
  const txt = String(text ?? '');
  if (!txt) return null;
  const size = Math.max(14, o.size ?? DEFAULT_LABEL_PX);
  const display = o.display !== false;
  const bg = o.bg ?? c.raised;
  const ink = o.ink ?? inkOn(c, bg);
  const rim = o.rim ?? darken(bg, 0.42);
  const a = clamp01(o.alpha ?? 1);
  if (a <= 0.01) return null;

  const { w, h } = measurePill(ctx, c, txt, size, display);
  const f = o.frame ?? { x: 6, y: 6, w: W - 12, h: H - 12 };
  const pad = o.pad ?? 4;
  let cx = clamp(x, f.x + w / 2 + pad, f.x + f.w - w / 2 - pad);
  let cy = clamp(y, f.y + h / 2 + pad, f.y + f.h - h / 2 - pad);

  const avoid = o.avoid ?? [];
  const overlaps = (bx, by) => avoid.some((r) => (
    r && (bx - w / 2) < r.x0 + r.w + pad && r.x0 < (bx + w / 2) + pad &&
    (by - h / 2) < r.y0 + r.h + pad && r.y0 < (by + h / 2) + pad
  ));
  if (avoid.length && overlaps(cx, cy)) {
    const stepY = h + 6, stepX = w * 0.55;
    const tries = [
      [0, -stepY], [0, stepY], [stepX, 0], [-stepX, 0],
      [stepX, -stepY], [-stepX, -stepY], [stepX, stepY], [-stepX, stepY],
      [0, -stepY * 2], [0, stepY * 2],
    ];
    for (const [ox, oy] of tries) {
      const tx = clamp(cx + ox, f.x + w / 2 + pad, f.x + f.w - w / 2 - pad);
      const ty = clamp(cy + oy, f.y + h / 2 + pad, f.y + f.h - h / 2 - pad);
      if (!overlaps(tx, ty)) { cx = tx; cy = ty; break; }
    }
  }

  const x0 = cx - w / 2, y0 = cy - h / 2, rad = Math.min(h / 2, 14);
  ctx.save();
  ctx.globalAlpha *= a;
  // Solid lip
  rr(ctx, x0, y0 + 3.5, w, h, rad);
  ctx.fillStyle = darken(bg, 0.44);
  ctx.fill();
  // Main pill body + subtle top highlight
  rr(ctx, x0, y0, w, h, rad);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.save();
  rr(ctx, x0, y0, w, h, rad);
  ctx.clip();
  ctx.fillStyle = alpha(lighten(bg, 0.45), 0.32);
  ctx.fillRect(x0 + 4, y0 + 2, w - 8, Math.max(3, h * 0.22));
  ctx.restore();
  rr(ctx, x0, y0, w, h, rad);
  ctx.strokeStyle = rim;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.font = font(c, 800, size, display);
  ctx.fillStyle = ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(txt, cx, cy + 1);
  ctx.restore();
  return { x0, y0, w, h, cx, cy };
}

/**
 * drawArrow(ctx, c, o)
 * Chunky rimmed Quill physics arrow guaranteed to point accurately for ANY angle/sign.
 * Origin: (x, y). Endpoint given by ANY of:
 *   - { x2, y2 }
 *   - { dx, dy }
 *   - { angle (rad), length }
 *   - { angle (rad), magnitude, scale = 10, minLen = 0, maxLen = 260 }
 * Options:
 *   kind: 'velocity'|'force'|'gravity'|'tension'|'normal'|'pseudo'|'displacement'|'resultant'|'acceleration'|'drag'
 *   col (override), grow (0..1, default 1), width, dashed, glow, dot (origin pin, default true),
 *   label, labelSize = 26, labelSide = 1 (-1 other side), labelAt = 'mid' | 'tip' | 0..1,
 *   avoid: [rect], frame, alpha = 1
 * Returns { tail: {x, y}, tip: {x, y}, len, angle, labelBox }.
 */
export function drawArrow(ctx, c, o = {}) {
  const x = o.x ?? 100, y = o.y ?? 100;
  const kind = o.kind ?? 'force';
  const st = ARROW_STYLE[kind] ?? ARROW_STYLE.force;
  const col = o.col ?? arrowCol(c, kind);
  const dashed = o.dashed ?? st.dashed;
  const hasGlow = o.glow ?? st.glow;
  const grow = clamp01(o.grow ?? 1);
  const a = clamp01(o.alpha ?? 1);

  let dx = 0, dy = 0;
  if (o.x2 != null && o.y2 != null) {
    dx = o.x2 - x; dy = o.y2 - y;
  } else if (o.dx != null || o.dy != null) {
    dx = o.dx ?? 0; dy = o.dy ?? 0;
  } else {
    const ang = o.angle ?? 0;
    let rawLen = o.length;
    if (rawLen == null) {
      const mag = o.magnitude ?? 0;
      rawLen = mag === 0 ? 0 : clamp(Math.abs(mag) * (o.scale ?? 10), o.minLen ?? 24, o.maxLen ?? 260);
      const sign = mag < 0 ? -1 : 1;
      dx = Math.cos(ang) * rawLen * sign;
      dy = Math.sin(ang) * rawLen * sign;
    } else {
      dx = Math.cos(ang) * rawLen;
      dy = Math.sin(ang) * rawLen;
    }
  }

  const fullLen = Math.hypot(dx, dy);
  const len = fullLen * grow;
  const ang = fullLen > 1e-6 ? Math.atan2(dy, dx) : (o.angle ?? 0);
  const ux = Math.cos(ang), uy = Math.sin(ang);
  const nx = -uy, ny = ux;
  const tipX = x + ux * len, tipY = y + uy * len;
  const w = o.width ?? st.width;

  if (a <= 0.01) return { tail: { x, y }, tip: { x: tipX, y: tipY }, len, angle: ang, labelBox: null };

  ctx.save();
  ctx.globalAlpha *= a;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  if (len < 6) {
    // Zero-length or stub dot at origin
    ctx.beginPath();
    ctx.arc(x, y, Math.max(5, w * 0.48), 0, TAU);
    ctx.fillStyle = col;
    ctx.fill();
    ctx.strokeStyle = darken(col, 0.45);
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.restore();
    let labelBox = null;
    if (o.label) {
      const side = o.labelSide ?? 1;
      labelBox = drawBadgePill(ctx, c, o.label, x + nx * 30 * side, y + ny * 30 * side, {
        bg: col, size: o.labelSize ?? DEFAULT_LABEL_PX, avoid: o.avoid, frame: o.frame, alpha: a,
      });
    }
    return { tail: { x, y }, tip: { x, y }, len: 0, angle: ang, labelBox };
  }

  const hl = clamp(w * 2.05, 14, Math.min(len * 0.52, 34));
  const hw = w * 1.18;
  const bx = x + ux * (len - hl), by = y + uy * (len - hl);
  const rim = darken(col, 0.46);
  const lit = (nx + ny) < 0 ? alpha(lighten(col, 0.38), 0.9) : alpha(darken(col, 0.16), 0.9);
  const shade = (nx + ny) < 0 ? alpha(darken(col, 0.16), 0.9) : alpha(lighten(col, 0.38), 0.9);

  if (dashed) {
    // Distinct dashed + glowing pseudo-force arrow: chunky rounded dash blocks + rimmed head
    const shaftLen = Math.max(0, len - hl);
    if (hasGlow) {
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(tipX, tipY);
      ctx.strokeStyle = alpha(col, 0.28); ctx.lineWidth = w + 14; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(tipX, tipY);
      ctx.strokeStyle = alpha(col, 0.44); ctx.lineWidth = w + 6; ctx.stroke();
    }
    const dashLen = 14, gapLen = 8, pitch = dashLen + gapLen;
    for (let s = 2; s < shaftLen - 2; s += pitch) {
      const s0 = s, s1 = Math.min(shaftLen - 1, s + dashLen);
      if (s1 - s0 < 4) continue;
      const p0x = x + ux * s0, p0y = y + uy * s0;
      const p1x = x + ux * s1, p1y = y + uy * s1;
      const segPts = [
        [p0x + nx * w / 2, p0y + ny * w / 2],
        [p1x + nx * w / 2, p1y + ny * w / 2],
        [p1x - nx * w / 2, p1y - ny * w / 2],
        [p0x - nx * w / 2, p0y - ny * w / 2],
      ];
      poly(ctx, segPts); ctx.fillStyle = col; ctx.fill();
      poly(ctx, [segPts[0], segPts[1], [p1x, p1y], [p0x, p0y]]); ctx.fillStyle = lit; ctx.fill();
      poly(ctx, segPts); ctx.strokeStyle = rim; ctx.lineWidth = 2.5; ctx.stroke();
    }
    // Chunky rimmed arrowhead with inner cut band (pseudo signature)
    const headPts = [
      [bx + nx * hw, by + ny * hw],
      [tipX, tipY],
      [bx - nx * hw, by - ny * hw],
      [bx + ux * hl * 0.22, by + uy * hl * 0.22],
    ];
    poly(ctx, headPts); ctx.fillStyle = col; ctx.fill();
    poly(ctx, [headPts[0], headPts[1], [bx + ux * hl * 0.22, by + uy * hl * 0.22]]);
    ctx.fillStyle = lit; ctx.fill();
    poly(ctx, headPts); ctx.strokeStyle = rim; ctx.lineWidth = 2.5; ctx.stroke();
  } else {
    // Solid chunky Quill filled arrow: flat fill + lit/cushion split + darker rim
    const shape = [
      [x + nx * w / 2, y + ny * w / 2],
      [bx + nx * w / 2, by + ny * w / 2],
      [bx + nx * hw, by + ny * hw],
      [tipX, tipY],
      [bx - nx * hw, by - ny * hw],
      [bx - nx * w / 2, by - ny * w / 2],
      [x - nx * w / 2, y - ny * w / 2],
    ];
    if (hasGlow) {
      poly(ctx, shape); ctx.strokeStyle = alpha(col, 0.34); ctx.lineWidth = 12; ctx.stroke();
    }
    // Subtle lip shadow under arrow
    ctx.save();
    ctx.translate(0, 3);
    poly(ctx, shape); ctx.fillStyle = alpha(darken(col, 0.55), 0.5); ctx.fill();
    ctx.restore();

    poly(ctx, shape); ctx.fillStyle = col; ctx.fill();
    poly(ctx, [shape[0], shape[1], shape[2], shape[3], [bx, by], [x, y]]);
    ctx.fillStyle = lit; ctx.fill();
    poly(ctx, [[x, y], [bx, by], shape[3], shape[4], shape[5], shape[6]]);
    ctx.fillStyle = shade; ctx.fill();
    poly(ctx, shape); ctx.strokeStyle = rim; ctx.lineWidth = 2.5; ctx.stroke();
  }

  // Point-of-action origin pin
  if (o.dot !== false) {
    ctx.beginPath();
    ctx.arc(x, y, Math.max(4.5, w * 0.42), 0, TAU);
    ctx.fillStyle = darken(col, 0.25);
    ctx.fill();
    ctx.strokeStyle = rim;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.restore();

  // Optional non-overlapping pill label
  let labelBox = null;
  if (o.label != null && o.label !== '') {
    const size = o.labelSize ?? DEFAULT_LABEL_PX;
    const side = o.labelSide === -1 ? -1 : 1;
    const m = measurePill(ctx, c, o.label, size, true);
    let lx, ly;
    if (o.labelAt === 'tip') {
      const gap = Math.max(m.w * 0.52, m.h * 0.55) + 12;
      lx = tipX + ux * gap;
      ly = tipY + uy * gap;
    } else {
      const frac = typeof o.labelAt === 'number' ? o.labelAt : 0.5;
      const offset = w * 0.5 + 12 + Math.abs(nx) * m.w * 0.5 + Math.abs(ny) * m.h * 0.5;
      lx = x + ux * len * frac + nx * side * offset;
      ly = y + uy * len * frac + ny * side * offset;
    }
    labelBox = drawBadgePill(ctx, c, o.label, lx, ly, {
      bg: col, size, avoid: o.avoid, frame: o.frame, alpha: a,
    });
  }

  return { tail: { x, y }, tip: { x: tipX, y: tipY }, len, angle: ang, labelBox };
}

/**
 * drawAngleArc(ctx, c, o)
 * Crisp angle arc between `startAngle` and `endAngle` (radians, screen sense) at (cx, cy).
 * Draws filled tint sector, chunky rimmed arc, optional right-angle square when ~90 deg,
 * and a >= 26px pill badge cleanly outside the arc.
 */
export function drawAngleArc(ctx, c, o = {}) {
  const cx = o.cx ?? 340, cy = o.cy ?? 260, r = o.r ?? 48;
  const a0 = o.startAngle ?? 0;
  let delta = (o.endAngle ?? Math.PI / 2) - a0;
  if (o.shortest !== false) {
    while (delta > Math.PI) delta -= TAU;
    while (delta < -Math.PI) delta += TAU;
  }
  const a1 = a0 + delta;
  const ccw = delta < 0;
  const col = o.col ?? c.annot;
  const a = clamp01(o.alpha ?? 1);
  if (a <= 0.01 || Math.abs(delta) < 0.01) return { midAngle: a0, labelBox: null };

  const isRight = o.rightAngle ?? (Math.abs(Math.abs(delta) - Math.PI / 2) < 0.04);

  ctx.save();
  ctx.globalAlpha *= a;
  if (isRight) {
    const s = Math.min(r * 0.55, 22);
    const u0x = Math.cos(a0) * s, u0y = Math.sin(a0) * s;
    const u1x = Math.cos(a1) * s, u1y = Math.sin(a1) * s;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + u0x, cy + u0y);
    ctx.lineTo(cx + u0x + u1x, cy + u0y + u1y);
    ctx.lineTo(cx + u1x, cy + u1y);
    ctx.closePath();
    ctx.fillStyle = alpha(col, 0.24);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx + u0x, cy + u0y);
    ctx.lineTo(cx + u0x + u1x, cy + u0y + u1y);
    ctx.lineTo(cx + u1x, cy + u1y);
    ctx.strokeStyle = col;
    ctx.lineWidth = 3;
    ctx.lineJoin = 'round';
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, r, a0, a1, ccw);
    ctx.closePath();
    ctx.fillStyle = alpha(col, 0.22);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(cx, cy, r, a0, a1, ccw);
    ctx.strokeStyle = darken(col, 0.35);
    ctx.lineWidth = 5.5;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, r, a0, a1, ccw);
    ctx.strokeStyle = col;
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  ctx.restore();

  const mid = a0 + delta * 0.5;
  let labelBox = null;
  if (o.label != null && o.label !== '') {
    const size = o.labelSize ?? DEFAULT_LABEL_PX;
    const dist = r + (o.labelGap ?? 26);
    const lx = cx + Math.cos(mid) * dist;
    const ly = cy + Math.sin(mid) * dist;
    labelBox = drawBadgePill(ctx, c, o.label, lx, ly, {
      bg: col, size, avoid: o.avoid, frame: o.frame, alpha: a,
    });
  }
  return { midAngle: mid, delta, deg: Math.abs(delta / D2R), labelBox };
}

/**
 * placeArrowLabels(ctx, c, items, o)
 * Zero-overlap placement wrapper over SimLook.placeLabels for multiple arrow/arc labels.
 * items: [{ text, anchors: [[x, y], ...], size?, bg? }]
 * Returns array of placed boxes { x0, y0, w, h, cx, cy, anchor, placed }.
 */
export function placeArrowLabels(ctx, c, items, o = {}) {
  const sized = items.map((it) => {
    const m = measurePill(ctx, c, it.text, it.size ?? DEFAULT_LABEL_PX, true);
    return { ...it, w: m.w, h: m.h };
  });
  const boxes = placeLabels(sized, { frame: o.frame ?? { x: 8, y: 8, w: W - 16, h: H - 16 }, gap: o.gap ?? 14, pad: o.pad ?? 6, avoid: o.avoid ?? [] });
  return boxes.map((b, i) => ({ ...b, cx: b.x0 + b.w / 2, cy: b.y0 + b.h / 2, text: items[i].text, bg: items[i].bg }));
}

/**
 * headToTailSlide(v1, v2, progress)
 * Pure stateless vector addition animation helper (`progress` in 0..1).
 * v1, v2: { x, y, dx, dy } (starting from a common origin (x, y)).
 * - 0..0.60: v2 slides smoothly from (v1.x, v1.y) to the tip of v1 (v1.x + v1.dx, v1.y + v1.dy).
 * - 0.60..1.0: resultant R = v1 + v2 grows from 0 to 1 from origin to tip of slid v2.
 */
export function headToTailSlide(v1, v2, progress) {
  const p = clamp01(progress);
  const slideU = clamp01(p / 0.6);
  // smoothstep easing
  const s = slideU * slideU * (3 - 2 * slideU);
  const rGrow = clamp01((p - 0.6) / 0.4);
  const rEase = rGrow * rGrow * (3 - 2 * rGrow);
  const v2x = lerp(v2.x ?? v1.x, v1.x + v1.dx, s);
  const v2y = lerp(v2.y ?? v1.y, v1.y + v1.dy, s);
  return {
    v1: { x: v1.x, y: v1.y, dx: v1.dx, dy: v1.dy },
    v2: { x: v2x, y: v2y, dx: v2.dx, dy: v2.dy },
    resultant: { x: v1.x, y: v1.y, dx: v1.dx + v2.dx, dy: v1.dy + v2.dy, grow: rEase },
    slid: slideU >= 1,
    done: p >= 1,
  };
}
