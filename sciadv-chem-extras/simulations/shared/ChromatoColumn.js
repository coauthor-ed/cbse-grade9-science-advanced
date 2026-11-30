// ChromatoColumn.js - Shared Quill gravity-fed column chromatography apparatus.
// Orientation LOCKED: upright glass column clamped above collecting conical flask,
// eluent & separating bands travel DOWNWARD under gravity (yFrac 0 = top of packing -> 1 = bottom).
// Built on SimGlass & SimLook primitives. Tokens only (zero hex/rgb/rgba).
import {
  mix, alpha, lighten, darken, rr, font, inkOn, drawShadow, clamp01, mulberry32,
} from 'simulations/base/kit/SimLook.js';
import {
  glassBox, drawGlass, drawGlassFront, drawGlassLiquid,
} from 'simulations/base/kit/SimGlass.js';
import { isLightLab, drawFocusHalo } from './LabBackdrop.js';

const TAU = Math.PI * 2;

function bandColor(t, band) {
  if (band.color) return band.color;
  if (band.colorKey && t[band.colorKey]) return t[band.colorKey];
  return t.s2;
}

function drawGlassWool(ctx, t, x, y, w, h, seed, light) {
  const base = light ? mix(t.gold, t.bgSurface, 0.62) : mix(t.gold, t.label, 0.42);
  const rim = darken(base, 0.28);
  const rnd = mulberry32(seed);
  ctx.save();
  rr(ctx, x + 1, y, w - 2, h, Math.min(6, h * 0.45));
  ctx.fillStyle = alpha(base, 0.92);
  ctx.fill();
  ctx.strokeStyle = alpha(rim, 0.55);
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Soft fibrous cotton/wool cross-strands
  ctx.strokeStyle = alpha(lighten(base, 0.35), 0.72);
  ctx.lineWidth = 1.5;
  ctx.lineCap = 'round';
  for (let i = 0; i < 10; i++) {
    const sx = x + 4 + rnd() * Math.max(4, w - 12);
    const sy = y + 2 + rnd() * Math.max(2, h - 4);
    const ex = sx + (rnd() - 0.5) * 14;
    const ey = sy + (rnd() - 0.5) * 4;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(Math.max(x + 3, Math.min(x + w - 3, ex)), Math.max(y + 2, Math.min(y + h - 2, ey)));
    ctx.stroke();
  }
  ctx.restore();
}

function drawStopcock(ctx, t, cx, y, open, light) {
  const body = light ? mix(t.stroke, t.bgSurface, 0.25) : mix(t.labelMuted, t.bgSurface, 0.3);
  const rim = darken(body, 0.4);
  const handleCol = open ? (t.good ?? t.s3) : (t.proton ?? t.s6);

  ctx.save();
  // Valve barrel crossing the narrow tip
  rr(ctx, cx - 14, y - 6, 28, 12, 5);
  ctx.fillStyle = body;
  ctx.fill();
  ctx.strokeStyle = rim;
  ctx.lineWidth = 2.2;
  ctx.stroke();

  // Left stop-nut
  rr(ctx, cx - 19, y - 4, 6, 8, 3);
  ctx.fillStyle = darken(body, 0.16);
  ctx.fill();
  ctx.strokeStyle = rim;
  ctx.lineWidth = 1.8;
  ctx.stroke();

  // Right rotatable tap handle: vertical when OPEN (aligned with flow), horizontal when CLOSED
  const hx = cx + 19;
  if (open) {
    rr(ctx, hx - 4, y - 13, 8, 26, 4);
  } else {
    rr(ctx, hx - 11, y - 4.5, 22, 9, 4);
  }
  ctx.fillStyle = handleCol;
  ctx.fill();
  ctx.strokeStyle = darken(handleCol, 0.35);
  ctx.lineWidth = 2;
  ctx.stroke();

  // Centre pivot cap
  ctx.beginPath();
  ctx.arc(hx, y, 3.2, 0, TAU);
  ctx.fillStyle = lighten(handleCol, 0.38);
  ctx.fill();
  ctx.restore();
}

