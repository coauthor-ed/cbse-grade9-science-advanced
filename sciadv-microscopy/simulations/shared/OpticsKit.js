// OpticsKit.js - shared microscopy cast: palette, 4-layer Quill shading, lab backdrop,
// thin lens + exact ray tracer, eyepiece scale field, Quill lab host, compound light
// microscope (Canvas 2D + SVG), and electron microscope column (Canvas 2D + SVG).
// Tokens only: zero hardcoded colour literals. Manual: W/CAST.md.
import {
  mix, alpha, lighten, darken, luma, inkOn, rr, font, ellipse, drawShadow,
  clamp, clamp01, lerp, pill, drawBench, mulberry32,
} from 'simulations/base/kit/SimLook.js';
import { drawFigure, figureLook } from 'simulations/base/kit/SimFigure.js';

const TAU = Math.PI * 2;
const D = Math.PI / 180;

export const isDay = (c) => luma(c.bgDeep) > 0.5;

/** Series colour 1..8 from loaded theme tokens. */
export function toneCol(c, n = 1) {
  return c['s' + ((((n - 1) % 8) + 8) % 8 + 1)];
}

/** Exact textbook resolution ladder & metric unit conversion constants (p. 63). */
export const unitLadderData = Object.freeze({
  conversions: [
    { from: '1 cm', to: '10 mm', factor: 10 },
    { from: '1 mm', to: '1,000 µm', factor: 1000 },
    { from: '1 µm', to: '1,000 nm', factor: 1000 },
  ],
  rungs: [
    { id: 'eye', label: 'Human eye', limit: '0.1 mm', metres: '1 × 10⁻⁴ m', nm: 100000 },
    { id: 'light', label: 'Light microscope', limit: '0.2 µm', metres: '2 × 10⁻⁷ m', nm: 200 },
    { id: 'virus', label: 'Typical virus', limit: '100 nm', metres: '1 × 10⁻⁷ m', nm: 100 },
    { id: 'electron', label: 'Electron microscope', limit: '0.2 nm', metres: '2 × 10⁻¹⁰ m', nm: 0.2 },
  ],
});

/** Locked semantic palette for all 5 lessons of sciadv-microscopy (tokens only). */
export function TONES(c) {
  const day = isDay(c);
  return {
    day,
    glass: day ? lighten(mix(c.glass, c.s7, 0.35), 0.34) : mix(c.glass, c.s7, 0.35),
    glassRim: darken(mix(c.glass, c.s1, 0.45), day ? 0.14 : 0.22),
    realRay1: c.s1,
    realRay2: c.s2,
    virtualRay: c.s8,
    realImg: c.s3,
    virtualImg: c.s8,
    eBeam: mix(c.s5, c.electron, 0.35),
    semBounce: c.s2,
    bench: darken(mix(c.s8, c.s2, 0.48), day ? 0.24 : 0.42),
    brass: darken(mix(c.s2, c.gold, 0.5), day ? 0.04 : 0.12),
    bodyMetal: day ? lighten(mix(c.waste, c.bgSurface, 0.55), 0.32) : mix(c.bgSurface, c.labelMuted, 0.34),
    darkMetal: darken(mix(c.waste, c.stroke, 0.3), day ? 0.34 : 0.4),
    specimenWarm: mix(c.s2, c.s8, 0.42),
    stainBlue: mix(c.s1, c.s5, 0.22),
    fluorGlow: c.s3,
    fluorHi: c.s7,
    rbc: mix(c.s6, c.s8, 0.36),
    parasite: darken(c.s5, day ? 0.2 : 0.05),
    vacuum: darken(mix(c.bgDeep, c.stroke, 0.14), day ? 0.84 : 0.52),
    lampGlow: c.gold,
    warn: c.warning,
    ok: c.good,
    bad: c.bad,
  };
}

// ---------------------------------------------------------------- 4-layer Quill shading

/**
 * 4-layer Quill shading for any arbitrary closed path drawn by drawPath(ctx):
 * 1) flat base fill, 2) clipped cushion darken, 3) clipped top-left highlight, 4) darker rim.
 * opts: { bounds?: { x, y, w, h }, shade?: 0.16, hi?: 0.42, hiAlpha?: 0.72, rim?: 0.4,
 *         side?: boolean, split?: 0.62, fillAlpha?: 1, noRim?: boolean }
 */
