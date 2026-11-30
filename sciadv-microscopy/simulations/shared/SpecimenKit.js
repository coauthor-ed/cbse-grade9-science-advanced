// SpecimenKit.js - shared microscopy biological & slide specimens (Canvas 2D + SVG helpers).
// Every specimen uses OpticsKit TONES & SimLook color transforms: tokens only.
// Manual: W/CAST.md.
import {
  mix, alpha, lighten, darken, rr, ellipse, drawShadow, clamp, clamp01, lerp, mulberry32,
} from 'simulations/base/kit/SimLook.js';
import { TONES, quillFill, quillBody, quillDisc } from './OpticsKit.js';

const TAU = Math.PI * 2;
const D = Math.PI / 180;

// SVG CSS-variable relative colour helpers (zero #hex / rgb / rgba)
const SV = (n) => 'var(--sim-series-' + n + ')';
const dk = (col, k) => 'hsl(from ' + col + ' h s calc(l * ' + (1 - k) + '))';
const lt = (col, k) => 'hsl(from ' + col + ' h s calc(l + (100 - l) * ' + k + '))';
const al = (col, a) => 'hsl(from ' + col + ' h s l / ' + a + ')';

// ---------------------------------------------------------------- 1. Hooke's Cork Honeycomb (Fig 9.1 A)

/**
 * drawCorkHoneycomb(ctx, c, cx, cy, r, opts = {})
 * Hooke's hexagonal honeycomb cork cells (Fig 9.1 A), warm honey-ochre cell walls.
 * opts: { cellR = 17, mag = 1, seed = 9, clipCircle = true, alpha = 1 }
 */
export function drawCorkHoneycomb(ctx, c, cx, cy, r, opts = {}) {
  const T = TONES(c);
  const mag = clamp(opts.mag ?? 1, 0.4, 3);
  const cellR = (opts.cellR ?? 17) * mag;
  const rnd = mulberry32(opts.seed ?? 9);
  const wallCol = T.specimenWarm;
  const cavityCol = darken(wallCol, T.day ? 0.48 : 0.62);

  ctx.save();
  ctx.globalAlpha *= opts.alpha ?? 1;
  if (opts.clipCircle !== false) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, TAU);
    ctx.clip();
  }

  // Warm ochre cork matrix base
  ctx.fillStyle = wallCol;
  ctx.fillRect(cx - r - 4, cy - r - 4, r * 2 + 8, r * 2 + 8);

  const dx = cellR * 1.62;
  const dy = cellR * 1.42;
  const cols = Math.ceil((r * 2.4) / dx);
  const rows = Math.ceil((r * 2.4) / dy);

  for (let row = -rows; row <= rows; row++) {
    for (let col = -cols; col <= cols; col++) {
      const ox = (row & 1) ? dx * 0.5 : 0;
      const jx = (rnd() - 0.5) * cellR * 0.14;
      const jy = (rnd() - 0.5) * cellR * 0.14;
      const px = cx + col * dx + ox + jx;
      const py = cy + row * dy + jy;
      if (Math.hypot(px - cx, py - cy) > r + cellR) continue;

      const rad = cellR * (0.72 + rnd() * 0.08);
      const pts = [];
      for (let k = 0; k < 6; k++) {
        const ang = (k * 60 + 30) * D + (rnd() - 0.5) * 0.08;
        const rr2 = rad * (0.92 + rnd() * 0.14);
        pts.push([px + Math.cos(ang) * rr2, py + Math.sin(ang) * rr2]);
      }

      // Hollow shadowed chamber cavity
      ctx.beginPath();
      pts.forEach(([vx, vy], i) => (i ? ctx.lineTo(vx, vy) : ctx.moveTo(vx, vy)));
      ctx.closePath();
      ctx.fillStyle = cavityCol;
      ctx.fill();

      // Subtle inner rim highlight (top-left bevel of cork wall)
      ctx.save();
      ctx.clip();
      ctx.translate(2.4, 2.4);
      ctx.strokeStyle = alpha(darken(cavityCol, 0.45), 0.7);
      ctx.lineWidth = Math.max(2.5, cellR * 0.18);
      ctx.stroke();
      ctx.restore();

      // Thick cellulose box wall rim
      ctx.strokeStyle = lighten(wallCol, 0.24);
      ctx.lineWidth = Math.max(2.2, cellR * 0.15);
      ctx.lineJoin = 'round';
      ctx.stroke();
    }
  }
  ctx.restore();
}