function drawDroplet(ctx, t, x, y, r, col) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x, y - r * 1.45);
  ctx.bezierCurveTo(x + r * 0.95, y - r * 0.2, x + r, y + r * 0.85, x, y + r);
  ctx.bezierCurveTo(x - r, y + r * 0.85, x - r * 0.95, y - r * 0.2, x, y - r * 1.45);
  ctx.closePath();
  ctx.fillStyle = col;
  ctx.fill();
  ctx.strokeStyle = darken(col, 0.32);
  ctx.lineWidth = 1.8;
  ctx.stroke();
  // Specular highlight dot
  ctx.beginPath();
  ctx.arc(x - r * 0.28, y + r * 0.12, r * 0.24, 0, TAU);
  ctx.fillStyle = alpha(lighten(col, 0.65), 0.85);
  ctx.fill();
  ctx.restore();
}

/**
 * Draw the shared gravity-fed column chromatography setup inside `rect = { x, y, w, h }`.
 * opts: {
 *   packingHeight: 'tall' | 'short' | number,  // 'tall'=0.68, 'short'=0.44, or 0..1 share of barrel
 *   eluentLevel: number,                        // 0..1 liquid height above packing (moves downward)
 *   solventColor: string,                       // default t.water
 *   topWool: boolean,                           // protective glass wool / sand above packing (default true)
 *   bottomWool: boolean,                        // bottom glass wool plug (default true)
 *   bands: [{ yFrac, thickness?, color?, colorKey?, label?, grip? }], // up to 3 bands, yFrac 0=top -> 1=bottom
 *   stopcockOpen: boolean,                      // true = vertical open tap + falling droplets
 *   dropPhase: number,                          // 0..1 animated droplet fall cycle
 *   dropColor: string,                          // colour of falling droplet (default solventColor)
 *   flaskFill: number,                          // 0..1 liquid level in collecting conical flask
 *   flaskColor: string,                         // colour of liquid in flask (default dropColor / solventColor)
 *   flaskSwapOffset: number,                    // -1..1 horizontal slide offset for swapping flasks (default 0)
 *   flaskLabel: string,                         // optional short pill label on/below flask
 *   showStand: boolean,                         // retort stand & clamp (default true)
 *   focusId: 'eluent'|'packing'|'bands'|'wool'|'stopcock'|'drops'|'flask'|null,
 *   labelSize: number,                          // design px (default 24)
 * }
 */