export function quillFill(ctx, drawPath, tone, rimPx = 2.2, opts = {}) {
  const b = opts.bounds;
  const shade = opts.shade ?? 0.16;
  const hi = opts.hi ?? 0.42;
  const hiAlpha = opts.hiAlpha ?? 0.75;
  const rim = opts.rim ?? 0.4;
  const split = opts.split ?? 0.62;
  const side = !!opts.side;

  ctx.save();
  if (opts.fillAlpha != null) ctx.globalAlpha *= opts.fillAlpha;
  drawPath(ctx);
  ctx.fillStyle = tone;
  ctx.fill();

  ctx.save();
  drawPath(ctx);
  ctx.clip();
  if (b) {
    // Layer 2: cushion darken on lower / right band
    ctx.fillStyle = darken(tone, shade);
    if (side) ctx.fillRect(b.x + b.w * split, b.y, b.w * (1 - split) + 2, b.h + 2);
    else ctx.fillRect(b.x - 1, b.y + b.h * split, b.w + 2, b.h * (1 - split) + 2);

    // Layer 3: top-left specular highlight strip
    ctx.fillStyle = alpha(lighten(tone, hi), hiAlpha);
    if (side) {
      const hw = Math.max(2, b.w * 0.15);
      const padY = Math.min(6, b.h * 0.1);
      rr(ctx, b.x + Math.max(2, b.w * 0.12), b.y + padY, hw, Math.max(2, b.h - padY * 2), 2);
    } else {
      const hh = Math.max(2, b.h * 0.15);
      const padX = Math.min(7, b.w * 0.1);
      rr(ctx, b.x + padX, b.y + Math.max(2, b.h * 0.11), Math.max(2, b.w - padX * 2), hh, 2);
    }
    ctx.fill();
  } else {
    // Path-offset cushion & specular when bounds are not supplied
    ctx.save();
    ctx.translate(4, 5);
    drawPath(ctx);
    ctx.strokeStyle = darken(tone, shade);
    ctx.lineWidth = Math.max(8, rimPx * 4);
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.translate(-2.5, -2.5);
    drawPath(ctx);
    ctx.strokeStyle = alpha(lighten(tone, hi), hiAlpha * 0.85);
    ctx.lineWidth = Math.max(3, rimPx * 1.5);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();

  // Layer 4: darker rim
  if (!opts.noRim && rimPx > 0) {
    drawPath(ctx);
    ctx.strokeStyle = opts.rimCol ?? darken(tone, rim);
    ctx.lineWidth = rimPx;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  ctx.restore();
}

/** 4-layer Quill rounded rectangle convenience wrapper. */
export function quillBody(ctx, x, y, w, h, r, tone, opts = {}) {
  quillFill(ctx, (g) => rr(g, x, y, w, h, r), tone, opts.lw ?? 2.2, {
    ...opts,
    bounds: { x, y, w, h },
  });
}

/** 4-layer Quill circular disc lit from top-left. */
export function quillDisc(ctx, x, y, r, tone, opts = {}) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fillStyle = tone;
  ctx.fill();

  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.clip();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.arc(x - r * 0.22, y - r * 0.22, r * 0.98, 0, TAU, true);
  ctx.fillStyle = darken(tone, opts.shade ?? 0.18);
  ctx.fill('evenodd');
  ctx.restore();

  if (opts.hi !== false && r > 4) {
    ctx.beginPath();
    ctx.arc(x, y, r * 0.68, 200 * D, 250 * D);
    ctx.strokeStyle = alpha(lighten(tone, 0.48), 0.82);
    ctx.lineWidth = Math.max(1.8, r * 0.14);
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  if ((opts.lw ?? 2.2) > 0) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.strokeStyle = opts.rimCol ?? darken(tone, opts.rim ?? 0.42);
    ctx.lineWidth = opts.lw ?? 2.2;
    ctx.stroke();
  }
  ctx.restore();
}

/** Soft two-halo emitter/focus glow along any path(ctx). */
export function softGlow(ctx, drawPath, col, w = 4) {
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  drawPath(ctx);
  ctx.strokeStyle = alpha(col, 0.2);
  ctx.lineWidth = w + 16;
  ctx.stroke();
  drawPath(ctx);
  ctx.strokeStyle = alpha(col, 0.44);
  ctx.lineWidth = w + 7;
  ctx.stroke();
  ctx.restore();
}

// ---------------------------------------------------------------- Grounded Lab Backdrop

/**
 * drawLabBackdrop(ctx, c, w, h, opts)
 * variant: 'bench' (grounded science lab room + bench) | 'optics' (quiet depth field + optical bench strip)
 * opts: { variant = 'bench', benchY, window, shelf = false, tileWall = true }
 * -> { benchY, wallH, workArea }
 */
export function drawLabBackdrop(ctx, c, w = 680, h = 520, opts = {}) {
  const T = TONES(c);
  const day = T.day;
  const variant = opts.variant ?? 'bench';
  const benchY = opts.benchY ?? (variant === 'optics' ? h - 66 : Math.round(h * 0.74));

  ctx.save();
  if (variant === 'optics') {
    // Quiet depth field for ray/wave/cell optical diagrams
    const bg = ctx.createRadialGradient(w * 0.35, h * 0.25, 20, w * 0.5, h * 0.5, Math.max(w, h) * 0.82);
    bg.addColorStop(0, day ? lighten(c.bgSurface, 0.25) : mix(c.bgSurface, c.s1, 0.08));
    bg.addColorStop(1, c.bgDeep);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle optical grid dots
    ctx.fillStyle = alpha(c.stroke, day ? 0.16 : 0.2);
    const step = 32;
    for (let gx = step; gx < w; gx += step) {
      for (let gy = step; gy < benchY - 8; gy += step) {
        ctx.beginPath();
        ctx.arc(gx, gy, 1.3, 0, TAU);
        ctx.fill();
      }
    }

    // Quiet optical rail / bench strip along the bottom
    const railCol = day ? mix(c.waste, c.bgSurface, 0.48) : darken(mix(c.waste, c.bgSurface, 0.4), 0.25);
    ctx.fillStyle = darken(railCol, 0.18);
    ctx.fillRect(0, benchY, w, h - benchY);
    quillBody(ctx, -6, benchY, w + 12, 16, 4, railCol, { shade: 0.18, rim: 0.35, lw: 2 });
    // Subtle millimetre rail ticks
    ctx.strokeStyle = alpha(inkOn(c, railCol), 0.25);
    ctx.lineWidth = 1.5;
    for (let rx = 20; rx < w - 10; rx += 20) {
      const tall = rx % 100 === 0 ? 7 : 4;
      ctx.beginPath();
      ctx.moveTo(rx, benchY + 2);
      ctx.lineTo(rx, benchY + 2 + tall);
      ctx.stroke();
    }
    ctx.restore();
    return { benchY, wallH: benchY, workArea: { x: 18, y: 18, w: w - 36, h: benchY - 26 } };
  }

  // 'bench' variant: warm school science lab room (day) / evening lab bench (night)
  const wallCol = day ? mix(c.bgSurface, c.s2, 0.1) : mix(c.bgSurface, c.s1, 0.08);
  const dadoCol = darken(mix(wallCol, c.s3, 0.26), day ? 0.08 : 0.12);
  const floorCol = day ? mix(c.bgDeep, c.waste, 0.24) : darken(mix(c.bgDeep, c.waste, 0.2), 0.25);

  ctx.fillStyle = wallCol;
  ctx.fillRect(0, 0, w, benchY);

  // Key light wash: warm morning sun from top-left (day) or overhead lab pool (night)
  const lx = day ? w * 0.16 : w * 0.5;
  const ly = day ? 20 : 12;
  const wash = ctx.createRadialGradient(lx, ly, 16, lx, ly, w * 0.78);
  wash.addColorStop(0, alpha(day ? lighten(wallCol, 0.65) : c.gold, day ? 0.45 : 0.14));
  wash.addColorStop(1, alpha(wallCol, 0));
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, w, benchY);

  // Quiet lab wall tiles above dado
  const dadoTop = Math.round(benchY * 0.66);
  if (opts.tileWall !== false) {
    ctx.strokeStyle = alpha(c.stroke, day ? 0.12 : 0.1);
    ctx.lineWidth = 1;
    for (let tx = 44; tx < w; tx += 44) {
      ctx.beginPath(); ctx.moveTo(tx, 0); ctx.lineTo(tx, dadoTop); ctx.stroke();
    }
    for (let ty = 44; ty < dadoTop; ty += 44) {
      ctx.beginPath(); ctx.moveTo(0, ty); ctx.lineTo(w, ty); ctx.stroke();
    }
  }

  // Dado band + moulded rail
  ctx.fillStyle = dadoCol;
  ctx.fillRect(0, dadoTop, w, benchY - dadoTop);
  ctx.fillStyle = lighten(dadoCol, 0.25);
  ctx.fillRect(0, dadoTop - 5, w, 4);
  ctx.fillStyle = darken(dadoCol, 0.28);
  ctx.fillRect(0, dadoTop - 1, w, 2);

  // Optional lab window (day sky + soft cloud / night stars)
  if (opts.window) {
    const win = opts.window;
    quillBody(ctx, win.x - 7, win.y - 7, win.w + 14, win.h + 14, 6, T.bench, { split: 0.88, lw: 2 });
    const sky = ctx.createLinearGradient(0, win.y, 0, win.y + win.h);
    sky.addColorStop(0, c.setSkyTop);
    sky.addColorStop(1, c.setSkyLow);
    ctx.fillStyle = sky;
    ctx.fillRect(win.x, win.y, win.w, win.h);
    if (!day) {
      ctx.fillStyle = c.setStar;
      for (const [u, v] of [[0.22, 0.24], [0.72, 0.18], [0.46, 0.56], [0.84, 0.68], [0.28, 0.72]]) {
        ctx.beginPath();
        ctx.arc(win.x + win.w * u, win.y + win.h * v, 1.8, 0, TAU);
        ctx.fill();
      }
    } else {
      ctx.fillStyle = alpha(lighten(c.setSkyLow, 0.7), 0.7);
      ellipse(ctx, win.x + win.w * 0.34, win.y + win.h * 0.35, win.w * 0.18, win.h * 0.08);
      ctx.fill();
    }
    ctx.fillStyle = T.bench;
    ctx.fillRect(win.x + win.w / 2 - 2.5, win.y, 5, win.h);
    ctx.fillRect(win.x, win.y + win.h / 2 - 2.5, win.w, 5);
  }

  // Optional quiet background lab shelf with muted bottle silhouettes
  if (opts.shelf) {
    const sx = opts.shelf.x ?? 36, sy = opts.shelf.y ?? Math.round(dadoTop - 36), sw = opts.shelf.w ?? 160;
    quillBody(ctx, sx, sy, sw, 11, 4, T.bench, { lw: 1.8 });
    // Two muted reagent bottles
    const bCol = alpha(mix(c.glass, c.s3, 0.3), day ? 0.55 : 0.45);
    quillBody(ctx, sx + 18, sy - 34, 22, 34, 5, bCol, { lw: 1.6, rim: 0.3 });
    quillBody(ctx, sx + 23, sy - 42, 12, 9, 2, T.darkMetal, { lw: 1.4 });
    const bCol2 = alpha(mix(c.s2, c.s8, 0.35), day ? 0.52 : 0.42);
    quillBody(ctx, sx + 54, sy - 28, 20, 28, 5, bCol2, { lw: 1.6, rim: 0.3 });
    quillBody(ctx, sx + 59, sy - 35, 10, 8, 2, T.darkMetal, { lw: 1.4 });
  }

  // Lower wall / under-bench shadow floor
  ctx.fillStyle = floorCol;
  ctx.fillRect(0, benchY, w, h - benchY);

  // Grounded science lab bench using SimLook drawBench or full-width lab counter
  if (opts.table) {
    drawBench(ctx, c, opts.table.x0 ?? 24, opts.table.x1 ?? w - 24, benchY, { col: T.bench, h: h - benchY - 12 });
  } else {
    // Full-width lab counter with bevelled wood top + apron
    const slabH = Math.min(26, Math.max(18, (h - benchY) * 0.24));
    ctx.fillStyle = darken(T.bench, 0.42);
    ctx.fillRect(0, benchY + slabH, w, h - benchY - slabH);
    ctx.fillStyle = alpha(darken(T.bench, 0.65), 0.38);
    ctx.fillRect(0, benchY + slabH, w, 12);
    quillBody(ctx, -8, benchY, w + 16, slabH, 6, T.bench, { shade: 0.18, split: 0.68, rim: 0.42, lw: 2.2 });
  }

  ctx.restore();
  return { benchY, wallH: benchY, workArea: { x: 20, y: 18, w: w - 40, h: benchY - 24 } };
}

// ---------------------------------------------------------------- Thin Lens & Exact Ray Tracer

/**
 * Exact thin-lens equation: 1/v = 1/f - 1/u, m = -v/u.
 * u > 0: object distance in front of lens; f > 0: converging focal length.
 * Returns { u, f, v, m, isReal, isVirtual, atFocus, inverted }.
 */
export function traceThinLens(u, f) {
  if (!Number.isFinite(u) || !Number.isFinite(f) || f === 0) {
    return { u, f, v: NaN, m: NaN, isReal: false, isVirtual: false, atFocus: false, inverted: false };
  }
  if (Math.abs(u - f) < 1e-6) {
    return { u, f, v: Infinity, m: Infinity, isReal: false, isVirtual: false, atFocus: true, inverted: false };
  }
  const v = (u * f) / (u - f);
  const m = -v / u;
  return {
    u,
    f,
    v,
    m,
    isReal: v > 0,
    isVirtual: v < 0,
    atFocus: false,
    inverted: m < 0,
  };
}

/**
 * drawThinLens(ctx, c, x, y, h, opts)
 * Slim biconvex glass lens with vertical refraction centerline, specular crescent, and optional focal ticks.
 * opts: { f, fLabels, centerLabel, showAxis = false, axisLeft, axisRight, glow = false, alpha = 1, labelSize = 24 }
 * -> { x, y, h, top, bottom, fLeft, fRight, box }
 */
