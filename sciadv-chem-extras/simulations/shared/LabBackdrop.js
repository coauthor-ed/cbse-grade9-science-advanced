// LabBackdrop.js - Shared Quill indoor chemistry lab backdrop & quiet depth field.
// Tokens only (zero hex/rgb/rgba). Light = warm cream day lab, Dark = deep night lab.
import {
  mix, alpha, lighten, darken, luma, rr, mulberry32,
} from 'simulations/base/kit/SimLook.js';

const TAU = Math.PI * 2;

/** True when the active theme is light (day lab). */
export function isLightLab(t) {
  return luma(t.bgDeep) > 0.5;
}

/**
 * Shared CSS custom-property tokens for DOM scenes so they share the exact
 * same indoor lab bench & card palette without any hardcoded colours.
 */
export function labCssTokens() {
  return `
    --lab-wall: var(--sim-bg-deep);
    --lab-surface: var(--sim-bg-surface);
    --lab-raised: var(--sim-surface-raised);
    --lab-rim: var(--sim-stroke);
    --lab-ink: var(--sim-label);
    --lab-muted: var(--sim-label-muted);
    --lab-accent: var(--sim-accent);
    --lab-glass: var(--sim-glass);
    --lab-annot: var(--sim-annot);
  `;
}

/**
 * Consistent Quill focus halo drawn around an apparatus region when focusId matches.
 * Uses theme annot / gold tokens with a crisp rim and soft outer glow.
 */
export function drawFocusHalo(ctx, t, x, y, w, h, r = 14) {
  const light = isLightLab(t);
  const col = t.annot ?? t.gold ?? t.accent;
  ctx.save();
  rr(ctx, x - 5, y - 5, w + 10, h + 10, r + 4);
  ctx.fillStyle = alpha(col, light ? 0.14 : 0.18);
  ctx.fill();
  ctx.strokeStyle = alpha(col, light ? 0.85 : 0.92);
  ctx.lineWidth = 3.5;
  ctx.stroke();
  ctx.restore();
}

/**
 * Draw the shared indoor Quill chemistry lab backdrop.
 * opts: {
 *   mode: 'bench' | 'field',   // 'bench' = indoor lab wall + tabletop; 'field' = quiet depth field
 *   benchY: number,            // bench surface y (default 0.78 * h)
 *   cx, cy: number,            // light-pool centre for 'field' mode
 *   seed: number,              // deterministic grain / mote seed
 *   specks: number,            // soft background bokeh specks in 'field' mode
 *   tileGrid: boolean,         // subtle lab wall tile lines in 'bench' mode (default true)
 * }
 */