export function drawChromatoColumn(ctx, rect, t, opts = {}) {
  const { x, y, w, h } = rect;
  const light = isLightLab(t);
  const focusId = opts.focusId ?? null;
  const labelSize = opts.labelSize ?? 24;
  const bands = Array.isArray(opts.bands) ? opts.bands.slice(0, 3) : [];
  const hasLabels = bands.some((b) => b.label);

  // Centre column horizontally (shift slightly left when side band labels are shown)
  const colCx = x + Math.round(w * (hasLabels ? 0.38 : 0.5));
  const colW = Math.max(44, Math.min(68, Math.round(w * 0.24)));
  const colTopY = y + 14;
  const barrelH = Math.round(h * 0.52);
  const taperH = Math.max(20, Math.round(h * 0.058));
  const stemH = Math.max(24, Math.round(h * 0.072));
  const barrelBotY = colTopY + barrelH;
  const stopcockY = barrelBotY + taperH + Math.round(stemH * 0.42);
  const tipY = barrelBotY + taperH + stemH;

  // Collecting conical flask below tip
  const flaskH = Math.max(62, Math.round(h - (tipY - y) - 24));
  const flaskW = Math.max(66, Math.round(flaskH * 0.94));
  const flaskBaseY = y + h - 10;
  const flaskY = flaskBaseY - flaskH;
  const swapPx = (opts.flaskSwapOffset ?? 0) * (flaskW + 24);
  const flaskX = colCx - flaskW / 2 + swapPx;

  const wall = 4.5;
  const innerX = colCx - colW / 2 + wall;
  const innerW = colW - wall * 2;
  const bottomWoolH = opts.bottomWool === false ? 0 : 14;
  const bottomWoolY = barrelBotY - bottomWoolH - 2;

  const packFrac = typeof opts.packingHeight === 'number'
    ? clamp01(opts.packingHeight)
    : (opts.packingHeight === 'short' ? 0.44 : 0.68);
  const packH = Math.max(24, Math.round((barrelH - 24 - bottomWoolH) * packFrac));
  const packTopY = bottomWoolY - packH;
  const packBotY = bottomWoolY;

  const topWoolH = opts.topWool === false ? 0 : 9;
  const topWoolY = packTopY - topWoolH;

  const eluentLevel = clamp01(opts.eluentLevel ?? 0.62);
  const eluentMaxH = Math.max(12, topWoolY - (colTopY + 12));
  const eluentH = eluentMaxH * eluentLevel;
  const eluentTopY = topWoolY - eluentH;
  const solventCol = opts.solventColor ?? t.water;

  const boxes = {
    column: { x: colCx - colW / 2 - 6, y: colTopY - 4, w: colW + 12, h: tipY - colTopY + 8 },
    eluent: { x: innerX - 4, y: Math.max(colTopY + 6, eluentTopY - 4), w: innerW + 8, h: Math.max(22, topWoolY - eluentTopY + 8) },
    packing: { x: innerX - 4, y: packTopY - 4, w: innerW + 8, h: packH + 8 },
    bands: { x: innerX - 4, y: packTopY, w: innerW + 8, h: packH },
    wool: { x: innerX - 4, y: bottomWoolY - 4, w: innerW + 8, h: bottomWoolH + 8 },
    stopcock: { x: colCx - 24, y: stopcockY - 16, w: 58, h: 32 },
    drops: { x: colCx - 16, y: tipY, w: 32, h: Math.max(18, flaskY - tipY + 10) },
    flask: { x: flaskX - 4, y: flaskY - 4, w: flaskW + 8, h: flaskH + 8 },
  };

  ctx.save();

  // 1. Optional retort stand + bosshead clamp (left of column)
  if (opts.showStand !== false) {
    const rodX = Math.max(x + 14, colCx - colW * 0.5 - 38);
    const steel = light ? mix(t.stroke, t.glass, 0.22) : mix(t.labelMuted, t.glass, 0.2);
    const steelRim = darken(steel, 0.42);
    const clampY = colTopY + Math.round(barrelH * 0.24);

    // Stand base plate
    drawShadow(ctx, t, rodX + 26, flaskBaseY + 2, 42, 5, 0.65);
    rr(ctx, rodX - 14, flaskBaseY - 9, 82, 9, 4.5);
    ctx.fillStyle = darken(steel, 0.16);
    ctx.fill();
    ctx.strokeStyle = steelRim;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Vertical retort rod
    rr(ctx, rodX - 4.5, colTopY - 4, 9, flaskBaseY - colTopY - 4, 4);
    ctx.fillStyle = steel;
    ctx.fill();
    ctx.fillStyle = alpha(lighten(steel, 0.35), 0.55);
    ctx.fillRect(rodX - 2.5, colTopY, 2.2, flaskBaseY - colTopY - 12);
    ctx.strokeStyle = steelRim;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Clamp arm & jaw gripping column
    rr(ctx, rodX + 2, clampY - 4, colCx - colW / 2 - rodX, 8, 3);
    ctx.fillStyle = darken(steel, 0.1);
    ctx.fill();
    ctx.strokeStyle = steelRim;
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Bosshead block
    rr(ctx, rodX - 8, clampY - 9, 16, 18, 4);
    ctx.fillStyle = darken(steel, 0.26);
    ctx.fill();
    ctx.strokeStyle = steelRim;
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // 2. Column Glass Silhouette Path helper
  const colLeft = colCx - colW / 2;
  const colRight = colCx + colW / 2;
  const stemHalf = 5.5;
  const traceOuterColumn = () => {
    ctx.beginPath();
    ctx.moveTo(colLeft - 5, colTopY);
    ctx.quadraticCurveTo(colLeft, colTopY + 5, colLeft, colTopY + 10);
    ctx.lineTo(colLeft, barrelBotY);
    ctx.lineTo(colCx - stemHalf, barrelBotY + taperH);
    ctx.lineTo(colCx - stemHalf, tipY);
    ctx.lineTo(colCx + stemHalf, tipY);
    ctx.lineTo(colCx + stemHalf, barrelBotY + taperH);
    ctx.lineTo(colRight, barrelBotY);
    ctx.lineTo(colRight, colTopY + 10);
    ctx.quadraticCurveTo(colRight, colTopY + 5, colRight + 5, colTopY);
    ctx.closePath();
  };

  // Glass back fill
  traceOuterColumn();
  const glassBack = ctx.createLinearGradient(colLeft, 0, colRight, 0);
  glassBack.addColorStop(0, alpha(darken(t.glass, 0.12), light ? 0.3 : 0.28));
  glassBack.addColorStop(0.2, alpha(t.glass, light ? 0.12 : 0.1));
  glassBack.addColorStop(0.8, alpha(t.glass, light ? 0.1 : 0.08));
  glassBack.addColorStop(1, alpha(darken(t.glass, 0.22), light ? 0.36 : 0.34));
  ctx.fillStyle = glassBack;
  ctx.fill();

  // 3. Column Interior Contents (clipped inside barrel cavity)
  ctx.save();
  ctx.beginPath();
  ctx.rect(innerX, colTopY + 6, innerW, barrelBotY - colTopY - 4);
  ctx.clip();

  // 3a. White / pale-cream silica or alumina stationary-phase packing
  const packFill = light
    ? mix(t.bgSurface, t.setParchment ?? t.gold, 0.18)
    : mix(t.label, t.bgSurface, 0.24);
  const packGrad = ctx.createLinearGradient(innerX, 0, innerX + innerW, 0);
  packGrad.addColorStop(0, darken(packFill, 0.06));
  packGrad.addColorStop(0.28, lighten(packFill, 0.06));
  packGrad.addColorStop(0.76, packFill);
  packGrad.addColorStop(1, darken(packFill, 0.14));
  ctx.fillStyle = packGrad;
  ctx.fillRect(innerX, packTopY, innerW, packH);

  // Subtle granular silica texture dots
  const rnd = mulberry32(73 + Math.round(packH));
  ctx.fillStyle = alpha(darken(packFill, 0.3), 0.25);
  const dotCount = Math.min(70, Math.round((innerW * packH) / 95));
  for (let i = 0; i < dotCount; i++) {
    const dx = innerX + 3 + rnd() * (innerW - 6);
    const dy = packTopY + 3 + rnd() * (packH - 6);
    ctx.beginPath();
    ctx.arc(dx, dy, 1.15, 0, TAU);
    ctx.fill();
  }

  // 3b. Separating horizontal colour bands inside packing (moving downward yFrac: 0..1)
  const bandPositions = [];
  for (let i = 0; i < bands.length; i++) {
    const b = bands[i];
    const yf = clamp01(b.yFrac ?? 0.2);
    const bCol = bandColor(t, b);
    const bThick = Math.max(10, Math.round((b.thickness ?? 0.13) * packH));
    const bCenterY = packTopY + bThick * 0.5 + yf * Math.max(0, packH - bThick);
    bandPositions.push({ band: b, cy: bCenterY, col: bCol });

    // Soft-feathered Gaussian-like band gradient
    const bGrad = ctx.createLinearGradient(0, bCenterY - bThick * 0.7, 0, bCenterY + bThick * 0.7);
    bGrad.addColorStop(0, alpha(bCol, 0));
    bGrad.addColorStop(0.24, alpha(bCol, 0.88));
    bGrad.addColorStop(0.5, bCol);
    bGrad.addColorStop(0.76, alpha(darken(bCol, 0.1), 0.88));
    bGrad.addColorStop(1, alpha(bCol, 0));
    ctx.fillStyle = bGrad;
    ctx.fillRect(innerX, bCenterY - bThick * 0.7, innerW, bThick * 1.4);
  }

  // 3c. Bottom & optional top glass wool plugs
  if (bottomWoolH > 0) {
    drawGlassWool(ctx, t, innerX, bottomWoolY, innerW, bottomWoolH, 101, light);
  }
  if (topWoolH > 0) {
    drawGlassWool(ctx, t, innerX, topWoolY, innerW, topWoolH, 211, light);
  }

  // 3d. Top Eluent (mobile phase) with concave meniscus moving downward
  if (eluentH > 2) {
    const eluGrad = ctx.createLinearGradient(innerX, eluentTopY, innerX + innerW, topWoolY);
    eluGrad.addColorStop(0, alpha(darken(solventCol, 0.12), 0.72));
    eluGrad.addColorStop(0.35, alpha(lighten(solventCol, 0.15), 0.65));
    eluGrad.addColorStop(1, alpha(darken(solventCol, 0.18), 0.78));
    ctx.fillStyle = eluGrad;
    ctx.beginPath();
    ctx.moveTo(innerX, eluentTopY - 3);
    ctx.quadraticCurveTo(colCx, eluentTopY + 5, innerX + innerW, eluentTopY - 3);
    ctx.lineTo(innerX + innerW, topWoolY);
    ctx.lineTo(innerX, topWoolY);
    ctx.closePath();
    ctx.fill();

    // Bright concave meniscus highlight
    ctx.strokeStyle = alpha(lighten(solventCol, 0.55), 0.9);
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(innerX + 1, eluentTopY - 2.5);
    ctx.quadraticCurveTo(colCx, eluentTopY + 4.5, innerX + innerW - 1, eluentTopY - 2.5);
    ctx.stroke();
  }

  // 3D cylindrical edge shade + specular streak over interior contents
  const cylShade = ctx.createLinearGradient(innerX + innerW * 0.62, 0, innerX + innerW, 0);
  cylShade.addColorStop(0, alpha(darken(t.bgDeep, 0.35), 0));
  cylShade.addColorStop(1, alpha(darken(t.bgDeep, 0.35), light ? 0.16 : 0.3));
  ctx.fillStyle = cylShade;
  ctx.fillRect(innerX + innerW * 0.62, colTopY, innerW * 0.38, barrelH);

  rr(ctx, innerX + 4, colTopY + 14, 5.5, barrelH - 26, 3);
  ctx.fillStyle = alpha(lighten(t.glass, 0.72), light ? 0.62 : 0.34);
  ctx.fill();
  ctx.restore(); // end interior clip

  // Liquid column inside tapered stem
  const dropCol = opts.dropColor ?? solventCol;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(colLeft + wall, barrelBotY);
  ctx.lineTo(colCx - stemHalf + 2, barrelBotY + taperH);
  ctx.lineTo(colCx - stemHalf + 2, tipY - 2);
  ctx.lineTo(colCx + stemHalf - 2, tipY - 2);
  ctx.lineTo(colCx + stemHalf - 2, barrelBotY + taperH);
  ctx.lineTo(colRight - wall, barrelBotY);
  ctx.closePath();
  ctx.fillStyle = alpha(dropCol, opts.stopcockOpen ? 0.78 : 0.42);
  ctx.fill();
  ctx.restore();

  // Outer column glass rim
  traceOuterColumn();
  ctx.strokeStyle = darken(t.glass, light ? 0.18 : 0.08);
  ctx.lineWidth = 3;
  ctx.lineJoin = 'round';
  ctx.stroke();

  // 4. Stopcock tap
  drawStopcock(ctx, t, colCx, stopcockY, !!opts.stopcockOpen, light);

  // 5. Falling droplets when stopcock is OPEN
  if (opts.stopcockOpen) {
    const dropPhase = ((opts.dropPhase ?? 0) % 1 + 1) % 1;
    const fallStart = tipY + 4;
    const fallEnd = flaskY + flaskH * 0.65;
    const fallSpan = Math.max(16, fallEnd - fallStart);
    for (let d = 0; d < 2; d++) {
      const du = (dropPhase + d * 0.5) % 1;
      const dy = fallStart + du * du * fallSpan; // accelerating downward under gravity
      if (dy < flaskY + flaskH * 0.58) {
        drawDroplet(ctx, t, colCx, dy, 4.4, dropCol);
      }
    }
  }

  // 6. Collecting Conical Flask (SimGlass 'flask')
  const flaskG = glassBox('flask', flaskX, flaskY, flaskW, flaskH, { wall: 4 });
  drawGlass(ctx, t, flaskG, { shadow: true });
  const flaskFill = clamp01(opts.flaskFill ?? 0);
  if (flaskFill > 0.02) {
    drawGlassLiquid(ctx, t, flaskG, {
      level: flaskFill,
      fill: opts.flaskColor ?? dropCol,
      opacity: 0.84,
      front: true,
    });
  } else {
    drawGlassFront(ctx, t, flaskG);
  }

  // Optional flask label pill
  if (opts.flaskLabel) {
    const fSize = Math.max(18, Math.round(labelSize * 0.8));
    ctx.font = font(t, 700, fSize, true);
    const tw = ctx.measureText(opts.flaskLabel).width + 14;
    const th = fSize + 6;
    const lx = flaskX + flaskW / 2 - tw / 2;
    const ly = flaskY + flaskH - th - 4;
    rr(ctx, lx, ly, tw, th, 7);
    ctx.fillStyle = alpha(t.bgSurface, 0.92);
    ctx.fill();
    ctx.strokeStyle = alpha(t.stroke, 0.7);
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = t.label;
    ctx.fillText(opts.flaskLabel, lx + tw / 2, ly + th / 2 + 1);
  }

  // 7. Side callout labels for bands (de-collided vertically so close bands never overlap)
  const labeled = bandPositions.filter((bp) => bp.band.label).sort((a, b) => a.cy - b.cy);
  if (labeled.length) {
    const fSize = Math.max(18, Math.round(labelSize * 0.86));
    const pillH = fSize + 8;
    const minStep = pillH + 5;
    const pillYs = labeled.map((bp) => bp.cy);
    for (let i = 1; i < pillYs.length; i++) {
      if (pillYs[i] - pillYs[i - 1] < minStep) {
        pillYs[i] = pillYs[i - 1] + minStep;
      }
    }
    const labelX = colRight + 16;
    for (let i = 0; i < labeled.length; i++) {
      const { band, cy, col } = labeled[i];
      const py = pillYs[i];
      ctx.font = font(t, 700, fSize, true);
      const maxPillW = Math.max(40, x + w - labelX - 6);
      const pillW = Math.min(maxPillW, ctx.measureText(band.label).width + 16);

      // Leader tick from band edge to pill
      ctx.strokeStyle = darken(col, 0.25);
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(colRight + 2, cy);
      ctx.lineTo(labelX - 3, py);
      ctx.stroke();

      rr(ctx, labelX, py - pillH / 2 + 2, pillW, pillH, 8);
      ctx.fillStyle = darken(col, 0.35);
      ctx.fill();
      rr(ctx, labelX, py - pillH / 2, pillW, pillH, 8);
      ctx.fillStyle = col;
      ctx.fill();
      ctx.strokeStyle = darken(col, 0.3);
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = inkOn(t, col);
      ctx.fillText(band.label, labelX + pillW / 2, py + 1);
    }
  }

  // 8. Focus halo
  if (focusId && boxes[focusId]) {
    const fb = boxes[focusId];
    drawFocusHalo(ctx, t, fb.x, fb.y, fb.w, fb.h, 12);
  }

  ctx.restore();
  return {
    boxes,
    bandY(yFrac) {
      return packTopY + clamp01(yFrac) * packH;
    },
    tipPos: { x: colCx, y: tipY },
    flaskCenter: { x: flaskX + flaskW / 2, y: flaskY + flaskH / 2 },
  };
}