export function drawThinLens(ctx, c, x, y, h = 160, opts = {}) {
  const T = TONES(c);
  const halfH = h / 2;
  // Strictly slim biconvex profile (never a thick cartoon oval)
  const bulge = clamp(h * 0.095, 8, 15);
  const top = y - halfH;
  const bottom = y + halfH;
  const f = opts.f ?? null;

  const lensPath = (g) => {
    g.beginPath();
    g.moveTo(x, top);
    g.quadraticCurveTo(x + bulge * 1.65, y, x, bottom);
    g.quadraticCurveTo(x - bulge * 1.65, y, x, top);
    g.closePath();
  };

  ctx.save();
  ctx.globalAlpha *= opts.alpha ?? 1;

  // Optional principal axis line
  if (opts.showAxis) {
    const x0 = opts.axisLeft ?? x - (f ? f * 2.2 : 180);
    const x1 = opts.axisRight ?? x + (f ? f * 2.2 : 180);
    ctx.beginPath();
    ctx.moveTo(x0, y);
    ctx.lineTo(x1, y);
    ctx.strokeStyle = alpha(c.stroke, 0.72);
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  if (opts.glow) {
    softGlow(ctx, lensPath, T.realRay1, 3);
  }

  // Translucent 4-layer Quill optical glass fill
  ctx.save();
  lensPath(ctx);
  ctx.fillStyle = alpha(T.glass, T.day ? 0.56 : 0.42);
  ctx.fill();

  ctx.save();
  lensPath(ctx);
  ctx.clip();
  // Right-side cushion tint
  ctx.fillStyle = alpha(darken(T.glass, 0.25), 0.35);
  ctx.fillRect(x + bulge * 0.15, top, bulge * 2, h);
  // Crisp top-left glass specular crescent
  ctx.beginPath();
  ctx.moveTo(x - 1.5, top + 12);
  ctx.quadraticCurveTo(x - bulge * 1.05, y - h * 0.08, x - 2.5, y + h * 0.18);
  ctx.strokeStyle = alpha(lighten(T.glass, 0.85), 0.88);
  ctx.lineWidth = Math.max(2.5, bulge * 0.24);
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();

  // Outer optical rim
  lensPath(ctx);
  ctx.strokeStyle = T.glassRim;
  ctx.lineWidth = 2.4;
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.restore();

  // Thin-lens refraction centerline plane (dashed)
  if (opts.centerline !== false) {
    ctx.save();
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(x, top - 8);
    ctx.lineTo(x, bottom + 8);
    ctx.strokeStyle = alpha(T.glassRim, 0.7);
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.restore();
  }

  // Optical centre dot
  ctx.beginPath();
  ctx.arc(x, y, 3.6, 0, TAU);
  ctx.fillStyle = T.glassRim;
  ctx.fill();

  // Focal points & labels
  const lSize = opts.labelSize ?? 22;
  const drawTick = (tx, lbl, above = false) => {
    ctx.beginPath();
    ctx.moveTo(tx, y - 6);
    ctx.lineTo(tx, y + 6);
    ctx.strokeStyle = c.label;
    ctx.lineWidth = 2.2;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(tx, y, 3.6, 0, TAU);
    ctx.fillStyle = T.realRay1;
    ctx.fill();
    if (lbl) {
      ctx.font = font(c, 700, lSize, true);
      ctx.fillStyle = c.label;
      ctx.textAlign = 'center';
      ctx.textBaseline = above ? 'bottom' : 'top';
      ctx.fillText(lbl, tx, above ? y - 10 : y + 10);
    }
  };
  if (f && f > 0) {
    const fl = opts.fLabels ?? ['F′', 'F'];
    const pos = opts.fLabelPos ?? ['below', 'below'];
    const leftAbove = pos === 'above' || (Array.isArray(pos) && pos[0] === 'above');
    const rightAbove = pos === 'above' || (Array.isArray(pos) && pos[1] === 'above');
    drawTick(x - f, fl[0], leftAbove);
    drawTick(x + f, fl[1], rightAbove);
  }
  if (opts.centerLabel) {
    ctx.font = font(c, 700, lSize, true);
    ctx.fillStyle = c.labelMuted;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(opts.centerLabel, x, bottom + 10);
  }
  ctx.restore();

  return {
    x, y, h, top, bottom,
    fLeft: f ? x - f : null,
    fRight: f ? x + f : null,
    box: { x: x - bulge, y: top, w: bulge * 2, h },
  };
}

/**
 * drawRaySegment(ctx, c, pts, opts)
 * Animates a light ray along pts = [[x,y], ...] (or [{x,y}, ...]) using progress 0..1.
 * opts: { style = 'solid' | 'dashed', tone, width = 3, progress = 1, arrow = true,
 *         arrowAt = 0.52, glow = false, alpha = 1 }
 * -> { endPoint, totalLen }
 */
export function drawRaySegment(ctx, c, pts, opts = {}) {
  if (!pts || pts.length < 2) return { endPoint: null, totalLen: 0 };
  const norm = pts.map((p) => (Array.isArray(p) ? { x: p[0], y: p[1] } : p));
  const segs = [];
  let totalLen = 0;
  for (let i = 0; i < norm.length - 1; i++) {
    const dx = norm[i + 1].x - norm[i].x;
    const dy = norm[i + 1].y - norm[i].y;
    const len = Math.hypot(dx, dy);
    segs.push({ a: norm[i], b: norm[i + 1], dx, dy, len, start: totalLen });
    totalLen += len;
  }
  const prog = clamp01(opts.progress ?? 1);
  if (prog <= 0 || totalLen <= 0.001) return { endPoint: norm[0], totalLen };

  const target = totalLen * prog;
  const col = opts.tone ?? c.s1;
  const w = opts.width ?? 3;
  const dashed = opts.style === 'dashed';

  // Compute clipped active polyline up to target length
  const activePts = [norm[0]];
  const arrowSpecs = [];
  const arrowFrac = clamp(opts.arrowAt ?? 0.52, 0.2, 0.85);
  let endPoint = norm[0];

  for (const s of segs) {
    if (target <= s.start) break;
    const localLen = Math.min(s.len, target - s.start);
    const f = s.len > 0 ? localLen / s.len : 1;
    const ex = s.a.x + s.dx * f;
    const ey = s.a.y + s.dy * f;
    activePts.push({ x: ex, y: ey });
    endPoint = { x: ex, y: ey };
    if (opts.arrow !== false && s.len > 28 && f >= arrowFrac) {
      arrowSpecs.push({
        x: s.a.x + s.dx * arrowFrac,
        y: s.a.y + s.dy * arrowFrac,
        ang: Math.atan2(s.dy, s.dx),
      });
    }
  }

  const tracePath = (g) => {
    g.beginPath();
    activePts.forEach((p, i) => (i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)));
  };

  ctx.save();
  ctx.globalAlpha *= opts.alpha ?? 1;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  if (opts.glow) softGlow(ctx, tracePath, col, w);

  if (dashed) ctx.setLineDash(opts.dash ?? [9, 6]);
  tracePath(ctx);
  ctx.strokeStyle = col;
  ctx.lineWidth = w;
  ctx.stroke();
  ctx.setLineDash([]);

  // Crisp directional chevrons/arrowheads along active segments
  const headLen = Math.max(9, w * 3.1);
  const headSpread = 0.44;
  for (const ar of arrowSpecs) {
    ctx.beginPath();
    ctx.moveTo(ar.x, ar.y);
    ctx.lineTo(ar.x - Math.cos(ar.ang - headSpread) * headLen, ar.y - Math.sin(ar.ang - headSpread) * headLen);
    ctx.lineTo(ar.x - Math.cos(ar.ang + headSpread) * headLen, ar.y - Math.sin(ar.ang + headSpread) * headLen);
    ctx.closePath();
    ctx.fillStyle = col;
    ctx.fill();
  }
  ctx.restore();
  return { endPoint, totalLen };
}

/**
 * drawArrowObj(ctx, c, x, yBase, height, opts)
 * height > 0 points UP; height < 0 points DOWN (inverted image).
 * opts: { tone, dashed = false, glow = false, width = 4.5, label, baseLabel, labelSize = 24, labelSide = 0, alpha = 1 }
 * -> { x, yBase, yTip, height, tip, base }
 */
export function drawArrowObj(ctx, c, x, yBase, height, opts = {}) {
  const yTip = yBase - height;
  const dir = height >= 0 ? -1 : 1; // -1 up, +1 down
  const col = opts.tone ?? c.s3;
  const w = opts.width ?? 4.5;
  const headLen = clamp(Math.abs(height) * 0.28, 11, 20);
  const headHalfW = headLen * 0.56;
  const shaftEnd = yTip - dir * (headLen * 0.72);

  ctx.save();
  ctx.globalAlpha *= opts.alpha ?? 1;

  if (opts.glow) {
    softGlow(ctx, (g) => {
      g.beginPath(); g.moveTo(x, yBase); g.lineTo(x, yTip);
    }, col, w);
  }

  // Shaft
  ctx.beginPath();
  ctx.moveTo(x, yBase);
  ctx.lineTo(x, shaftEnd);
  if (opts.dashed) ctx.setLineDash([7, 5]);
  ctx.strokeStyle = col;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.setLineDash([]);

  // Chunky rimmed arrowhead
  const headPath = (g) => {
    g.beginPath();
    g.moveTo(x, yTip);
    g.lineTo(x - headHalfW, yTip - dir * headLen);
    g.lineTo(x + headHalfW, yTip - dir * headLen);
    g.closePath();
  };
  headPath(ctx);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.strokeStyle = darken(col, 0.35);
  ctx.lineWidth = 1.8;
  ctx.lineJoin = 'round';
  ctx.stroke();

  // Base anchor dot on principal axis
  ctx.beginPath();
  ctx.arc(x, yBase, 3.8, 0, TAU);
  ctx.fillStyle = col;
  ctx.fill();

  // Optional labels
  const lSize = opts.labelSize ?? 24;
  if (opts.label) {
    ctx.font = font(c, 700, lSize, true);
    ctx.fillStyle = col;
    if (opts.labelSide) {
      ctx.textAlign = opts.labelSide > 0 ? 'left' : 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(opts.label, x + opts.labelSide * 14, (yBase + yTip) / 2);
    } else {
      ctx.textAlign = 'center';
      ctx.textBaseline = dir < 0 ? 'bottom' : 'top';
      ctx.fillText(opts.label, x, yTip + dir * 8);
    }
  }
  if (opts.baseLabel) {
    ctx.font = font(c, 700, Math.max(20, lSize - 2), true);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'center';
    ctx.textBaseline = dir < 0 ? 'top' : 'bottom';
    ctx.fillText(opts.baseLabel, x, yBase - dir * 9);
  }
  ctx.restore();

  return { x, yBase, yTip, height, tip: { x, y: yTip }, base: { x, y: yBase } };
}