export function drawLabBackdrop(ctx, w, h, t, opts = {}) {
  const mode = opts.mode ?? 'bench';
  const light = isLightLab(t);
  const seed = opts.seed ?? 19;

  if (mode === 'field') {
    const cx = opts.cx ?? w * 0.5;
    const cy = opts.cy ?? h * 0.46;
    const radius = Math.hypot(w, h) * 0.68;

    ctx.save();
    const pool = light
      ? lighten(mix(t.bgDeep, t.bgSurface, 0.7), 0.15)
      : mix(mix(t.bgDeep, t.bgSurface, 0.78), t.glass, 0.1);
    const mid = light ? t.bgDeep : mix(t.bgDeep, t.bgSurface, 0.28);
    const edge = light ? mix(t.bgDeep, t.stroke, 0.14) : darken(t.bgDeep, 0.36);

    const grad = ctx.createRadialGradient(cx, cy, Math.min(w, h) * 0.06, cx, cy, radius);
    grad.addColorStop(0, pool);
    grad.addColorStop(0.46, mid);
    grad.addColorStop(1, edge);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle concentric depth rings + soft out-of-focus bokeh motes (quiet setting)
    const rnd = mulberry32(seed);
    const speckCount = opts.specks ?? 10;
    const moteTone = light ? mix(t.bgDeep, t.stroke, 0.24) : mix(t.bgSurface, t.glass, 0.25);
    for (let i = 0; i < speckCount; i++) {
      const ang = rnd() * TAU;
      const dist = 0.48 + rnd() * 0.46;
      const mx = cx + Math.cos(ang) * dist * w * 0.52;
      const my = cy + Math.sin(ang) * dist * h * 0.48;
      const mr = 14 + rnd() * rnd() * 34;
      const mg = ctx.createRadialGradient(mx, my, mr * 0.35, mx, my, mr);
      mg.addColorStop(0, alpha(moteTone, light ? 0.1 : 0.22));
      mg.addColorStop(1, alpha(moteTone, 0));
      ctx.fillStyle = mg;
      ctx.beginPath();
      ctx.arc(mx, my, mr, 0, TAU);
      ctx.fill();
    }

    // Fine quiet dust specks in dark mode
    if (!light) {
      ctx.fillStyle = alpha(t.label, 0.2);
      for (let i = 0; i < 18; i++) {
        const sx = rnd() * w;
        const sy = rnd() * h;
        const sr = 0.8 + rnd() * 0.9;
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, TAU);
        ctx.fill();
      }
    }
    ctx.restore();
    return { mode: 'field', cx, cy, w, h };
  }

  // Mode: 'bench' — indoor chemistry laboratory wall + chunky lab bench tabletop
  const benchY = opts.benchY ?? Math.round(h * 0.78);
  const benchTopH = Math.max(16, Math.round(h * 0.042));
  const apronH = Math.max(18, Math.round(h * 0.046));

  ctx.save();
  // 1. Indoor wall (warm cream day lab / deep night-lab slate)
  const wallTop = light
    ? mix(t.bgSurface, t.setWashTop ?? t.gold, 0.24)
    : mix(t.bgDeep, t.bgSurface, 0.42);
  const wallLow = light
    ? mix(t.bgDeep, t.setWashLow ?? t.gold, 0.22)
    : darken(t.bgDeep, 0.14);
  const wallGrad = ctx.createLinearGradient(0, 0, w * 0.35, benchY);
  wallGrad.addColorStop(0, wallTop);
  wallGrad.addColorStop(1, wallLow);
  ctx.fillStyle = wallGrad;
  ctx.fillRect(0, 0, w, benchY);

  // Soft top-left overhead indoor lamp wash
  const lampGrad = ctx.createRadialGradient(w * 0.16, h * 0.08, 12, w * 0.28, h * 0.25, Math.max(w, h) * 0.75);
  lampGrad.addColorStop(0, alpha(light ? t.bgSurface : t.glass, light ? 0.55 : 0.12));
  lampGrad.addColorStop(1, alpha(light ? t.bgSurface : t.glass, 0));
  ctx.fillStyle = lampGrad;
  ctx.fillRect(0, 0, w, benchY);

  // Subtle indoor lab backsplash tile lines (very low contrast, stays quiet)
  if (opts.tileGrid !== false) {
    const tileStep = 44;
    const dadoY = Math.max(24, benchY - 96);
    ctx.strokeStyle = alpha(t.stroke, light ? 0.1 : 0.12);
    ctx.lineWidth = 1.5;
    for (let gx = tileStep; gx < w; gx += tileStep) {
      ctx.beginPath();
      ctx.moveTo(gx, dadoY);
      ctx.lineTo(gx, benchY);
      ctx.stroke();
    }
    for (let gy = dadoY; gy < benchY; gy += 32) {
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.lineTo(w, gy);
      ctx.stroke();
    }
    // Subtle dado rail trim
    ctx.fillStyle = alpha(t.stroke, light ? 0.2 : 0.26);
    ctx.fillRect(0, dadoY - 2, w, 3);
  }

  // 2. Lab bench surface (warm timber-slate in light, dark slate-oak in night lab)
  const benchSurface = light
    ? mix(t.setParchment ?? t.gold, t.bgSurface, 0.38)
    : mix(t.bgSurface, t.stroke, 0.22);
  const benchLip = darken(benchSurface, light ? 0.22 : 0.3);
  const benchUnder = light
    ? darken(benchSurface, 0.34)
    : darken(t.bgDeep, 0.42);

  // Wall-meets-bench ambient shadow
  const seamGrad = ctx.createLinearGradient(0, benchY - 10, 0, benchY);
  seamGrad.addColorStop(0, alpha(darken(t.bgDeep, 0.5), 0));
  seamGrad.addColorStop(1, alpha(darken(t.bgDeep, 0.5), light ? 0.1 : 0.35));
  ctx.fillStyle = seamGrad;
  ctx.fillRect(0, benchY - 10, w, 10);

  // Bench top deck
  const deckH = Math.max(22, Math.round((h - benchY) * 0.48));
  const deckGrad = ctx.createLinearGradient(0, benchY, w, benchY + deckH);
  deckGrad.addColorStop(0, lighten(benchSurface, light ? 0.08 : 0.06));
  deckGrad.addColorStop(0.65, benchSurface);
  deckGrad.addColorStop(1, darken(benchSurface, 0.08));
  ctx.fillStyle = deckGrad;
  ctx.fillRect(0, benchY, w, deckH);

  // Subtle bench grain streaks
  const rnd = mulberry32(seed + 41);
  ctx.lineWidth = 1.5;
  ctx.lineCap = 'round';
  for (let i = 0; i < 8; i++) {
    const sx = rnd() * w * 0.82;
    const len = 60 + rnd() * 140;
    const sy = benchY + 5 + rnd() * Math.max(6, deckH - 10);
    ctx.strokeStyle = alpha(rnd() < 0.5 ? darken(benchSurface, 0.22) : lighten(benchSurface, 0.2), 0.22);
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(Math.min(w, sx + len), sy);
    ctx.stroke();
  }

  // Top edge specular highlight strip
  ctx.fillStyle = alpha(lighten(benchSurface, 0.42), light ? 0.7 : 0.28);
  ctx.fillRect(0, benchY, w, 2.5);

  // Chunky bevelled front lip
  const lipY = benchY + deckH;
  ctx.fillStyle = benchLip;
  ctx.fillRect(0, lipY, w, benchTopH);
  ctx.fillStyle = alpha(lighten(benchLip, 0.28), 0.45);
  ctx.fillRect(0, lipY, w, 2);
  ctx.fillStyle = alpha(darken(benchLip, 0.45), 0.55);
  ctx.fillRect(0, lipY + benchTopH - 2, w, 2.5);

  // Under-bench apron shadow filling to bottom of canvas
  const underY = lipY + benchTopH;
  if (underY < h) {
    ctx.fillStyle = benchUnder;
    ctx.fillRect(0, underY, w, h - underY);
    const apronGrad = ctx.createLinearGradient(0, underY, 0, underY + apronH);
    apronGrad.addColorStop(0, alpha(darken(t.bgDeep, 0.65), light ? 0.24 : 0.5));
    apronGrad.addColorStop(1, alpha(darken(t.bgDeep, 0.65), 0));
    ctx.fillStyle = apronGrad;
    ctx.fillRect(0, underY, w, apronH);
  }

  ctx.restore();
  return { mode: 'bench', benchY, deckBottom: lipY, wall: { x: 0, y: 0, w, h: benchY } };
}