/** Token-pure SVG thumbnail of Hooke's cork honeycomb for DOM cards. */
export function corkHoneycombSvg(opts = {}) {
  const size = opts.size ?? 120;
  const wall = 'color-mix(in srgb, ' + SV(2) + ' 58%, ' + SV(8) + ')';
  const cav = dk(wall, 0.52);
  const hexes = [];
  const R = 14;
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 5; col++) {
      const cx = 14 + col * 24 + (row % 2 ? 12 : 0);
      const cy = 14 + row * 21;
      const pts = [];
      for (let k = 0; k < 6; k++) {
        const a = (k * 60 + 30) * D;
        pts.push((cx + Math.cos(a) * R * 0.78).toFixed(1) + ',' + (cy + Math.sin(a) * R * 0.78).toFixed(1));
      }
      hexes.push(`<polygon points="${pts.join(' ')}" style="fill:${cav};stroke:${lt(wall, 0.22)};stroke-width:2.5;stroke-linejoin:round"/>`);
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="${size}" height="${size}" role="img" aria-label="Hexagonal cork cells">`
    + `<defs><clipPath id="ck-c"><circle cx="60" cy="60" r="56"/></clipPath></defs>`
    + `<g clip-path="url(#ck-c)"><rect width="120" height="120" style="fill:${wall}"/>${hexes.join('')}</g>`
    + `<circle cx="60" cy="60" r="56" style="fill:none;stroke:${dk(wall, 0.45)};stroke-width:3"/>`
    + `</svg>`;
}

// ---------------------------------------------------------------- 2. Cheek Cell (Brightfield / Stain / Phase / Fluorescence)

function cheekOutlinePath(ctx, cx, cy, rx, ry, rot = 0) {
  ctx.beginPath();
  const steps = 16;
  const lobes = [1.0, 0.94, 1.04, 0.96, 0.9, 1.03, 1.06, 0.95, 0.91, 1.02, 1.05, 0.94, 0.92, 1.04, 0.97, 0.95];
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * TAU;
    const rad = lobes[i % steps];
    const lx = Math.cos(t) * rx * rad;
    const ly = Math.sin(t) * ry * rad;
    const wx = cx + lx * Math.cos(rot) - ly * Math.sin(rot);
    const wy = cy + lx * Math.sin(rot) + ly * Math.cos(rot);
    if (i === 0) ctx.moveTo(wx, wy);
    else {
      const prevT = ((i - 0.5) / steps) * TAU;
      const pRad = (lobes[(i - 1) % steps] + rad) * 0.52;
      const px = Math.cos(prevT) * rx * pRad;
      const py = Math.sin(prevT) * ry * pRad;
      ctx.quadraticCurveTo(
        cx + px * Math.cos(rot) - py * Math.sin(rot),
        cy + px * Math.sin(rot) + py * Math.cos(rot),
        wx, wy
      );
    }
  }
  ctx.closePath();
}

/** Returns the proper optical field background colour for a given cheek-cell imaging mode & lamp level. */
export function cheekFieldBg(c, mode = 'bright', lamp = 1) {
  const T = TONES(c);
  if (mode === 'fluor') return darken(T.vacuum, 0.35);
  if (mode === 'phase') {
    return T.day ? mix(c.bgSurface, c.waste, 0.16) : lighten(mix(c.waste, c.bgSurface, 0.25), 0.56);
  }
  const brightBase = T.day ? lighten(c.bgSurface, 0.52) : lighten(c.waste, 0.72);
  const lam = clamp(lamp, 0.25, 1.7);
  if (lam >= 1) return lighten(brightBase, (lam - 1) * 0.72);
  return darken(brightBase, (1 - lam) * 0.45);
}

/**
 * drawCheekCell(ctx, c, cx, cy, r, opts = {})
 * Renders a realistic cluster (or single hero) of epithelial cheek cells in 4 optical modes.
 * - 'bright': GENUINELY FAINT translucent cell nearly matched to field; raising `lamp` washes out BOTH cell & field!
 * - 'stain': crisp methylene-blue nucleus + pale blue cytoplasm.
 * - 'phase': grey-neutral field with distinctive bright outer + dark inner phase-contrast halo (no artificial dye).
 * - 'fluor': jet-dark field with glowing emerald/cyan tagged nucleus & filaments only.
 * opts: { mode = 'bright'|'stain'|'phase'|'fluor', fromMode, blend = 1, lamp = 1, mag = 1, cluster = true, drawField = false }
 */
export function drawCheekCell(ctx, c, cx, cy, r, opts = {}) {
  const T = TONES(c);
  const mode = opts.mode ?? 'bright';
  const fromMode = opts.fromMode ?? null;
  const blend = clamp01(opts.blend ?? 1);
  const lamp = clamp(opts.lamp ?? 1, 0.25, 1.7);
  const mag = clamp(opts.mag ?? 1, 0.55, 2.6);
  const cluster = opts.cluster !== false;

  const paintMode = (m, a) => {
    if (a <= 0.005) return;
    ctx.save();
    ctx.globalAlpha *= a;

    const fieldBg = cheekFieldBg(c, m, lamp);
    if (opts.drawField) {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, TAU);
      ctx.fillStyle = fieldBg;
      ctx.fill();
    }

    const cells = cluster
      ? [
          { ox: -0.26 * r * mag, oy: -0.18 * r * mag, rx: 0.34 * r * mag, ry: 0.25 * r * mag, rot: -0.3 },
          { ox: 0.26 * r * mag, oy: 0.22 * r * mag, rx: 0.31 * r * mag, ry: 0.24 * r * mag, rot: 0.42 },
          { ox: 0.02 * r * mag, oy: 0.01 * r * mag, rx: 0.4 * r * mag, ry: 0.3 * r * mag, rot: 0.14 },
        ]
      : [{ ox: 0, oy: 0, rx: 0.48 * r * mag, ry: 0.35 * r * mag, rot: 0.12 }];

    const rnd = mulberry32(42);
    for (const cell of cells) {
      const x = cx + cell.ox;
      const y = cy + cell.oy;
      const nucX = x + cell.rx * 0.12;
      const nucY = y - cell.ry * 0.06;
      const nucR = Math.min(cell.rx, cell.ry) * 0.27;

      if (m === 'bright') {
        // Genuinely faint translucent cell! Brightening lamp washes out contrast even further.
        const wash = clamp(1 - (lamp - 1) * 0.42, 0.45, 1.05);
        const faintInk = darken(fieldBg, 0.22);
        cheekOutlinePath(ctx, x, y, cell.rx, cell.ry, cell.rot);
        ctx.fillStyle = alpha(faintInk, 0.045 * wash);
        ctx.fill();
        ctx.strokeStyle = alpha(faintInk, 0.18 * wash);
        ctx.lineWidth = Math.max(1.4, 1.8 * Math.sqrt(mag));
        ctx.stroke();

        // Barely visible translucent nucleus
        ctx.beginPath();
        ellipse(ctx, nucX, nucY, nucR * 1.12, nucR * 0.88);
        ctx.fillStyle = alpha(faintInk, 0.08 * wash);
        ctx.fill();
        ctx.strokeStyle = alpha(faintInk, 0.15 * wash);
        ctx.lineWidth = 1.2;
        ctx.stroke();
      } else if (m === 'stain') {
        // Methylene-blue stain: pale blue cytoplasm + crisp dark-cobalt nucleus
        cheekOutlinePath(ctx, x, y, cell.rx, cell.ry, cell.rot);
        ctx.fillStyle = alpha(T.stainBlue, 0.24);
        ctx.fill();
        ctx.strokeStyle = darken(T.stainBlue, 0.22);
        ctx.lineWidth = 2.4;
        ctx.stroke();

        // Subtle stained cytoplasmic granules
        ctx.fillStyle = alpha(T.stainBlue, 0.35);
        for (let i = 0; i < 8; i++) {
          const gx = x + (rnd() - 0.5) * cell.rx * 1.1;
          const gy = y + (rnd() - 0.5) * cell.ry * 1.0;
          ctx.beginPath();
          ctx.arc(gx, gy, Math.max(1.6, nucR * 0.14), 0, TAU);
          ctx.fill();
        }
        // Crisp deeply stained nucleus
        quillDisc(ctx, nucX, nucY, nucR, T.stainBlue, { shade: 0.22, rim: 0.45, lw: 2 });
        ctx.beginPath();
        ctx.arc(nucX - nucR * 0.18, nucY - nucR * 0.1, nucR * 0.25, 0, TAU);
        ctx.fillStyle = darken(T.stainBlue, 0.52);
        ctx.fill();
      } else if (m === 'phase') {
        // Phase contrast: bright outer optical halo + crisp dark inner boundary on neutral field
        const darkPhase = darken(c.waste, 0.52);
        const brightHalo = lighten(fieldBg, 0.85);
        cheekOutlinePath(ctx, x, y, cell.rx, cell.ry, cell.rot);
        ctx.strokeStyle = alpha(brightHalo, 0.92);
        ctx.lineWidth = 7.5;
        ctx.stroke();

        ctx.fillStyle = alpha(darkPhase, 0.14);
        ctx.fill();
        ctx.strokeStyle = alpha(darkPhase, 0.84);
        ctx.lineWidth = 2.6;
        ctx.stroke();

        // Phase-shifted organelles with tiny bright rings
        for (let i = 0; i < 6; i++) {
          const ox = x + (rnd() - 0.5) * cell.rx * 1.05;
          const oy = y + (rnd() - 0.5) * cell.ry * 0.95;
          ctx.beginPath();
          ctx.arc(ox, oy, Math.max(2.2, nucR * 0.2), 0, TAU);
          ctx.fillStyle = alpha(darkPhase, 0.55);
          ctx.fill();
          ctx.strokeStyle = alpha(brightHalo, 0.75);
          ctx.lineWidth = 1.6;
          ctx.stroke();
        }
        // Crisp phase-ringed nucleus (live, unstained!)
        ctx.beginPath();
        ellipse(ctx, nucX, nucY, nucR * 1.1, nucR * 0.9);
        ctx.strokeStyle = alpha(brightHalo, 0.95);
        ctx.lineWidth = 5;
        ctx.stroke();
        ctx.fillStyle = alpha(darkPhase, 0.34);
        ctx.fill();
        ctx.strokeStyle = alpha(darkPhase, 0.88);
        ctx.lineWidth = 2.2;
        ctx.stroke();
      } else if (m === 'fluor') {
        // Fluorescence: only dyed structures glow brightly against jet-dark background
        // Ultra-faint outer membrane whisper
        cheekOutlinePath(ctx, x, y, cell.rx, cell.ry, cell.rot);
        ctx.strokeStyle = alpha(T.fluorGlow, 0.22);
        ctx.lineWidth = 1.6;
        ctx.stroke();

        // Glowing tagged cytoskeleton filaments
        ctx.strokeStyle = alpha(T.fluorGlow, 0.55);
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(x - cell.rx * 0.6, y + cell.ry * 0.2);
        ctx.quadraticCurveTo(nucX, nucY, x + cell.rx * 0.62, y - cell.ry * 0.15);
        ctx.moveTo(x - cell.rx * 0.4, y - cell.ry * 0.35);
        ctx.quadraticCurveTo(nucX, nucY + 4, x + cell.rx * 0.35, y + cell.ry * 0.42);
        ctx.stroke();

        // Vibrant glowing fluorescent nucleus
        const glowG = ctx.createRadialGradient(nucX, nucY, nucR * 0.15, nucX, nucY, nucR * 2.1);
        glowG.addColorStop(0, alpha(T.fluorHi, 0.95));
        glowG.addColorStop(0.45, alpha(T.fluorGlow, 0.55));
        glowG.addColorStop(1, alpha(T.fluorGlow, 0));
        ctx.fillStyle = glowG;
        ctx.beginPath();
        ctx.arc(nucX, nucY, nucR * 2.1, 0, TAU);
        ctx.fill();

        ctx.beginPath();
        ellipse(ctx, nucX, nucY, nucR * 1.08, nucR * 0.88);
        ctx.fillStyle = lighten(T.fluorHi, 0.28);
        ctx.fill();
      }
    }
    ctx.restore();
  };

  if (fromMode && blend < 0.999) {
    paintMode(fromMode, 1 - blend);
    paintMode(mode, blend);
  } else {
    paintMode(mode, 1);
  }
}

/** Token-pure SVG cheek cell card for DOM scenes (mode: bright|stain|phase|fluor). */
export function cheekCellSvg(opts = {}) {
  const mode = opts.mode ?? 'bright';
  const size = opts.size ?? 120;
  const bg = mode === 'fluor'
    ? dk('var(--sim-waste)', 0.78)
    : mode === 'phase'
      ? lt('var(--sim-waste)', 0.58)
      : lt('var(--sim-waste)', 0.76);
  const stain = 'color-mix(in srgb, ' + SV(1) + ' 78%, ' + SV(5) + ')';
  const phaseDark = dk('var(--sim-waste)', 0.48);
  const cellPath = 'M28 56 Q34 28 62 30 Q92 32 94 58 Q90 88 60 88 Q30 86 28 56 Z';

  let inner = '';
  if (mode === 'bright') {
    const fInk = dk(bg, 0.22);
    inner = `<path d="${cellPath}" style="fill:${al(fInk, 0.05)};stroke:${al(fInk, 0.2)};stroke-width:1.8"/>`
      + `<ellipse cx="64" cy="57" rx="11" ry="9" style="fill:${al(fInk, 0.09)};stroke:${al(fInk, 0.16)};stroke-width:1.2"/>`;
  } else if (mode === 'stain') {
    inner = `<path d="${cellPath}" style="fill:${al(stain, 0.24)};stroke:${dk(stain, 0.22)};stroke-width:2.4"/>`
      + `<ellipse cx="64" cy="57" rx="11" ry="9" style="fill:${stain};stroke:${dk(stain, 0.45)};stroke-width:2"/>`;
  } else if (mode === 'phase') {
    inner = `<path d="${cellPath}" style="fill:none;stroke:${lt(bg, 0.85)};stroke-width:7"/>`
      + `<path d="${cellPath}" style="fill:${al(phaseDark, 0.14)};stroke:${phaseDark};stroke-width:2.4"/>`
      + `<ellipse cx="64" cy="57" rx="11" ry="9" style="fill:${al(phaseDark, 0.35)};stroke:${lt(bg, 0.85)};stroke-width:4"/>`
      + `<ellipse cx="64" cy="57" rx="11" ry="9" style="fill:none;stroke:${phaseDark};stroke-width:2"/>`;
  } else {
    inner = `<path d="${cellPath}" style="fill:none;stroke:${al(SV(3), 0.24)};stroke-width:1.5"/>`
      + `<ellipse cx="64" cy="57" rx="12" ry="10" style="fill:${lt(SV(7), 0.25)};filter:drop-shadow(0 0 8px ${SV(3)})"/>`;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="${size}" height="${size}" role="img" aria-label="Cheek cell in ${mode} mode">`
    + `<circle cx="60" cy="60" r="56" style="fill:${bg};stroke:${dk('var(--sim-waste)', 0.4)};stroke-width:3"/>`
    + inner
    + `</svg>`;
}