// ---------------------------------------------------------------- Eyepiece Scale Field

/**
 * drawScaleField(ctx, c, cx, cy, r, opts)
 * Circular microscope field-of-view ring + calibrated scale bar + optional cross-field ruler.
 * opts: { fieldMm = 0.45, unit = 'µm', showRuler = false, tone, fieldBg, magLabel,
 *         scaleBarLabel, scaleBarFrac = 0.28, drawInside }
 * If drawInside(ctx, { cx, cy, r }) is provided, renders inside clip and finishes bezel/scale on top.
 * -> { cx, cy, r, clip(fn), finishRim() }
 */
export function drawScaleField(ctx, c, cx, cy, r, opts = {}) {
  const T = TONES(c);
  const rimW = clamp(r * 0.085, 8, 15);
  const bezelCol = opts.tone ?? T.darkMetal;
  const fieldBg = opts.fieldBg ?? (T.day ? lighten(c.bgSurface, 0.55) : lighten(c.bgSurface, 0.82));
  const fieldInk = inkOn(c, fieldBg);

  // Drop shadow behind circular ocular barrel
  drawShadow(ctx, c, cx, cy + r + rimW * 0.45, r * 0.85, Math.max(7, r * 0.09), 0.7);

  // Outer brass/dark-metal bezel ring (4-layer Quill feel)
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r + rimW, 0, TAU);
  ctx.fillStyle = bezelCol;
  ctx.fill();
  // Specular top-left arc on outer bezel
  ctx.beginPath();
  ctx.arc(cx, cy, r + rimW * 0.55, 200 * D, 260 * D);
  ctx.strokeStyle = alpha(lighten(bezelCol, 0.55), 0.7);
  ctx.lineWidth = Math.max(2.5, rimW * 0.28);
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, r + rimW, 0, TAU);
  ctx.strokeStyle = darken(bezelCol, 0.45);
  ctx.lineWidth = 2.4;
  ctx.stroke();

  // Circular field interior
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, TAU);
  ctx.fillStyle = fieldBg;
  ctx.fill();
  ctx.restore();

  const clip = (fn) => {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r - 1, 0, TAU);
    ctx.clip();
    fn(ctx, { cx, cy, r });
    ctx.restore();
  };

  const finishRim = () => {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, TAU);
    ctx.clip();

    // Subtle optical vignette shadow inside eyepiece rim
    const vig = ctx.createRadialGradient(cx, cy, r * 0.76, cx, cy, r);
    vig.addColorStop(0, alpha(bezelCol, 0));
    vig.addColorStop(1, alpha(darken(bezelCol, 0.5), 0.28));
    ctx.fillStyle = vig;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);

    // Optional cross-field ruler
    if (opts.showRuler) {
      const yR = cy + r * 0.02;
      const x0 = cx - r * 0.82, x1 = cx + r * 0.82;
      ctx.strokeStyle = alpha(fieldInk, 0.48);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x0, yR);
      ctx.lineTo(x1, yR);
      ctx.stroke();
      const ticks = 10;
      for (let i = 0; i <= ticks; i++) {
        const tx = lerp(x0, x1, i / ticks);
        const th = i % 5 === 0 ? 11 : 6;
        ctx.beginPath();
        ctx.moveTo(tx, yR - th);
        ctx.lineTo(tx, yR + th);
        ctx.stroke();
      }
    }

    // Calibrated scale bar at bottom-inside of FOV
    if (opts.showScaleBar !== false) {
      const barFrac = opts.scaleBarFrac ?? 0.34;
      const barLen = r * 2 * barFrac;
      const bx0 = cx - barLen / 2;
      const by = cy + r * 0.66;
      let lbl = opts.scaleBarLabel;
      if (!lbl) {
        const fieldMm = opts.fieldMm ?? 0.45;
        const unit = opts.unit ?? (fieldMm < 1 ? 'µm' : 'mm');
        const val = unit === 'µm' ? Math.round(fieldMm * 1000 * barFrac) : Number((fieldMm * barFrac).toFixed(2));
        lbl = `${val} ${unit}`;
      }
      // Subtle translucent bar backdrop pill so scale bar reads over specimens
      const pillW = Math.max(barLen + 22, 92);
      rr(ctx, cx - pillW / 2, by - 26, pillW, 38, 10);
      ctx.fillStyle = alpha(fieldBg, 0.82);
      ctx.fill();

      ctx.strokeStyle = fieldInk;
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(bx0, by + 3); ctx.lineTo(bx0 + barLen, by + 3);
      ctx.moveTo(bx0, by - 2); ctx.lineTo(bx0, by + 8);
      ctx.moveTo(bx0 + barLen, by - 2); ctx.lineTo(bx0 + barLen, by + 8);
      ctx.stroke();

      ctx.font = font(c, 700, clamp(r * 0.19, 18, 24), true);
      ctx.fillStyle = fieldInk;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText(lbl, cx, by - 4);
    }
    ctx.restore();

    // Inner crisp optical bevel line
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, TAU);
    ctx.strokeStyle = darken(bezelCol, 0.5);
    ctx.lineWidth = 2.4;
    ctx.stroke();

    // Optional magnification badge top-right of bezel
    if (opts.magLabel) {
      pill(ctx, c, opts.magLabel, cx + r * 0.72, cy - r * 0.78, {
        size: 22,
        bg: T.brass,
        ink: inkOn(c, T.brass),
      });
    }
  };

  if (typeof opts.drawInside === 'function') {
    clip(opts.drawInside);
    finishRim();
  }
  return { cx, cy, r, clip, finishRim };
}

// ---------------------------------------------------------------- Quill Lab Host (SimFigure)

/**
 * drawLabHost(ctx, c, x, y, opts)
 * Quill SimFigure lab student / observer. Draw BEFORE hero apparatus so sleeves stay behind.
 * opts: { height = 210, facing = 'right' | 'left', pose = 'stand' | 'look' | 'point',
 *         skin = 1, cloth = 'lab', handTarget = null, look }
 * -> solved skeleton (sk)
 */
export function drawLabHost(ctx, c, x, y, opts = {}) {
  const height = opts.height ?? 210;
  const facing = opts.facing ?? 'right';
  const dir = facing === 'left' ? -1 : 1;
  const pose = opts.pose ?? 'stand';
  const spec = {
    x,
    y,
    groundY: opts.groundY ?? y,
    height,
    build: opts.build ?? 'teen',
    facing: dir,
    view: opts.view ?? 'side',
    pose: pose === 'look' ? 'lean' : 'stand',
    lean: pose === 'look' ? 0.16 : 0,
    headTilt: pose === 'look' ? 0.18 : 0,
    ...(opts.handTarget ? { handTarget: opts.handTarget } : {}),
  };
  const look = figureLook(c, {
    skin: opts.skin ?? 1,
    shirt: opts.shirt ?? (isDay(c) ? lighten(c.bgSurface, 0.5) : lighten(c.bgSurface, 0.7)),
    pants: opts.pants ?? darken(c.s1, 0.35),
    hair: opts.hair ?? darken(c.waste, 0.6),
    ...(opts.look || {}),
  });
  return drawFigure(ctx, c, spec, look, { noShadow: opts.noShadow });
}

// ---------------------------------------------------------------- Compound Light Microscope

/**
 * drawCompoundMicroscope(ctx, c, x, y, scale = 1, opts = {})
 * (x, y) = bottom-center of microscope base resting on the bench!
 * Base height ~290*scale, width ~210*scale.
 * opts: { activeObj = 1 (0=4x, 1=10x, 2=40x), beamProgress = 0..1, lampOn = true,
 *         focusId = null, dimOthers = false, mirrorMode = false, slideSpecimen = true }
 * -> { anchors, box }
 */
export function drawCompoundMicroscope(ctx, c, x, y, scale = 1, opts = {}) {
  const T = TONES(c);
  const s = scale;
  const focusId = opts.focusId ?? null;
  const dimOthers = !!opts.dimOthers && !!focusId;
  const beamProg = clamp01(opts.beamProgress ?? 0);
  const lampOn = opts.lampOn !== false;
  const activeObj = clamp(opts.activeObj ?? 1, 0, 2);

  // Local coordinate helper: optical axis at lx = -16, base bottom at ly = 0
  const ax = -18;
  const partAlpha = (id) => (!dimOthers || focusId === id ? 1 : 0.38);
  const isFoc = (id) => focusId === id;

  // Compute world anchors for scene callouts/leaders
  const toW = (lx, ly) => ({ x: x + lx * s, y: y + ly * s });
  const anchors = {
    base: toW(6, -16),
    lamp: toW(ax, -52),
    condenser: toW(ax, -96),
    diaphragm: toW(ax + 24, -104),
    stage: toW(ax, -118),
    slide: toW(ax, -124),
    objective: toW(ax, -155),
    nosepiece: toW(ax + 4, -182),
    tube: toW(ax - 8, -218),
    eyepiece: toW(ax - 30, -264),
    arm: toW(56, -152),
    coarse: toW(46, -68),
    fine: toW(46, -68),
  };

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);

  // Bench contact shadow
  drawShadow(ctx, c, 8, 2, 92, 11, 0.78);

  // 1. Curved Carrying Arm (drawn first so stage/knobs layer cleanly over it)
  ctx.save();
  ctx.globalAlpha *= partAlpha('arm');
  const armPath = (g) => {
    g.beginPath();
    g.moveTo(28, -28);
    g.quadraticCurveTo(78, -90, 68, -172);
    g.quadraticCurveTo(60, -216, 4, -220);
    g.lineTo(-4, -198);
    g.quadraticCurveTo(36, -194, 42, -162);
    g.quadraticCurveTo(48, -100, 12, -32);
    g.closePath();
  };
  if (isFoc('arm')) softGlow(ctx, armPath, c.annot, 4);
  quillFill(ctx, armPath, T.bodyMetal, 2.4, { bounds: { x: -4, y: -222, w: 80, h: 196 }, side: true, split: 0.58 });
  ctx.restore();

  // 2. Sculpted Heavy Base (drawn BEFORE lamp so lamp sits ON TOP of base!)
  ctx.save();
  ctx.globalAlpha *= partAlpha('base');
  const basePath = (g) => {
    g.beginPath();
    g.moveTo(-74, -4);
    g.quadraticCurveTo(-74, -28, -42, -32);
    g.lineTo(44, -36);
    g.quadraticCurveTo(78, -34, 84, -6);
    g.quadraticCurveTo(84, 0, 74, 0);
    g.lineTo(-66, 0);
    g.quadraticCurveTo(-74, 0, -74, -4);
    g.closePath();
  };
  if (isFoc('base')) softGlow(ctx, basePath, c.annot, 4);
  quillFill(ctx, basePath, T.bodyMetal, 2.4, { bounds: { x: -74, y: -36, w: 158, h: 36 }, split: 0.6 });
  // Light intensity thumbwheel on base flange
  quillBody(ctx, 18, -19, 30, 10, 4, T.darkMetal, { lw: 1.6 });
  ctx.restore();

  // 3. Lamp / Mirror Illuminator Housing (drawn ON TOP of base!)
  ctx.save();
  ctx.globalAlpha *= partAlpha('lamp');
  if (isFoc('lamp')) {
    softGlow(ctx, (g) => rr(g, ax - 18, -68, 36, 38, 6), c.annot, 4);
  }
  if (opts.mirrorMode) {
    // Classic angled concave mirror on cradle
    quillBody(ctx, ax - 5, -50, 10, 22, 3, T.darkMetal, { lw: 1.8 });
    ctx.save();
    ctx.translate(ax, -52);
    ctx.rotate(-0.32);
    quillFill(ctx, (g) => ellipse(g, 0, 0, 20, 6), T.glass, 2.2, { bounds: { x: -20, y: -6, w: 40, h: 12 } });
    ctx.restore();
  } else {
    // Modern illuminator lamp tower on top of base
    quillBody(ctx, ax - 16, -60, 32, 30, 5, T.darkMetal, { side: true, lw: 2 });
    quillBody(ctx, ax - 12, -68, 24, 10, 4, T.brass, { lw: 1.8 });
    // Glowing top lamp lens
    const lampLens = (g) => ellipse(g, ax, -68, 10, 4);
    if (lampOn) {
      softGlow(ctx, lampLens, T.lampGlow, 5);
    }
    lampLens(ctx);
    ctx.fillStyle = lampOn ? lighten(T.lampGlow, 0.35) : T.glass;
    ctx.fill();
    ctx.strokeStyle = darken(T.brass, 0.45);
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }
  ctx.restore();

  // 4. Condenser & Iris Diaphragm Lever (between lamp and stage)
  ctx.save();
  ctx.globalAlpha *= Math.max(partAlpha('condenser'), partAlpha('diaphragm'));
  if (isFoc('condenser')) softGlow(ctx, (g) => rr(g, ax - 18, -105, 36, 18, 4), c.annot, 4);
  quillBody(ctx, ax - 17, -104, 34, 15, 4, T.darkMetal, { lw: 2 });
  // Condenser glass element glint
  ctx.fillStyle = alpha(T.glass, 0.8);
  rr(ctx, ax - 11, -93, 22, 4, 2);
  ctx.fill();
  // Diaphragm aperture lever protruding right
  if (isFoc('diaphragm')) softGlow(ctx, (g) => { g.beginPath(); g.moveTo(ax + 15, -97); g.lineTo(ax + 34, -97); }, c.annot, 4);
  quillBody(ctx, ax + 14, -100, 18, 6, 3, T.brass, { lw: 1.5 });
  quillDisc(ctx, ax + 32, -97, 4.5, T.brass, { lw: 1.5 });
  ctx.restore();

  // 5. Mechanical Stage + Slide Clips + Glass Slide
  ctx.save();
  ctx.globalAlpha *= Math.max(partAlpha('stage'), partAlpha('slide'));
  if (isFoc('stage')) softGlow(ctx, (g) => rr(g, ax - 46, -122, 92, 15, 4), c.annot, 4);
  // Stage platform
  quillBody(ctx, ax - 46, -121, 92, 13, 4, T.darkMetal, { split: 0.62, lw: 2.2 });
  // Central stage aperture opening
  ctx.fillStyle = lampOn ? alpha(T.lampGlow, 0.55) : darken(T.darkMetal, 0.45);
  ellipse(ctx, ax, -120, 10, 2.8);
  ctx.fill();
  // Translucent glass slide resting on stage
  if (isFoc('slide')) softGlow(ctx, (g) => rr(g, ax - 28, -127, 56, 7, 2), c.annot, 4);
  ctx.save();
  rr(ctx, ax - 28, -126.5, 56, 6, 1.5);
  ctx.fillStyle = alpha(T.glass, 0.65);
  ctx.fill();
  ctx.strokeStyle = T.glassRim;
  ctx.lineWidth = 1.6;
  ctx.stroke();
  if (opts.slideSpecimen !== false) {
    ctx.beginPath();
    ellipse(ctx, ax, -123.5, 6, 2.2);
    ctx.fillStyle = T.specimenWarm;
    ctx.fill();
  }
  // Silver metallic slide clips holding edges
  ctx.strokeStyle = lighten(T.bodyMetal, 0.3);
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(ax - 34, -121); ctx.lineTo(ax - 30, -128); ctx.lineTo(ax - 17, -126);
  ctx.moveTo(ax + 34, -121); ctx.lineTo(ax + 30, -128); ctx.lineTo(ax + 17, -126);
  ctx.stroke();
  ctx.restore();
  ctx.restore();

  // 6. Revolving Nosepiece + 3 Objective Barrels (selectable active objective)
  ctx.save();
  ctx.globalAlpha *= Math.max(partAlpha('nosepiece'), partAlpha('objective'));
  const objLengths = [24, 32, 40];
  const objColors = [c.s6, c.s2, c.s1]; // Standard 4x red, 10x yellow, 40x blue collar rings!
  // Draw two side tilted inactive objectives behind the active vertical one
  const drawBarrel = (idx, angleDeg, len) => {
    ctx.save();
    ctx.translate(ax, -175);
    ctx.rotate(angleDeg * D);
    const active = idx === activeObj;
    if (active && isFoc('objective')) softGlow(ctx, (g) => rr(g, -8, 0, 16, len, 3), c.annot, 4);
    quillBody(ctx, -7, 0, 14, len - 5, 3, active ? T.bodyMetal : darken(T.bodyMetal, 0.14), { side: true, lw: 1.9 });
    // Colour-coded magnification ring
    ctx.fillStyle = objColors[idx];
    ctx.fillRect(-6, len - 14, 12, 4.5);
    // Tapered lens tip
    quillBody(ctx, -5, len - 6, 10, 6, 2, T.darkMetal, { lw: 1.5 });
    ctx.restore();
  };
  const sideAngles = [-34, 34];
  let si = 0;
  for (let i = 0; i < 3; i++) {
    if (i !== activeObj) {
      drawBarrel(i, sideAngles[si++], objLengths[i]);
    }
  }
  // Active objective straight down along optical axis
  drawBarrel(activeObj, 0, objLengths[activeObj]);

  // Revolving nosepiece turret disc
  if (isFoc('nosepiece')) softGlow(ctx, (g) => rr(g, ax - 22, -188, 44, 16, 7), c.annot, 4);
  quillBody(ctx, ax - 22, -188, 44, 16, 7, T.darkMetal, { split: 0.58, lw: 2.2 });
  ctx.restore();

  // 7. Optical Head / Body Tube + Angled Ocular Eyepiece
  ctx.save();
  ctx.globalAlpha *= Math.max(partAlpha('tube'), partAlpha('eyepiece'));
  const headPath = (g) => {
    g.beginPath();
    g.moveTo(ax - 17, -187);
    g.lineTo(ax - 22, -228);
    g.quadraticCurveTo(ax - 20, -244, ax + 14, -242);
    g.lineTo(ax + 26, -214);
    g.lineTo(ax + 18, -187);
    g.closePath();
  };
  if (isFoc('tube')) softGlow(ctx, headPath, c.annot, 4);
  quillFill(ctx, headPath, T.bodyMetal, 2.3, { bounds: { x: ax - 22, y: -244, w: 48, h: 58 }, side: true });

  // Angled ocular eyepiece tube
  ctx.save();
  ctx.translate(ax - 10, -236);
  ctx.rotate(-34 * D);
  if (isFoc('eyepiece')) softGlow(ctx, (g) => rr(g, -11, -44, 22, 46, 5), c.annot, 4);
  quillBody(ctx, -10, -40, 20, 42, 4, T.darkMetal, { side: true, lw: 2.2 });
  quillBody(ctx, -13, -46, 26, 9, 4, T.brass, { lw: 2 });
  // Eyepiece top glass lens glint
  ctx.fillStyle = alpha(T.glass, 0.85);
  ellipse(ctx, 0, -46, 9, 2.6);
  ctx.fill();
  ctx.restore();
  ctx.restore();

  // 8. Concentric Coarse & Fine Focus Adjustment Knobs on Arm
  ctx.save();
  ctx.globalAlpha *= Math.max(partAlpha('coarse'), partAlpha('fine'));
  if (isFoc('coarse')) softGlow(ctx, (g) => { g.beginPath(); g.arc(46, -68, 22, 0, TAU); }, c.annot, 4);
  quillDisc(ctx, 46, -68, 20, T.darkMetal, { lw: 2.3 });
  // Knurled notches around coarse wheel
  ctx.strokeStyle = alpha(lighten(T.darkMetal, 0.4), 0.55);
  ctx.lineWidth = 1.6;
  for (let a = 0; a < 360; a += 30) {
    ctx.beginPath();
    ctx.moveTo(46 + Math.cos(a * D) * 14, -68 + Math.sin(a * D) * 14);
    ctx.lineTo(46 + Math.cos(a * D) * 18.5, -68 + Math.sin(a * D) * 18.5);
    ctx.stroke();
  }
  if (isFoc('fine')) softGlow(ctx, (g) => { g.beginPath(); g.arc(46, -68, 11, 0, TAU); }, c.annot, 4);
  quillDisc(ctx, 46, -68, 10, T.brass, { lw: 2 });
  ctx.restore();

  // 9. Animated Lamp -> Condenser -> Slide -> Objective -> Tube -> Eyepiece Light Beam
  if (beamProg > 0) {
    const beamPts = [
      { x: ax, y: -68 },
      { x: ax, y: -98 },
      { x: ax, y: -124 },
      { x: ax, y: -176 },
      { x: ax - 10, y: -236 },
      { x: ax - 36, y: -275 },
    ];
    // Glowing light cone from lamp to condenser/stage
    if (beamProg > 0.05) {
      const coneF = clamp01(beamProg / 0.35);
      const yTop = lerp(-68, -124, coneF);
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(ax - 9, -68);
      ctx.lineTo(ax - 12, lerp(-68, -96, coneF));
      ctx.lineTo(ax - 5, yTop);
      ctx.lineTo(ax + 5, yTop);
      ctx.lineTo(ax + 12, lerp(-68, -96, coneF));
      ctx.lineTo(ax + 9, -68);
      ctx.closePath();
      ctx.fillStyle = alpha(T.lampGlow, 0.32);
      ctx.fill();
      ctx.restore();
    }
    drawRaySegment(ctx, c, beamPts, {
      tone: T.lampGlow,
      width: 4.2,
      progress: beamProg,
      arrow: true,
      arrowAt: 0.56,
      glow: true,
    });
  }

  ctx.restore();

  return {
    anchors,
    box: { x: x - 80 * s, y: y - 285 * s, w: 170 * s, h: 290 * s },
  };
}