// ---------------------------------------------------------------- 3. Live Pond Protozoa (Swimming Protists)

/**
 * drawPondProtozoa(ctx, c, cx, cy, r, opts = {})
 * Translucent single-celled pond protists swimming smoothly with fluttering cilia.
 * opts: { t = 0, contrast = 0.16 (0..1; low = faint brightfield, high = phase-contrast), mode = 'bright'|'phase' }
 */
export function drawPondProtozoa(ctx, c, cx, cy, r, opts = {}) {
  const T = TONES(c);
  const t = opts.t ?? 0;
  const mode = opts.mode ?? 'bright';
  const contrast = clamp01(opts.contrast ?? (mode === 'phase' ? 0.85 : 0.18));
  const ink = darken(c.waste, T.day ? 0.45 : 0.3);
  const halo = lighten(c.bgSurface, 0.88);

  const swimmers = [
    { ax: -0.32, ay: -0.18, len: 0.32, wid: 0.13, spd: 0.65, ph: 0.2, ang: 0.35 },
    { ax: 0.24, ay: 0.14, len: 0.28, wid: 0.11, spd: 0.8, ph: 2.1, ang: -2.4 },
    { ax: -0.12, ay: 0.34, len: 0.24, wid: 0.1, spd: 0.55, ph: 4.0, ang: -0.5 },
  ];

  ctx.save();
  for (const sw of swimmers) {
    const px = cx + (sw.ax + Math.sin(t * sw.spd + sw.ph) * 0.14) * r;
    const py = cy + (sw.ay + Math.cos(t * sw.spd * 0.85 + sw.ph) * 0.12) * r;
    const heading = sw.ang + Math.sin(t * sw.spd * 0.9 + sw.ph) * 0.28;
    const rx = sw.len * r;
    const ry = sw.wid * r;

    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(heading);

    // Subtle fluttering cilia fringe
    const ciliaA = lerp(0.14, 0.65, contrast);
    ctx.strokeStyle = alpha(ink, ciliaA);
    ctx.lineWidth = 1.2;
    for (let k = 0; k < 18; k++) {
      const th = (k / 18) * TAU;
      const bx = Math.cos(th) * rx;
      const by = Math.sin(th) * ry;
      const flutter = Math.sin(t * 7 + k * 1.1) * 2.2;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(bx + Math.cos(th) * 5 + flutter * 0.4, by + Math.sin(th) * 5 + flutter);
      ctx.stroke();
    }

    // Phase-contrast halo when contrast is high or phase mode
    if (mode === 'phase' || contrast > 0.55) {
      ctx.beginPath();
      ellipse(ctx, 0, 0, rx, ry);
      ctx.strokeStyle = alpha(halo, (contrast - 0.35) * 1.3);
      ctx.lineWidth = 5.5;
      ctx.stroke();
    }

    // Translucent protist body
    ctx.beginPath();
    ellipse(ctx, 0, 0, rx, ry);
    ctx.fillStyle = alpha(ink, lerp(0.05, 0.22, contrast));
    ctx.fill();
    ctx.strokeStyle = alpha(ink, lerp(0.22, 0.86, contrast));
    ctx.lineWidth = lerp(1.5, 2.4, contrast);
    ctx.stroke();

    // Two internal vacuoles
    ctx.fillStyle = alpha(ink, lerp(0.08, 0.42, contrast));
    ctx.beginPath(); ctx.arc(-rx * 0.32, 0, ry * 0.34, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(rx * 0.28, ry * 0.12, ry * 0.26, 0, TAU); ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

// ---------------------------------------------------------------- 4. Paramecium in 4 Views (Fig 9.7)

/**
 * drawParamecium(ctx, c, cx, cy, size, opts = {})
 * Distinct views matching Fig 9.7:
 * - 'light': faint translucent oval protist
 * - 'tem': flat 2D ultrathin cut-section showing dense interior granules, macronucleus, vacuoles, pellicle
 * - 'sem': 3D sculpted slipper exterior with recessed oral groove & spiral cilia relief
 * - 'sketch': clean colour anatomical diagram (macronucleus, contractile vacuoles, oral groove, food vacuoles)
 * opts: { view = 'light'|'tem'|'sem'|'sketch', t = 0, angle = -0.25 }
 */
export function drawParamecium(ctx, c, cx, cy, size = 120, opts = {}) {
  const T = TONES(c);
  const view = opts.view ?? 'sketch';
  const t = opts.t ?? 0;
  const rx = size * 0.52;
  const ry = size * 0.23;

  const slipperPath = (g) => {
    g.beginPath();
    g.moveTo(-rx, 0);
    g.bezierCurveTo(-rx, -ry * 1.05, -rx * 0.2, -ry * 1.1, rx * 0.4, -ry * 0.96);
    g.bezierCurveTo(rx * 0.92, -ry * 0.84, rx * 1.04, -ry * 0.25, rx, 0);
    g.bezierCurveTo(rx * 0.96, ry * 0.45, rx * 0.48, ry * 0.95, rx * 0.08, ry * 0.92);
    // Oral groove indentation along lower-front margin
    g.quadraticCurveTo(-rx * 0.12, ry * 0.48, -rx * 0.34, ry * 0.92);
    g.bezierCurveTo(-rx * 0.78, ry * 1.02, -rx, ry * 0.65, -rx, 0);
    g.closePath();
  };

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(opts.angle ?? -0.22);

  if (view === 'light') {
    const col = mix(c.waste, T.specimenWarm, 0.32);
    slipperPath(ctx);
    ctx.fillStyle = alpha(col, 0.18);
    ctx.fill();
    ctx.strokeStyle = alpha(darken(col, 0.25), 0.38);
    ctx.lineWidth = 2;
    ctx.stroke();
    // Faint internal shadow smudges
    ctx.fillStyle = alpha(col, 0.16);
    ellipse(ctx, -rx * 0.12, -ry * 0.08, rx * 0.16, ry * 0.28); ctx.fill();
    ctx.beginPath(); ctx.arc(rx * 0.42, 0, ry * 0.22, 0, TAU); ctx.fill();
  } else if (view === 'tem') {
    // Flat 2D ultrathin cut-section (monochrome slate with high-detail interior ultrastructure)
    const sliceFill = T.day ? lighten(c.waste, 0.35) : mix(c.bgSurface, c.labelMuted, 0.36);
    const darkInk = darken(c.waste, 0.58);
    const paleVac = lighten(sliceFill, 0.45);

    slipperPath(ctx);
    ctx.fillStyle = sliceFill;
    ctx.fill();
    ctx.save();
    slipperPath(ctx);
    ctx.clip();
    // Dense cytoplasmic granules (seeded deterministic)
    const rnd = mulberry32(97);
    for (let i = 0; i < 95; i++) {
      const gx = (rnd() - 0.5) * rx * 1.85;
      const gy = (rnd() - 0.5) * ry * 1.85;
      ctx.fillStyle = alpha(darkInk, 0.25 + rnd() * 0.45);
      ctx.beginPath();
      ctx.arc(gx, gy, 1.2 + rnd() * 2.2, 0, TAU);
      ctx.fill();
    }
    // Sectioned dense macronucleus
    ctx.fillStyle = darken(darkInk, 0.1);
    ellipse(ctx, -rx * 0.08, -ry * 0.15, rx * 0.18, ry * 0.36);
    ctx.fill();
    // Pale circular food vacuoles with dark membranes
    for (const [vx, vy, vr] of [[-0.45, 0.1, 0.24], [0.35, -0.14, 0.28], [0.14, 0.34, 0.22], [0.56, 0.16, 0.18]]) {
      ctx.beginPath();
      ctx.arc(rx * vx, ry * vy, ry * vr, 0, TAU);
      ctx.fillStyle = paleVac;
      ctx.fill();
      ctx.strokeStyle = darkInk;
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
    ctx.restore();
    // Crisp dark pellicle cut edge + sectioned cilia stubs
    slipperPath(ctx);
    ctx.strokeStyle = darkInk;
    ctx.lineWidth = 3;
    ctx.stroke();
  } else if (view === 'sem') {
    // 3D shaded monochrome exterior with deep oral groove & dense spiral cilia relief
    const base = mix(c.waste, c.labelMuted, 0.35);
    const hi = lighten(base, 0.55);
    const sh = darken(base, 0.52);

    // Dense surface cilia halo around outer contour
    ctx.strokeStyle = alpha(hi, 0.78);
    ctx.lineWidth = 1.7;
    for (let k = 0; k < 44; k++) {
      const a = (k / 44) * TAU;
      const px = Math.cos(a) * rx * 0.96;
      const py = Math.sin(a) * ry * 0.94;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px + Math.cos(a) * 6.5, py + Math.sin(a) * 6.5);
      ctx.stroke();
    }

    // 3D cylindrical shaded slipper body
    slipperPath(ctx);
    const g3d = ctx.createLinearGradient(0, -ry, 0, ry);
    g3d.addColorStop(0, hi);
    g3d.addColorStop(0.45, base);
    g3d.addColorStop(1, sh);
    ctx.fillStyle = g3d;
    ctx.fill();

    ctx.save();
    slipperPath(ctx);
    ctx.clip();
    // Spiral rows of surface cilia ridges sweeping diagonally across 3D body
    for (let sx = -rx * 0.9; sx <= rx * 0.95; sx += size * 0.085) {
      ctx.beginPath();
      ctx.moveTo(sx - 6, -ry);
      ctx.quadraticCurveTo(sx + 8, 0, sx - 2, ry);
      ctx.strokeStyle = alpha(hi, 0.5);
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(sx - 4, -ry);
      ctx.quadraticCurveTo(sx + 10, 0, sx, ry);
      ctx.strokeStyle = alpha(sh, 0.42);
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
    // Deep recessed 3D oral groove depression
    ctx.beginPath();
    ellipse(ctx, -rx * 0.14, ry * 0.36, rx * 0.24, ry * 0.3);
    ctx.fillStyle = alpha(sh, 0.72);
    ctx.fill();
    ctx.strokeStyle = alpha(hi, 0.55);
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.restore();

    slipperPath(ctx);
    ctx.strokeStyle = darken(sh, 0.25);
    ctx.lineWidth = 2.2;
    ctx.stroke();
  } else {
    // 'sketch': clean anatomical diagram matching Fig 9.7 D
    const bodyCol = alpha(mix(T.glass, c.s7, 0.35), 0.72);
    // Outer cilia fringe
    ctx.strokeStyle = darken(T.glassRim, 0.15);
    ctx.lineWidth = 1.5;
    for (let k = 0; k < 36; k++) {
      const a = (k / 36) * TAU;
      const sway = Math.sin(t * 5 + k) * 1.4;
      const px = Math.cos(a) * rx * 0.96;
      const py = Math.sin(a) * ry * 0.94;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px + Math.cos(a) * 6 + sway, py + Math.sin(a) * 6);
      ctx.stroke();
    }
    quillFill(ctx, slipperPath, bodyCol, 2.4, { bounds: { x: -rx, y: -ry, w: rx * 2, h: ry * 2 }, shade: 0.14 });

    // Oral groove & gullet funnel
    ctx.beginPath();
    ctx.moveTo(-rx * 0.28, ry * 0.85);
    ctx.quadraticCurveTo(-rx * 0.08, ry * 0.22, rx * 0.08, ry * 0.32);
    ctx.strokeStyle = darken(c.s3, 0.25);
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.stroke();

    // Star-shaped anterior & posterior contractile vacuoles
    const drawStarVac = (vx, vy) => {
      ctx.strokeStyle = darken(c.s3, 0.2);
      ctx.lineWidth = 1.6;
      for (let k = 0; k < 6; k++) {
        const a = (k * 60) * D;
        ctx.beginPath();
        ctx.moveTo(vx, vy);
        ctx.lineTo(vx + Math.cos(a) * ry * 0.38, vy + Math.sin(a) * ry * 0.38);
        ctx.stroke();
      }
      quillDisc(ctx, vx, vy, ry * 0.16, c.s3, { lw: 1.4 });
    };
    drawStarVac(-rx * 0.56, -ry * 0.1);
    drawStarVac(rx * 0.58, -ry * 0.04);

    // Kidney-shaped macronucleus + tiny micronucleus
    quillFill(ctx, (g) => ellipse(g, -rx * 0.06, -ry * 0.2, rx * 0.16, ry * 0.32), T.rbc, 1.8, {
      bounds: { x: -rx * 0.22, y: -ry * 0.52, w: rx * 0.32, h: ry * 0.64 },
    });
    quillDisc(ctx, rx * 0.11, -ry * 0.1, ry * 0.13, darken(T.rbc, 0.18), { lw: 1.3 });

    // Blue food vacuoles
    for (const [fx, fy] of [[0.26, 0.24], [0.42, 0.12], [-0.34, 0.25]]) {
      quillDisc(ctx, rx * fx, ry * fy, ry * 0.15, c.s1, { lw: 1.4 });
    }
  }
  ctx.restore();
}

/** Token-pure SVG Paramecium icon/card for DOM scenes (view: light|tem|sem|sketch). */
export function parameciumSvg(opts = {}) {
  const view = opts.view ?? 'sketch';
  const size = opts.size ?? 120;
  const path = 'M16 60 C16 34 48 32 76 36 C100 39 106 54 104 60 C102 72 80 86 62 84 Q52 72 42 84 C24 87 16 78 16 60 Z';
  let body = '';
  if (view === 'light') {
    const col = 'color-mix(in srgb, var(--sim-waste) 65%, ' + SV(2) + ')';
    body = `<path d="${path}" style="fill:${al(col, 0.18)};stroke:${al(dk(col, 0.25), 0.42)};stroke-width:2"/>`;
  } else if (view === 'tem') {
    const sl = lt('var(--sim-waste)', 0.3);
    const dkI = dk('var(--sim-waste)', 0.55);
    body = `<path d="${path}" style="fill:${sl};stroke:${dkI};stroke-width:3"/>`
      + `<ellipse cx="56" cy="56" rx="10" ry="8" style="fill:${dkI}"/>`
      + `<circle cx="38" cy="64" r="6" style="fill:${lt(sl, 0.45)};stroke:${dkI};stroke-width:1.6"/>`
      + `<circle cx="78" cy="56" r="7" style="fill:${lt(sl, 0.45)};stroke:${dkI};stroke-width:1.6"/>`;
  } else if (view === 'sem') {
    const base = 'color-mix(in srgb, var(--sim-waste) 60%, var(--sim-label-muted))';
    body = `<path d="${path}" style="fill:${base};stroke:${dk(base, 0.55)};stroke-width:2.5"/>`
      + `<path d="M32 39 Q40 60 34 82 M48 36 Q56 60 50 83 M64 36 Q72 60 66 83 M80 38 Q88 60 82 78" style="fill:none;stroke:${lt(base, 0.52)};stroke-width:2.4;stroke-linecap:round;opacity:0.7"/>`
      + `<ellipse cx="54" cy="69" rx="11" ry="6" style="fill:${dk(base, 0.5)}"/>`;
  } else {
    body = `<path d="${path}" style="fill:${al('var(--sim-glass)', 0.65)};stroke:${dk('var(--sim-glass)', 0.35)};stroke-width:2.4"/>`
      + `<ellipse cx="56" cy="55" rx="9" ry="7" style="fill:color-mix(in srgb, ${SV(6)} 65%, ${SV(8)});stroke:${dk(SV(6), 0.4)};stroke-width:1.6"/>`
      + `<circle cx="34" cy="58" r="5" style="fill:${SV(3)}"/>`
      + `<circle cx="84" cy="58" r="5" style="fill:${SV(3)}"/>`
      + `<circle cx="70" cy="68" r="4" style="fill:${SV(1)}"/>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="${size}" height="${size}" role="img" aria-label="Paramecium ${view} view">${body}</svg>`;
}

// ---------------------------------------------------------------- 5. Bevelled Glass Slide (Water vs Permanent Mount)

/**
 * drawGlassSlide(ctx, c, x, y, w, h, opts = {})
 * Translucent bevelled optical glass slide + square coverslip + specimen drop.
 * Animates water drying, crystals, air bubbles, and shrivelling over months 0..6 for mount='water';
 * stays sealed and clear for mount='permanent'.
 * opts: { mount = 'water'|'permanent', months = 0, progress = 1, bubbles = false }
 */
export function drawGlassSlide(ctx, c, x, y, w = 220, h = 76, opts = {}) {
  const T = TONES(c);
  const mount = opts.mount ?? 'water';
  const months = clamp(opts.months ?? 0, 0, 6);
  const dry = mount === 'water' ? clamp01(months / 3.2) : 0; // dries rapidly well before 6 months
  const cx = x + w / 2;
  const cy = y + h / 2;

  ctx.save();
  // Soft shadow under glass slide
  drawShadow(ctx, c, cx, y + h + 4, w * 0.48, 6, 0.45);

  // Translucent optical glass slide slab (never opaque blue!)
  rr(ctx, x, y, w, h, 5);
  ctx.fillStyle = alpha(T.glass, T.day ? 0.24 : 0.18);
  ctx.fill();

  // Frosted white label patch on left end of slide
  rr(ctx, x + 6, y + 6, Math.min(44, w * 0.2), h - 12, 3);
  ctx.fillStyle = alpha(lighten(c.bgSurface, 0.5), T.day ? 0.8 : 0.45);
  ctx.fill();
  ctx.strokeStyle = alpha(T.glassRim, 0.45);
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Diagonal bevel specular sheen across glass
  ctx.save();
  rr(ctx, x, y, w, h, 5);
  ctx.clip();
  ctx.fillStyle = alpha(lighten(T.glass, 0.85), 0.36);
  ctx.beginPath();
  ctx.moveTo(x + w * 0.18, y);
  ctx.lineTo(x + w * 0.3, y);
  ctx.lineTo(x + w * 0.18, y + h);
  ctx.lineTo(x + w * 0.06, y + h);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Outer bevel glass rim (double edge gives glass thickness)
  rr(ctx, x, y + 2.5, w, h, 5);
  ctx.strokeStyle = alpha(T.glassRim, 0.55);
  ctx.lineWidth = 2;
  ctx.stroke();
  rr(ctx, x, y, w, h, 5);
  ctx.strokeStyle = T.glassRim;
  ctx.lineWidth = 2.2;
  ctx.stroke();

  // Central specimen & mount medium under square coverslip
  const covS = Math.min(h * 0.78, w * 0.32);
  const covX = cx - covS / 2 + 8;
  const covY = cy - covS / 2;
  const specX = covX + covS / 2;
  const specY = covY + covS / 2;

  if (mount === 'permanent') {
    // Warm golden Canada balsam / DPX sealed rim under coverslip
    rr(ctx, covX - 2, covY - 2, covS + 4, covS + 4, 4);
    ctx.fillStyle = alpha(T.brass, 0.26);
    ctx.fill();
    ctx.strokeStyle = alpha(T.brass, 0.75);
    ctx.lineWidth = 2;
    ctx.stroke();
  } else {
    // Water drop halo shrinking as it evaporates over months
    const waterR = lerp(covS * 0.48, covS * 0.14, dry);
    if (dry < 0.92) {
      ctx.beginPath();
      ctx.arc(specX, specY, waterR, 0, TAU);
      ctx.fillStyle = alpha(c.water, lerp(0.32, 0.08, dry));
      ctx.fill();
      ctx.strokeStyle = alpha(c.water, lerp(0.6, 0.2, dry));
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }
  }

  // Specimen inside mount (plump & clear if permanent or fresh water; shrivelled & cracked if dry!)
  const shrink = lerp(1, 0.52, dry);
  ctx.save();
  ctx.translate(specX, specY);
  ctx.scale(shrink, shrink * lerp(1, 0.72, dry));
  const specCol = mount === 'permanent' ? T.stainBlue : mix(T.ok, T.specimenWarm, dry);
  ctx.beginPath();
  ellipse(ctx, 0, 0, covS * 0.28, covS * 0.2);
  ctx.fillStyle = alpha(specCol, 0.65);
  ctx.fill();
  ctx.strokeStyle = darken(specCol, 0.35);
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();

  // Dried salt/stain crystals & trapped dark-rimmed air bubbles when water dries
  if (dry > 0.22 || opts.bubbles) {
    const bAlpha = opts.bubbles ? 0.85 : clamp01((dry - 0.18) / 0.5);
    ctx.save();
    ctx.globalAlpha *= bAlpha;
    // Trapped air bubbles (thick dark rings with white inner glint)
    const bubs = [[-0.26, -0.22, 5.5], [0.24, 0.2, 6.5], [-0.18, 0.26, 4]];
    for (const [bx, by, br] of bubs) {
      ctx.beginPath();
      ctx.arc(specX + covS * bx, specY + covS * by, br, 0, TAU);
      ctx.fillStyle = alpha(lighten(c.bgSurface, 0.7), 0.7);
      ctx.fill();
      ctx.strokeStyle = darken(c.waste, 0.55);
      ctx.lineWidth = 2.4;
      ctx.stroke();
    }
    // Jagged dry salt crystals
    if (dry > 0.35) {
      ctx.strokeStyle = alpha(c.labelMuted, 0.75);
      ctx.lineWidth = 1.5;
      for (const [kx, ky] of [[0.24, -0.24], [-0.28, 0.04], [0.06, 0.28]]) {
        const px = specX + covS * kx, py = specY + covS * ky;
        ctx.beginPath();
        ctx.moveTo(px - 4, py); ctx.lineTo(px + 4, py);
        ctx.moveTo(px, py - 4); ctx.lineTo(px, py + 4);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // Thin bevelled glass coverslip on top
  rr(ctx, covX, covY, covS, covS, 2);
  ctx.fillStyle = alpha(T.glass, 0.14);
  ctx.fill();
  ctx.strokeStyle = alpha(lighten(T.glassRim, 0.15), 0.85);
  ctx.lineWidth = 1.6;
  ctx.stroke();
  // Specular glint on coverslip corner
  ctx.beginPath();
  ctx.moveTo(covX + 4, covY + 10);
  ctx.lineTo(covX + 10, covY + 4);
  ctx.strokeStyle = alpha(lighten(T.glass, 0.9), 0.85);
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.stroke();

  ctx.restore();
  return { box: { x, y, w, h }, coverslip: { x: covX, y: covY, w: covS, h: covS } };
}

/** Token-pure SVG glass slide for DOM benches & cards (SlideBenchScene, SlideSurvivesChallengeScene). */
export function glassSlideSvg(opts = {}) {
  const mount = opts.mount ?? 'water';
  const months = clamp(opts.months ?? 0, 0, 6);
  const dry = mount === 'water' ? clamp01(months / 3.2) : 0;
  const w = opts.width ?? 200;
  const h = opts.height ?? 72;
  const glass = 'var(--sim-glass)';
  const brass = 'color-mix(in srgb, ' + SV(2) + ' 55%, var(--sim-gold))';
  const stain = 'color-mix(in srgb, ' + SV(1) + ' 78%, ' + SV(5) + ')';
  const scale = (1 - dry * 0.45).toFixed(2);

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 72" width="${w}" height="${h}" role="img" aria-label="${mount} mount glass slide">`
    + `<rect x="4" y="8" width="192" height="56" rx="5" style="fill:${al(glass, 0.22)};stroke:${dk(glass, 0.25)};stroke-width:2.2"/>`
    + `<rect x="10" y="14" width="34" height="44" rx="3" style="fill:${al('var(--sim-bg-surface)', 0.72)};stroke:${al(dk(glass, 0.25), 0.45)};stroke-width:1.2"/>`
    + (mount === 'permanent'
      ? `<rect x="82" y="13" width="46" height="46" rx="4" style="fill:${al(brass, 0.24)};stroke:${al(brass, 0.78)};stroke-width:2"/>`
      : (dry < 0.9 ? `<circle cx="105" cy="36" r="${(20 - dry * 13).toFixed(1)}" style="fill:${al('var(--sim-water)', 0.28)};stroke:${al('var(--sim-water)', 0.55)};stroke-width:1.3"/>` : ''))
    + `<g transform="translate(105,36) scale(${scale})"><ellipse cx="0" cy="0" rx="12" ry="8" style="fill:${al(mount === 'permanent' ? stain : SV(3), 0.65)};stroke:${dk(mount === 'permanent' ? stain : SV(3), 0.35)};stroke-width:2"/></g>`
    + (dry > 0.25
      ? `<circle cx="93" cy="25" r="4.5" style="fill:${al('var(--sim-bg-surface)', 0.7)};stroke:${dk('var(--sim-waste)', 0.55)};stroke-width:2.2"/>`
        + `<circle cx="117" cy="46" r="5" style="fill:${al('var(--sim-bg-surface)', 0.7)};stroke:${dk('var(--sim-waste)', 0.55)};stroke-width:2.2"/>`
      : '')
    + `<rect x="84" y="15" width="42" height="42" rx="2" style="fill:${al(glass, 0.14)};stroke:${dk(glass, 0.18)};stroke-width:1.6"/>`
    + `</svg>`;
}

// ---------------------------------------------------------------- 6. Stomata Leaf Peel (Monocot Dumbbell vs Dicot Bean)

function drawStomaUnit(ctx, c, x, y, s, type, angle = 0) {
  const T = TONES(c);
  const guardCol = c.s3;
  const poreCol = darken(c.s3, 0.62);

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);

  // Central slit stomatal pore
  ctx.beginPath();
  ellipse(ctx, 0, 0, s * 0.45, s * 0.16);
  ctx.fillStyle = poreCol;
  ctx.fill();

  if (type === 'monocot') {
    // Classic DUMBBELL-shaped guard cells (bulbous ends + narrow middle waist)
    for (const side of [-1, 1]) {
      const dbPath = (g) => {
        const yy = side * s * 0.34;
        g.beginPath();
        g.moveTo(-s * 0.55, yy);
        g.bezierCurveTo(-s * 0.85, yy - side * s * 0.26, -s * 0.85, yy + side * s * 0.32, -s * 0.42, yy + side * s * 0.24);
        g.quadraticCurveTo(0, yy + side * s * 0.04, s * 0.42, yy + side * s * 0.24);
        g.bezierCurveTo(s * 0.85, yy + side * s * 0.32, s * 0.85, yy - side * s * 0.26, s * 0.55, yy);
        g.quadraticCurveTo(0, yy - side * s * 0.12, -s * 0.55, yy);
        g.closePath();
      };
      quillFill(ctx, dbPath, guardCol, 1.8, {
        bounds: { x: -s * 0.85, y: side > 0 ? 0 : -s * 0.65, w: s * 1.7, h: s * 0.65 },
        shade: 0.18,
      });
    }
  } else {
    // Classic BEAN / KIDNEY-shaped guard cells curving around pore
    for (const side of [-1, 1]) {
      const beanPath = (g) => {
        g.beginPath();
        g.moveTo(-s * 0.62, side * s * 0.04);
        g.bezierCurveTo(-s * 0.64, side * s * 0.72, s * 0.64, side * s * 0.72, s * 0.62, side * s * 0.04);
        g.quadraticCurveTo(0, side * s * 0.28, -s * 0.62, side * s * 0.04);
        g.closePath();
      };
      quillFill(ctx, beanPath, guardCol, 1.8, {
        bounds: { x: -s * 0.65, y: side > 0 ? 0 : -s * 0.7, w: s * 1.3, h: s * 0.7 },
        shade: 0.18,
      });
    }
  }
  // Tiny dark chloroplasts inside guard cells
  ctx.fillStyle = darken(T.ok, 0.35);
  for (const [cx2, cy2] of [[-0.36, -0.32], [0.36, -0.32], [-0.36, 0.32], [0.36, 0.32]]) {
    ctx.beginPath();
    ctx.arc(cx2 * s, cy2 * s, Math.max(1.5, s * 0.08), 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

/**
 * drawStomataPeel(ctx, c, cx, cy, r, opts = {})
 * Monocot = elongated brick cells in parallel rows + DUMBBELL guard cells aligned in rows (both surfaces).
 * Dicot = wavy jigsaw epidermal cells + BEAN-shaped guard cells scattered randomly (mostly lower surface).
 * opts: { type = 'monocot'|'dicot', surface = 'lower'|'upper', power = 'low'|'high', clipCircle = true }
 */
export function drawStomataPeel(ctx, c, cx, cy, r, opts = {}) {
  const T = TONES(c);
  const type = opts.type ?? 'monocot';
  const surface = opts.surface ?? 'lower';
  const high = opts.power === 'high' || Number(opts.power) >= 40;
  const scale = (r / 92) * (high ? 1.55 : 1);
  const epiFill = T.day
    ? mix(c.bgSurface, c.s3, 0.14)
    : lighten(mix(c.waste, c.s3, 0.26), 0.64);
  const wallStroke = darken(c.s3, 0.26);

  ctx.save();
  if (opts.clipCircle !== false) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, TAU);
    ctx.clip();
  }
  ctx.fillStyle = epiFill;
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);

  if (type === 'monocot') {
    // Neat parallel rows of rectangular epidermal cells
    const rowH = 26 * scale;
    const cellW = 54 * scale;
    ctx.strokeStyle = alpha(wallStroke, 0.65);
    ctx.lineWidth = 1.8;
    for (let y = cy - r - rowH; y <= cy + r + rowH; y += rowH) {
      ctx.beginPath();
      ctx.moveTo(cx - r, y);
      ctx.lineTo(cx + r, y);
      ctx.stroke();
      const rowIdx = Math.round((y - cy) / rowH);
      const off = (rowIdx & 1) ? cellW * 0.45 : 0;
      for (let x = cx - r - cellW + off; x <= cx + r + cellW; x += cellW) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + rowH);
        ctx.stroke();
      }
    }
    // Dumbbell guard cells neatly aligned along parallel rows (equal on upper & lower)
    const stomaS = 14 * scale;
    const stepX = 58 * scale;
    const stepY = 52 * scale;
    for (let iy = -2; iy <= 2; iy++) {
      for (let ix = -2; ix <= 2; ix++) {
        const sx = cx + ix * stepX + (iy & 1 ? stepX * 0.5 : 0);
        const sy = cy + iy * stepY;
        if (Math.hypot(sx - cx, sy - cy) < r * 0.85) {
          drawStomaUnit(ctx, c, sx, sy, stomaS, 'monocot', 0);
        }
      }
    }
  } else {
    // Dicot: wavy jigsaw epidermal cell outlines
    const grid = 42 * scale;
    ctx.strokeStyle = alpha(wallStroke, 0.55);
    ctx.lineWidth = 1.7;
    for (let gy = cy - r - grid; gy <= cy + r + grid; gy += grid) {
      ctx.beginPath();
      for (let gx = cx - r - 10; gx <= cx + r + 10; gx += 12) {
        const wy = gy + Math.sin(gx * 0.12 + gy * 0.05) * 6 * scale;
        if (gx === cx - r - 10) ctx.moveTo(gx, wy);
        else ctx.lineTo(gx, wy);
      }
      ctx.stroke();
    }
    for (let gx = cx - r - grid; gx <= cx + r + grid; gx += grid) {
      ctx.beginPath();
      for (let gy = cy - r - 10; gy <= cy + r + 10; gy += 12) {
        const wx = gx + Math.cos(gy * 0.11 + gx * 0.05) * 6 * scale;
        if (gy === cy - r - 10) ctx.moveTo(wx, gy);
        else ctx.lineTo(wx, gy);
      }
      ctx.stroke();
    }
    // Bean-shaped guard cells scattered in random orientations (many on lower, sparse on upper)
    const spots = surface === 'upper'
      ? [[0.18, -0.22, 0.7], [-0.36, 0.28, -0.5]]
      : [[-0.44, -0.34, 0.5], [0.22, -0.42, -0.8], [-0.04, 0.04, 0.32], [0.46, 0.16, 1.2], [-0.38, 0.42, -0.45], [0.16, 0.48, 0.9]];
    const stomaS = 15 * scale;
    for (const [ux, uy, ang] of spots) {
      drawStomaUnit(ctx, c, cx + ux * r * 0.88, cy + uy * r * 0.88, stomaS, 'dicot', ang);
    }
  }
  ctx.restore();
}

/** Token-pure SVG leaf peel thumbnail for DOM scenes (PeelCompareScene). */
export function stomataPeelSvg(opts = {}) {
  const type = opts.type ?? 'monocot';
  const surface = opts.surface ?? 'lower';
  const size = opts.size ?? 140;
  const bg = lt('color-mix(in srgb, var(--sim-waste) 72%, ' + SV(3) + ')', 0.68);
  const wall = dk(SV(3), 0.24);
  const guard = SV(3);
  const pore = dk(SV(3), 0.6);

  const unit = (x, y, rot) => (type === 'monocot'
    ? `<g transform="translate(${x},${y}) rotate(${rot})">`
      + `<ellipse cx="0" cy="0" rx="6" ry="2" style="fill:${pore}"/>`
      + `<path d="M-8,-4 C-12,-9 -12,-1 -6,-2 Q0,-4 6,-2 C12,-1 12,-9 8,-4 Q0,-6 -8,-4 Z" style="fill:${guard};stroke:${dk(guard, 0.42)};stroke-width:1.4"/>`
      + `<path d="M-8,4 C-12,9 -12,1 -6,2 Q0,4 6,2 C12,1 12,9 8,4 Q0,6 -8,4 Z" style="fill:${guard};stroke:${dk(guard, 0.42)};stroke-width:1.4"/>`
      + `</g>`
    : `<g transform="translate(${x},${y}) rotate(${rot})">`
      + `<ellipse cx="0" cy="0" rx="6" ry="2.2" style="fill:${pore}"/>`
      + `<path d="M-9,-1 C-9,-10 9,-10 9,-1 Q0,-4 -9,-1 Z" style="fill:${guard};stroke:${dk(guard, 0.42)};stroke-width:1.4"/>`
      + `<path d="M-9,1 C-9,10 9,10 9,1 Q0,4 -9,1 Z" style="fill:${guard};stroke:${dk(guard, 0.42)};stroke-width:1.4"/>`
      + `</g>`);

  let grid = '';
  let units = '';
  if (type === 'monocot') {
    grid = `<path d="M0 30 H140 M0 60 H140 M0 90 H140 M0 115 H140 M40 0 V30 M95 0 V30 M25 30 V60 M75 30 V60 M115 30 V60 M45 60 V90 M100 60 V90 M30 90 V115 M85 90 V115" style="fill:none;stroke:${al(wall, 0.55)};stroke-width:1.6"/>`;
    units = [[42, 45, 0], [98, 45, 0], [68, 75, 0], [42, 103, 0], [98, 103, 0]].map(([x, y, r2]) => unit(x, y, r2)).join('');
  } else {
    grid = `<path d="M5 35 Q25 25 45 38 T85 34 T135 38 M5 75 Q30 64 55 78 T105 72 T135 78 M5 110 Q32 100 60 112 T115 106 T135 112" style="fill:none;stroke:${al(wall, 0.5)};stroke-width:1.6"/>`;
    const pts = surface === 'upper' ? [[78, 52, 34]] : [[44, 44, 28], [94, 48, -42], [68, 76, 15], [46, 102, -25], [96, 98, 52]];
    units = pts.map(([x, y, r2]) => unit(x, y, r2)).join('');
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 140 140" width="${size}" height="${size}" role="img" aria-label="${type} ${surface} leaf peel">`
    + `<defs><clipPath id="st-${type}-${surface}"><circle cx="70" cy="70" r="65"/></clipPath></defs>`
    + `<g clip-path="url(#st-${type}-${surface})"><rect width="140" height="140" style="fill:${bg}"/>${grid}${units}</g>`
    + `<circle cx="70" cy="70" r="65" style="fill:none;stroke:${dk(wall, 0.4)};stroke-width:3"/>`
    + `</svg>`;
}

// ---------------------------------------------------------------- 7. Blood Smear with Malaria Parasites STRICTLY INSIDE RBCs

/**
 * drawBloodSmear(ctx, c, cx, cy, r, opts = {})
 * Soft terracotta biconcave red blood cells with dark-violet ring-stage malaria parasites
 * positioned STRICTLY INSIDE the infected RBCs.
 * opts: { infected = true, highlightInfected = false, clipCircle = true }
 */
export function drawBloodSmear(ctx, c, cx, cy, r, opts = {}) {
  const T = TONES(c);
  const infected = opts.infected !== false;
  const hiInf = !!opts.highlightInfected;
  const bg = T.day ? lighten(mix(c.bgSurface, T.rbc, 0.08), 0.35) : lighten(mix(c.bgSurface, T.rbc, 0.14), 0.62);

  const cells = [
    { ux: -0.48, uy: -0.34, sr: 0.21, inf: false },
    { ux: 0.08, uy: -0.44, sr: 0.2, inf: false },
    { ux: 0.5, uy: -0.22, sr: 0.21, inf: true },
    { ux: -0.1, uy: 0.04, sr: 0.23, inf: true },
    { ux: -0.54, uy: 0.24, sr: 0.2, inf: false },
    { ux: 0.38, uy: 0.36, sr: 0.21, inf: false },
    { ux: -0.14, uy: 0.52, sr: 0.19, inf: false },
  ];

  ctx.save();
  if (opts.clipCircle !== false) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, TAU);
    ctx.clip();
  }
  ctx.fillStyle = bg;
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);

  for (const cell of cells) {
    const x = cx + cell.ux * r;
    const y = cy + cell.uy * r;
    const cr = cell.sr * r;

    // Soft terracotta biconcave RBC disc
    quillDisc(ctx, x, y, cr, T.rbc, { shade: 0.18, rim: 0.38, lw: 2 });
    // Pale central biconcave dimple
    ctx.beginPath();
    ctx.arc(x, y, cr * 0.44, 0, TAU);
    ctx.fillStyle = alpha(lighten(T.rbc, 0.52), 0.62);
    ctx.fill();

    // Malaria ring-stage parasite STRICTLY INSIDE the RBC boundary (r <= cr * 0.46)
    if (infected && cell.inf) {
      const px = x + cr * 0.12;
      const py = y - cr * 0.08;
      const pr = cr * 0.32;
      // Ring trophozoite body
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, TAU);
      ctx.strokeStyle = T.parasite;
      ctx.lineWidth = Math.max(2.2, cr * 0.14);
      ctx.stroke();
      // Dense chromatin dot on ring edge (signet-ring malaria hallmark)
      ctx.beginPath();
      ctx.arc(px + pr * 0.82, py - pr * 0.48, Math.max(2.6, cr * 0.17), 0, TAU);
      ctx.fillStyle = darken(T.parasite, 0.28);
      ctx.fill();

      if (hiInf) {
        ctx.beginPath();
        ctx.arc(x, y, cr + 5, 0, TAU);
        ctx.strokeStyle = c.annot;
        ctx.lineWidth = 2.6;
        ctx.setLineDash([5, 4]);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }
  }
  ctx.restore();
}

/** Token-pure SVG hospital blood smear with malaria ring parasites strictly inside RBCs. */
export function bloodSmearSvg(opts = {}) {
  const size = opts.size ?? 120;
  const infected = opts.infected !== false;
  const rbc = 'color-mix(in srgb, ' + SV(6) + ' 64%, ' + SV(8) + ')';
  const para = dk(SV(5), 0.18);
  const bg = lt('var(--sim-waste)', 0.74);
  const discs = [
    [32, 36, 14, false], [74, 30, 13, false], [88, 66, 14, true],
    [52, 64, 15, true], [28, 82, 13, false], [68, 94, 13, false],
  ].map(([x, y, r2, inf]) =>
    `<circle cx="${x}" cy="${y}" r="${r2}" style="fill:${rbc};stroke:${dk(rbc, 0.38)};stroke-width:2"/>`
    + `<circle cx="${x}" cy="${y}" r="${(r2 * 0.42).toFixed(1)}" style="fill:${al(lt(rbc, 0.55), 0.65)}"/>`
    + (infected && inf
      ? `<circle cx="${x + 2}" cy="${y - 1}" r="${(r2 * 0.32).toFixed(1)}" style="fill:none;stroke:${para};stroke-width:2.3"/>`
        + `<circle cx="${x + 5.5}" cy="${y - 3.5}" r="2.6" style="fill:${dk(para, 0.3)}"/>`
      : '')
  ).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="${size}" height="${size}" role="img" aria-label="Blood smear with malaria parasites inside red blood cells">`
    + `<circle cx="60" cy="60" r="56" style="fill:${bg};stroke:${dk('var(--sim-waste)', 0.4)};stroke-width:3"/>`
    + discs
    + `</svg>`;
}

// ---------------------------------------------------------------- 8. Bonus Scale Specimens: Pollen Grain & 100 nm Virus

/** Spiky 3D-textured pollen grain (useful for SEM & scale-ladder scenes). */
export function drawPollenGrain(ctx, c, cx, cy, r, opts = {}) {
  const T = TONES(c);
  const col = opts.tone ?? T.specimenWarm;
  ctx.save();
  // Perimeter spikes
  const spikes = 16;
  for (let i = 0; i < spikes; i++) {
    const a = (i / spikes) * TAU;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a - 0.12) * r * 0.85, cy + Math.sin(a - 0.12) * r * 0.85);
    ctx.lineTo(cx + Math.cos(a) * r * 1.24, cy + Math.sin(a) * r * 1.24);
    ctx.lineTo(cx + Math.cos(a + 0.12) * r * 0.85, cy + Math.sin(a + 0.12) * r * 0.85);
    ctx.closePath();
    ctx.fillStyle = col;
    ctx.fill();
    ctx.strokeStyle = darken(col, 0.4);
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }
  quillDisc(ctx, cx, cy, r * 0.9, col, { shade: 0.22, rim: 0.42, lw: 2.2 });
  // Surface bump dimples
  ctx.fillStyle = alpha(lighten(col, 0.45), 0.7);
  for (const [ux, uy] of [[-0.3, -0.25], [0.22, -0.18], [-0.12, 0.28], [0.3, 0.22]]) {
    ctx.beginPath();
    ctx.arc(cx + ux * r, cy + uy * r, r * 0.12, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

/** 100 nm icosahedral spiked virus particle (useful for L04 ResolutionLadder & Wavelength). */
export function drawVirusParticle(ctx, c, cx, cy, r, opts = {}) {
  const col = opts.tone ?? c.s5;
  ctx.save();
  const spikes = 12;
  ctx.strokeStyle = darken(col, 0.25);
  ctx.lineWidth = Math.max(2, r * 0.12);
  for (let i = 0; i < spikes; i++) {
    const a = (i / spikes) * TAU;
    const x1 = cx + Math.cos(a) * r * 1.18;
    const y1 = cy + Math.sin(a) * r * 1.18;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r * 0.72, cy + Math.sin(a) * r * 0.72);
    ctx.lineTo(x1, y1);
    ctx.stroke();
    quillDisc(ctx, x1, y1, Math.max(2.8, r * 0.16), lighten(col, 0.15), { lw: 1.4 });
  }
  quillDisc(ctx, cx, cy, r * 0.78, col, { shade: 0.22, rim: 0.42, lw: 2 });
  ctx.restore();
}