// ---------------------------------------------------------------- SVG Token Helpers (CSS Vars Only)

const SV = (n) => 'var(--sim-series-' + n + ')';
const dk = (col, k) => 'hsl(from ' + col + ' h s calc(l * ' + (1 - k) + '))';
const lt = (col, k) => 'hsl(from ' + col + ' h s calc(l + (100 - l) * ' + k + '))';
const al = (col, a) => 'hsl(from ' + col + ' h s l / ' + a + ')';

/**
 * microscopeSvg(opts) -> crisp token-pure <svg> string with data-narr="<partId>" hooks!
 * opts: { width = 240, height = 300, focusId = null, showBeam = true, beamProgress = 1, activeObj = 1 }
 */
export function microscopeSvg(opts = {}) {
  const w = opts.width ?? 240;
  const h = opts.height ?? 300;
  const focusId = opts.focusId ?? null;
  const showBeam = opts.showBeam !== false;
  const beamProg = clamp01(opts.beamProgress ?? (showBeam ? 1 : 0));
  const body = 'color-mix(in srgb, var(--sim-bg-surface) 62%, var(--sim-waste))';
  const dark = dk('var(--sim-waste)', 0.35);
  const brass = 'color-mix(in srgb, var(--sim-series-2) 55%, var(--sim-gold))';
  const glass = 'var(--sim-glass)';
  const lamp = 'var(--sim-gold)';
  const annot = 'var(--sim-annot)';

  const hi = (id) => (focusId === id ? ' style="filter:drop-shadow(0 0 6px ' + annot + ')"' : '');
  const strokeFor = (id, def) => (focusId === id ? annot : def);
  const swFor = (id, def = 2.4) => (focusId === id ? def + 1.4 : def);

  const totalBeamLen = 225;
  const dashOffset = Math.round(totalBeamLen * (1 - beamProg));

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 290" width="${w}" height="${h}" role="img" aria-label="Compound light microscope">`
    // Carrying arm
    + `<g data-narr="arm"${hi('arm')}>`
    + `<path d="M138 258 Q186 196 176 116 Q168 72 114 68 L106 90 Q144 94 150 126 Q156 188 122 254 Z" style="fill:${body};stroke:${strokeFor('arm', dk(body, 0.42))};stroke-width:${swFor('arm')};stroke-linejoin:round"/>`
    + `<path d="M150 92 Q168 122 162 178" style="fill:none;stroke:${lt(body, 0.45)};stroke-width:4;stroke-linecap:round;opacity:0.7"/>`
    + `</g>`
    // Base
    + `<g data-narr="base"${hi('base')}>`
    + `<path d="M36 280 Q36 258 68 254 L154 250 Q188 252 194 278 Q194 284 184 284 L44 284 Q36 284 36 280 Z" style="fill:${body};stroke:${strokeFor('base', dk(body, 0.42))};stroke-width:${swFor('base')};stroke-linejoin:round"/>`
    + `<rect x="128" y="264" width="30" height="10" rx="4" style="fill:${dark};stroke:${dk(dark, 0.45)};stroke-width:1.6"/>`
    + `</g>`
    // Lamp ON TOP of base
    + `<g data-narr="lamp"${hi('lamp')}>`
    + `<rect x="76" y="226" width="32" height="30" rx="5" style="fill:${dark};stroke:${strokeFor('lamp', dk(dark, 0.45))};stroke-width:${swFor('lamp', 2)}"/>`
    + `<rect x="80" y="218" width="24" height="10" rx="4" style="fill:${brass};stroke:${dk(brass, 0.42)};stroke-width:1.8"/>`
    + `<ellipse cx="92" cy="218" rx="10" ry="4" style="fill:${lt(lamp, 0.35)};stroke:${dk(brass, 0.42)};stroke-width:1.5"/>`
    + `</g>`
    // Condenser & Diaphragm
    + `<g data-narr="condenser"${hi('condenser')}>`
    + `<rect x="75" y="182" width="34" height="15" rx="4" style="fill:${dark};stroke:${strokeFor('condenser', dk(dark, 0.45))};stroke-width:${swFor('condenser', 2)}"/>`
    + `<rect x="81" y="193" width="22" height="4" rx="2" style="fill:${al(glass, 0.85)}"/>`
    + `</g>`
    + `<g data-narr="diaphragm"${hi('diaphragm')}>`
    + `<rect x="106" y="186" width="18" height="6" rx="3" style="fill:${brass};stroke:${strokeFor('diaphragm', dk(brass, 0.42))};stroke-width:${swFor('diaphragm', 1.6)}"/>`
    + `<circle cx="124" cy="189" r="4.5" style="fill:${brass};stroke:${dk(brass, 0.42)};stroke-width:1.5"/>`
    + `</g>`
    // Stage & Slide
    + `<g data-narr="stage"${hi('stage')}>`
    + `<rect x="46" y="165" width="92" height="13" rx="4" style="fill:${dark};stroke:${strokeFor('stage', dk(dark, 0.45))};stroke-width:${swFor('stage', 2.2)}"/>`
    + `<ellipse cx="92" cy="166" rx="10" ry="2.8" style="fill:${al(lamp, 0.6)}"/>`
    + `</g>`
    + `<g data-narr="slide"${hi('slide')}>`
    + `<rect x="64" y="159" width="56" height="6.5" rx="1.5" style="fill:${al(glass, 0.65)};stroke:${strokeFor('slide', dk(glass, 0.25))};stroke-width:${swFor('slide', 1.6)}"/>`
    + `<ellipse cx="92" cy="162" rx="6" ry="2.2" style="fill:color-mix(in srgb, ${SV(2)} 58%, ${SV(8)})"/>`
    + `</g>`
    // Objectives & Revolving Nosepiece
    + `<g data-narr="objective"${hi('objective')}>`
    + `<g transform="translate(92,112) rotate(-32)"><rect x="-6" y="0" width="12" height="24" rx="3" style="fill:${dk(body, 0.14)};stroke:${dk(body, 0.45)};stroke-width:1.8"/><rect x="-5" y="14" width="10" height="4" style="fill:${SV(6)}"/></g>`
    + `<g transform="translate(92,112) rotate(32)"><rect x="-6" y="0" width="12" height="34" rx="3" style="fill:${dk(body, 0.14)};stroke:${dk(body, 0.45)};stroke-width:1.8"/><rect x="-5" y="22" width="10" height="4" style="fill:${SV(1)}"/></g>`
    + `<rect x="85" y="112" width="14" height="32" rx="3" style="fill:${body};stroke:${strokeFor('objective', dk(body, 0.45))};stroke-width:${swFor('objective', 2)}"/>`
    + `<rect x="86" y="132" width="12" height="4.5" style="fill:${SV(2)}"/>`
    + `<rect x="87" y="140" width="10" height="6" rx="2" style="fill:${dark}"/>`
    + `</g>`
    + `<g data-narr="nosepiece"${hi('nosepiece')}>`
    + `<rect x="70" y="98" width="44" height="16" rx="7" style="fill:${dark};stroke:${strokeFor('nosepiece', dk(dark, 0.45))};stroke-width:${swFor('nosepiece', 2.2)}"/>`
    + `</g>`
    // Body tube & Eyepiece
    + `<g data-narr="tube"${hi('tube')}>`
    + `<path d="M75 99 L70 58 Q72 42 106 44 L118 72 L110 99 Z" style="fill:${body};stroke:${strokeFor('tube', dk(body, 0.42))};stroke-width:${swFor('tube', 2.2)};stroke-linejoin:round"/>`
    + `</g>`
    + `<g data-narr="eyepiece"${hi('eyepiece')} transform="translate(82,50) rotate(-34)">`
    + `<rect x="-10" y="-40" width="20" height="42" rx="4" style="fill:${dark};stroke:${strokeFor('eyepiece', dk(dark, 0.45))};stroke-width:${swFor('eyepiece', 2.2)}"/>`
    + `<rect x="-13" y="-46" width="26" height="9" rx="4" style="fill:${brass};stroke:${dk(brass, 0.42)};stroke-width:2"/>`
    + `<ellipse cx="0" cy="-46" rx="9" ry="2.6" style="fill:${al(glass, 0.85)}"/>`
    + `</g>`
    // Coarse & Fine focus knobs
    + `<g data-narr="coarse"${hi('coarse')}>`
    + `<circle cx="156" cy="218" r="20" style="fill:${dark};stroke:${strokeFor('coarse', dk(dark, 0.48))};stroke-width:${swFor('coarse', 2.3)}"/>`
    + `</g>`
    + `<g data-narr="fine"${hi('fine')}>`
    + `<circle cx="156" cy="218" r="10" style="fill:${brass};stroke:${strokeFor('fine', dk(brass, 0.45))};stroke-width:${swFor('fine', 2)}"/>`
    + `</g>`
    // Light path beam
    + (beamProg > 0
      ? `<g data-narr="beam">`
        + `<polygon points="83,218 80,190 87,162 97,162 104,190 101,218" style="fill:${al(lamp, 0.28)}"/>`
        + `<path d="M92 218 L92 162 L92 110 L82 50 L56 12" style="fill:none;stroke:${lamp};stroke-width:4;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:${totalBeamLen};stroke-dashoffset:${dashOffset};filter:drop-shadow(0 0 4px ${lamp})"/>`
        + `</g>`
      : '')
    + `</svg>`;
}

// ---------------------------------------------------------------- Electron Microscope Column (TEM / SEM)

/**
 * drawElectronColumn(ctx, c, x, y, w, h, opts = {})
 * Dark vacuum chamber, tungsten emitter, electromagnetic lens coils, specimen stage,
 * fluorescent screen (TEM) or internal side detector INSIDE column wall (SEM).
 * opts: { mode = 'tem' | 'sem', beamProgress = 1, scanPhase = 0.5, specimen = 'slice' | 'coated' | 'live',
 *         refused = false, focusId = null }
 * -> { anchors, box }
 */
export function drawElectronColumn(ctx, c, x, y, w = 210, h = 340, opts = {}) {
  const T = TONES(c);
  const mode = opts.mode ?? 'tem';
  const prog = clamp01(opts.beamProgress ?? 1);
  const scanPhase = opts.scanPhase ?? 0.5; // 0..1 sweep across specimen surface in SEM
  const refused = !!opts.refused;
  const focusId = opts.focusId ?? null;

  const cx = x + w / 2;
  const wallT = clamp(w * 0.085, 12, 18);
  const colX = x + wallT * 0.4;
  const colW = w - wallT * 0.8;
  const innerX = colX + wallT;
  const innerW = colW - wallT * 2;
  const innerY = y + 20;
  const innerH = h - 38;

  const emitterY = innerY + 24;
  const coil1Y = innerY + innerH * 0.24;
  const coil2Y = innerY + innerH * 0.44;
  const specY = mode === 'tem' ? innerY + innerH * 0.57 : innerY + innerH * 0.8;
  const coil3Y = innerY + innerH * 0.72;
  const screenY = innerY + innerH - 18;
  const detX = innerX + innerW - 14; // strictly INSIDE the vacuum chamber wall!
  const detY = specY - 36;

  ctx.save();
  drawShadow(ctx, c, cx, y + h + 4, w * 0.46, 10, 0.75);

  // Outer Quill steel/enamel column shell
  quillBody(ctx, colX, y, colW, h, 14, T.bodyMetal, { side: true, split: 0.72, lw: 2.5 });

  // Deep dark vacuum chamber interior
  rr(ctx, innerX, innerY, innerW, innerH, 9);
  ctx.fillStyle = T.vacuum;
  ctx.fill();
  ctx.strokeStyle = darken(T.darkMetal, 0.45);
  ctx.lineWidth = 2.4;
  ctx.stroke();

  // Vacuum flange port stub on left outer wall
  quillBody(ctx, colX - 10, innerY + innerH * 0.65, 14, 24, 3, T.darkMetal, { lw: 1.8 });

  // 1. Tungsten Electron Emitter Filament at top
  ctx.save();
  const emitPath = (g) => {
    g.beginPath();
    g.moveTo(cx - 12, innerY + 6);
    g.lineTo(cx, emitterY);
    g.lineTo(cx + 12, innerY + 6);
  };
  if (focusId === 'emitter') softGlow(ctx, emitPath, c.annot, 4);
  softGlow(ctx, emitPath, T.lampGlow, 3.5);
  emitPath(ctx);
  ctx.strokeStyle = lighten(T.lampGlow, 0.4);
  ctx.lineWidth = 3.2;
  ctx.lineJoin = 'round';
  ctx.stroke();
  // Anode aperture plate below filament
  quillBody(ctx, innerX + 6, emitterY + 12, innerW * 0.36, 7, 2, T.darkMetal, { lw: 1.4 });
  quillBody(ctx, innerX + innerW - 6 - innerW * 0.36, emitterY + 12, innerW * 0.36, 7, 2, T.darkMetal, { lw: 1.4 });
  ctx.restore();

  // 2. Electromagnetic Lens Coils (left & right copper/brass ring blocks inside wall)
  const drawCoil = (cy, labelTag) => {
    const cw = innerW * 0.25;
    const ch = 16;
    if (focusId === 'coils') {
      softGlow(ctx, (g) => rr(g, innerX + 4, cy - ch / 2, innerW - 8, ch, 4), c.annot, 3);
    }
    quillBody(ctx, innerX + 5, cy - ch / 2, cw, ch, 4, T.brass, { lw: 1.6 });
    quillBody(ctx, innerX + innerW - 5 - cw, cy - ch / 2, cw, ch, 4, T.brass, { lw: 1.6 });
    // Subtle magnetic field indicator arcs
    ctx.strokeStyle = alpha(T.eBeam, 0.28);
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(innerX + 5 + cw, cy, 7, -Math.PI * 0.4, Math.PI * 0.4);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(innerX + innerW - 5 - cw, cy, 7, Math.PI * 0.6, Math.PI * 1.4);
    ctx.stroke();
    void labelTag;
  };
  drawCoil(coil1Y, 'condenser');
  drawCoil(coil2Y, 'objective');
  if (mode === 'tem') drawCoil(coil3Y, 'projector');

  // 3. Specimen Holder & Specimen
  if (mode === 'tem') {
    // Ultra-thin specimen slice suspended mid-column
    quillBody(ctx, innerX + 4, specY - 4, innerW * 0.3, 8, 2, T.darkMetal, { lw: 1.5 });
    quillBody(ctx, innerX + innerW - 4 - innerW * 0.3, specY - 4, innerW * 0.3, 8, 2, T.darkMetal, { lw: 1.5 });
    // Ultra-thin translucent slice
    const sliceW = innerW * 0.34;
    ctx.fillStyle = refused ? T.bad : T.specimenWarm;
    rr(ctx, cx - sliceW / 2, specY - 2.5, sliceW, 5, 1.5);
    ctx.fill();
    if (focusId === 'specimen') softGlow(ctx, (g) => rr(g, cx - sliceW / 2, specY - 3, sliceW, 6, 2), c.annot, 3);
  } else {
    // SEM: 3D metal-coated specimen on tilted stub near bottom
    quillBody(ctx, cx - 28, specY + 8, 56, 14, 4, T.darkMetal, { lw: 1.8 });
    const moundPath = (g) => {
      g.beginPath();
      g.moveTo(cx - 24, specY + 8);
      g.quadraticCurveTo(cx - 14, specY - 12, cx - 2, specY - 6);
      g.quadraticCurveTo(cx + 10, specY - 14, cx + 24, specY + 8);
      g.closePath();
    };
    if (focusId === 'specimen') softGlow(ctx, moundPath, c.annot, 3);
    quillFill(ctx, moundPath, refused ? T.bad : T.brass, 2, {
      bounds: { x: cx - 24, y: specY - 14, w: 48, h: 22 },
      shade: 0.22,
    });
  }

  // 4. Bottom Fluorescent Screen (TEM) OR Internal Side Electron Detector (SEM)
  if (mode === 'tem') {
    const scrPath = (g) => rr(g, innerX + 10, screenY - 5, innerW - 20, 12, 4);
    if (prog > 0.82 && !refused) softGlow(ctx, scrPath, T.fluorGlow, 5);
    if (focusId === 'screen') softGlow(ctx, scrPath, c.annot, 4);
    quillBody(ctx, innerX + 10, screenY - 5, innerW - 20, 12, 4, prog > 0.82 && !refused ? T.fluorGlow : darken(T.fluorGlow, 0.45), { lw: 1.8 });
  } else {
    // Side detector strictly INSIDE right chamber wall (tilted slightly toward specimen)
    ctx.save();
    ctx.translate(detX - 6, detY);
    ctx.rotate(-0.45);
    const detPath = (g) => rr(g, -10, -8, 18, 16, 4);
    if (focusId === 'detector') softGlow(ctx, detPath, c.annot, 4);
    quillBody(ctx, -10, -8, 18, 16, 4, T.semBounce, { lw: 1.8 });
    // Glowing sensor grille face pointing toward specimen
    ctx.fillStyle = lighten(T.semBounce, 0.45);
    rr(ctx, -11, -5, 4, 10, 1.5);
    ctx.fill();
    ctx.restore();
  }

  // 5. Animated Electron Beam & Reflected SEM Electrons
  if (prog > 0 && !refused) {
    if (mode === 'tem') {
      // Focused beam passes through coils -> ultra-thin specimen -> widens onto fluorescent screen
      const beamPts = [
        { x: cx, y: emitterY + 4 },
        { x: cx, y: coil1Y },
        { x: cx, y: specY },
        { x: cx, y: screenY - 5 },
      ];
      // Subtle translucent electron envelope
      const yReached = lerp(emitterY + 4, screenY - 5, prog);
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(cx - 2, emitterY + 4);
      ctx.lineTo(cx - 11, Math.min(yReached, coil1Y));
      if (yReached > coil1Y) ctx.lineTo(cx - 7, Math.min(yReached, specY));
      if (yReached > specY) ctx.lineTo(cx - 18, yReached);
      if (yReached > specY) ctx.lineTo(cx + 18, yReached);
      else if (yReached > coil1Y) ctx.lineTo(cx + 7, yReached);
      ctx.lineTo(cx + 11, Math.min(yReached, coil1Y));
      ctx.lineTo(cx + 2, emitterY + 4);
      ctx.closePath();
      ctx.fillStyle = alpha(T.eBeam, 0.24);
      ctx.fill();
      ctx.restore();

      drawRaySegment(ctx, c, beamPts, {
        tone: T.eBeam,
        width: 3.6,
        progress: prog,
        arrow: true,
        arrowAt: 0.55,
        glow: true,
      });
    } else {
      // SEM: primary beam sweeps across specimen surface
      const sweepX = cx + (scanPhase - 0.5) * 34;
      const hitY = specY - 6;
      const downProg = clamp01(prog / 0.65);
      drawRaySegment(ctx, c, [
        { x: cx, y: emitterY + 4 },
        { x: cx, y: coil2Y },
        { x: sweepX, y: hitY },
      ], {
        tone: T.eBeam,
        width: 3.4,
        progress: downProg,
        arrow: true,
        arrowAt: 0.55,
        glow: true,
      });
      // Reflected / secondary electrons bounce from impact spot to internal side detector
      if (prog > 0.62) {
        const bounceProg = clamp01((prog - 0.62) / 0.38);
        for (const dy of [-5, 3]) {
          drawRaySegment(ctx, c, [
            { x: sweepX, y: hitY },
            { x: detX - 14, y: detY + dy },
          ], {
            tone: T.semBounce,
            width: 2.6,
            style: 'dashed',
            dash: [6, 4],
            progress: bounceProg,
            arrow: true,
            arrowAt: 0.6,
            glow: true,
          });
        }
      }
    }
  } else if (refused) {
    // Vacuum/living-specimen refusal cross over specimen zone
    ctx.save();
    ctx.strokeStyle = T.bad;
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - 22, specY - 22); ctx.lineTo(cx + 22, specY + 22);
    ctx.moveTo(cx + 22, specY - 22); ctx.lineTo(cx - 22, specY + 22);
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();

  return {
    anchors: {
      emitter: { x: cx, y: emitterY },
      coils: { x: cx, y: coil1Y },
      specimen: { x: cx, y: specY },
      screen: { x: cx, y: screenY },
      detector: { x: detX - 8, y: detY },
      vacuum: { x: innerX + 20, y: innerY + 60 },
    },
    box: { x, y, w, h },
  };
}

/**
 * electronColumnSvg(opts) -> token-pure <svg> string for DOM scenes with data-narr hooks.
 * opts: { mode = 'tem' | 'sem', width = 180, height = 280, focusId = null, showBeam = true }
 */
export function electronColumnSvg(opts = {}) {
  const mode = opts.mode ?? 'tem';
  const w = opts.width ?? 180;
  const h = opts.height ?? 280;
  const focusId = opts.focusId ?? null;
  const showBeam = opts.showBeam !== false;

  const body = 'color-mix(in srgb, var(--sim-bg-surface) 60%, var(--sim-waste))';
  const dark = dk('var(--sim-waste)', 0.38);
  const vac = dk('var(--sim-waste)', 0.76);
  const brass = 'color-mix(in srgb, var(--sim-series-2) 55%, var(--sim-gold))';
  const eBeam = 'color-mix(in srgb, var(--sim-series-5) 65%, var(--sim-electron))';
  const semBounce = SV(2);
  const screen = SV(3);
  const annot = 'var(--sim-annot)';
  const hi = (id) => (focusId === id ? ' style="filter:drop-shadow(0 0 6px ' + annot + ')"' : '');

  const specY = mode === 'tem' ? 168 : 234;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 280" width="${w}" height="${h}" role="img" aria-label="${mode === 'tem' ? 'Transmission' : 'Scanning'} electron microscope column">`
    + `<rect x="14" y="6" width="152" height="268" rx="14" style="fill:${body};stroke:${dk(body, 0.42)};stroke-width:2.5"/>`
    + `<rect data-narr="vacuum" x="28" y="20" width="124" height="240" rx="8" style="fill:${vac};stroke:${dk(dark, 0.45)};stroke-width:2.2"/>`
    // Tungsten emitter
    + `<g data-narr="emitter"${hi('emitter')}>`
    + `<polyline points="78,26 90,44 102,26" style="fill:none;stroke:var(--sim-gold);stroke-width:3.2;stroke-linecap:round;stroke-linejoin:round;filter:drop-shadow(0 0 4px var(--sim-gold))"/>`
    + `<rect x="34" y="54" width="42" height="6" rx="2" style="fill:${dark}"/>`
    + `<rect x="104" y="54" width="42" height="6" rx="2" style="fill:${dark}"/>`
    + `</g>`
    // Electromagnetic lens coils
    + `<g data-narr="coils"${hi('coils')}>`
    + `<rect x="33" y="80" width="30" height="14" rx="4" style="fill:${brass};stroke:${dk(brass, 0.4)};stroke-width:1.6"/>`
    + `<rect x="117" y="80" width="30" height="14" rx="4" style="fill:${brass};stroke:${dk(brass, 0.4)};stroke-width:1.6"/>`
    + `<rect x="33" y="126" width="30" height="14" rx="4" style="fill:${brass};stroke:${dk(brass, 0.4)};stroke-width:1.6"/>`
    + `<rect x="117" y="126" width="30" height="14" rx="4" style="fill:${brass};stroke:${dk(brass, 0.4)};stroke-width:1.6"/>`
    + (mode === 'tem'
      ? `<rect x="33" y="198" width="30" height="14" rx="4" style="fill:${brass};stroke:${dk(brass, 0.4)};stroke-width:1.6"/>`
        + `<rect x="117" y="198" width="30" height="14" rx="4" style="fill:${brass};stroke:${dk(brass, 0.4)};stroke-width:1.6"/>`
      : '')
    + `</g>`
    // Specimen & detector / screen
    + (mode === 'tem'
      ? `<g data-narr="specimen"${hi('specimen')}>`
        + `<rect x="32" y="${specY - 3}" width="36" height="7" rx="2" style="fill:${dark}"/>`
        + `<rect x="112" y="${specY - 3}" width="36" height="7" rx="2" style="fill:${dark}"/>`
        + `<rect x="68" y="${specY - 2}" width="44" height="5" rx="1.5" style="fill:color-mix(in srgb, ${SV(2)} 58%, ${SV(8)})"/>`
        + `</g>`
        + `<g data-narr="screen"${hi('screen')}>`
        + `<rect x="38" y="240" width="104" height="11" rx="4" style="fill:${screen};stroke:${dk(screen, 0.4)};stroke-width:1.8"/>`
        + `</g>`
      : `<g data-narr="specimen"${hi('specimen')}>`
        + `<rect x="62" y="${specY + 6}" width="56" height="12" rx="3" style="fill:${dark}"/>`
        + `<path d="M66 ${specY + 6} Q78 ${specY - 12} 90 ${specY - 5} Q102 ${specY - 14} 114 ${specY + 6} Z" style="fill:${brass};stroke:${dk(brass, 0.4)};stroke-width:1.8"/>`
        + `</g>`
        + `<g data-narr="detector"${hi('detector')} transform="translate(132,194) rotate(-26)">`
        + `<rect x="-8" y="-7" width="16" height="14" rx="3" style="fill:${semBounce};stroke:${dk(semBounce, 0.42)};stroke-width:1.6"/>`
        + `</g>`)
    // Beam
    + (showBeam
      ? (mode === 'tem'
        ? `<g data-narr="beam">`
          + `<polygon points="88,46 80,87 84,168 72,240 108,240 96,168 100,87 92,46" style="fill:${al(eBeam, 0.24)}"/>`
          + `<line x1="90" y1="46" x2="90" y2="239" style="stroke:${eBeam};stroke-width:3.5;stroke-linecap:round;filter:drop-shadow(0 0 4px ${eBeam})"/>`
          + `</g>`
        : `<g data-narr="beam">`
          + `<polyline points="90,46 90,134 94,${specY - 5}" style="fill:none;stroke:${eBeam};stroke-width:3.4;stroke-linecap:round;filter:drop-shadow(0 0 4px ${eBeam})"/>`
          + `<line x1="94" y1="${specY - 5}" x2="124" y2="196" style="stroke:${semBounce};stroke-width:2.6;stroke-dasharray:6 4;stroke-linecap:round"/>`
          + `<line x1="94" y1="${specY - 5}" x2="122" y2="188" style="stroke:${semBounce};stroke-width:2.2;stroke-dasharray:6 4;stroke-linecap:round"/>`
          + `</g>`)
      : '')
    + `</svg>`;
}
