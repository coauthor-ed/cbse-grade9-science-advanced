// SpectrumApparatus.js - Shared Quill prism + lamp + shared vertical spectrum screen.
// Orientation LOCKED:
//   Lamp (left) -> Slit -> Upright glass prism (apex UP, base DOWN) ->
//   Refracted rays fanning rightward (RED bent least at TOP, VIOLET bent most at BOTTOM) ->
//   Shared vertical spectrum screen on right where white continuous fan AND every gas lamp's
//   sharp horizontal lines align 1:1 on the exact same red-to-violet wavelength axis.
// Tokens only (zero hex/rgb/rgba).
import {
  mix, alpha, lighten, darken, rr, font, drawShadow, clamp01,
} from 'simulations/base/kit/SimLook.js';
import { isLightLab, drawFocusHalo } from './LabBackdrop.js';

export const LAMBDA_MIN = 380; // nm (violet, bottom)
export const LAMBDA_MAX = 700; // nm (red, top)

/**
 * True physics visible wavelengths (nm) for all 6 sources in L01/L02.
 * Hydrogen Balmer lines computed from R_H = 109,677 cm^-1:
 *   3->2: 656.5 nm, 4->2: 486.3 nm, 5->2: 434.2 nm, 6->2: 410.3 nm.
 */
export const SPECTRA = {
  white: {
    id: 'white',
    name: 'White light',
    continuous: true,
    lampColorKey: 'gold',
    lines: [],
  },
  sodium: {
    id: 'sodium',
    name: 'Sodium (Na)',
    continuous: false,
    lampColorKey: 's2',
    lines: [
      { nm: 589.6, label: '589.6 nm', weight: 0.95 },
      { nm: 589.0, label: '589.0 nm', weight: 1.0 },
    ],
  },
  mercury: {
    id: 'mercury',
    name: 'Mercury (Hg)',
    continuous: false,
    lampColorKey: 's7',
    lines: [
      { nm: 579.1, label: '579 nm', weight: 0.85 },
      { nm: 577.0, label: '577 nm', weight: 0.85 },
      { nm: 546.1, label: '546 nm', weight: 1.0 },
      { nm: 435.8, label: '436 nm', weight: 0.95 },
      { nm: 404.7, label: '405 nm', weight: 0.72 },
    ],
  },
  hydrogen: {
    id: 'hydrogen',
    name: 'Hydrogen (H)',
    continuous: false,
    lampColorKey: 's4',
    lines: [
      { nm: 656.5, transition: '3\u21922', label: '656 nm', weight: 1.0 },
      { nm: 486.3, transition: '4\u21922', label: '486 nm', weight: 0.95 },
      { nm: 434.2, transition: '5\u21922', label: '434 nm', weight: 0.85 },
      { nm: 410.3, transition: '6\u21922', label: '410 nm', weight: 0.75 },
    ],
  },
  helium: {
    id: 'helium',
    name: 'Helium (He)',
    continuous: false,
    lampColorKey: 's8',
    lines: [
      { nm: 667.8, label: '668 nm', weight: 0.85 },
      { nm: 587.6, label: '588 nm', weight: 1.0 },
      { nm: 501.6, label: '502 nm', weight: 0.82 },
      { nm: 492.2, label: '492 nm', weight: 0.68 },
      { nm: 471.3, label: '471 nm', weight: 0.72 },
      { nm: 447.1, label: '447 nm', weight: 0.92 },
    ],
  },
  neon: {
    id: 'neon',
    name: 'Neon (Ne)',
    continuous: false,
    lampColorKey: 's6',
    lines: [
      { nm: 640.2, label: '640 nm', weight: 1.0 },
      { nm: 633.4, label: '633 nm', weight: 0.84 },
      { nm: 614.3, label: '614 nm', weight: 0.92 },
      { nm: 609.6, label: '610 nm', weight: 0.82 },
      { nm: 585.2, label: '585 nm', weight: 0.95 },
      { nm: 540.1, label: '540 nm', weight: 0.65 },
    ],
  },
};

/**
 * Map wavelength (nm) to vertical fraction 0..1 on the shared spectrum screen:
 * 0 = 700 nm (Red, TOP, least bent), 1 = 380 nm (Violet, BOTTOM, most bent).
 */
export function lambdaToFrac(nm) {
  return clamp01((LAMBDA_MAX - nm) / (LAMBDA_MAX - LAMBDA_MIN));
}

/**
 * Token-only spectral colour for any visible wavelength (380..700 nm),
 * smoothly interpolating across the closed palette series tokens:
 * s6 (red) -> s8 (orange) -> s2 (yellow) -> s3 (green) -> s7 (cyan) -> s1 (blue) -> s5 (violet).
 */
export function wavelengthColor(t, nm) {
  const stops = [
    [700, t.s6],
    [620, t.s8],
    [582, t.s2],
    [528, t.s3],
    [486, t.s7],
    [450, t.s1],
    [380, t.s5],
  ];
  const clamped = Math.max(LAMBDA_MIN, Math.min(LAMBDA_MAX, nm));
  for (let i = 0; i < stops.length - 1; i++) {
    const [hiNm, hiCol] = stops[i];
    const [loNm, loCol] = stops[i + 1];
    if (clamped <= hiNm && clamped >= loNm) {
      const u = (hiNm - clamped) / (hiNm - loNm);
      return mix(hiCol, loCol, u);
    }
  }
  return t.s5;
}

function darkScreenFill(t, light) {
  return light ? darken(t.label, 0.35) : darken(t.bgDeep, 0.45);
}

/**
 * Draw a standalone dark spectroscope screen/ruler (vertical or horizontal).
 * Useful both inside drawSpectrumApparatus and alongside BohrAtom scenes!
 */
export function drawSpectrumStrip(ctx, rect, t, opts = {}) {
  const { x, y, w, h } = rect;
  const light = isLightLab(t);
  const src = SPECTRA[opts.source] ?? SPECTRA.white;
  const revealT = clamp01(opts.revealT ?? 1);
  const vertical = (opts.orientation ?? 'vertical') === 'vertical';
  const pad = 6;
  const ix = x + pad;
  const iy = y + pad;
  const iw = Math.max(8, w - pad * 2);
  const ih = Math.max(8, h - pad * 2);
  const frameRim = darken(t.stroke, light ? 0.2 : 0.15);

  ctx.save();
  // Chunky framed dark screen housing
  rr(ctx, x, y + 3, w, h, 10);
  ctx.fillStyle = darken(frameRim, 0.35);
  ctx.fill();
  rr(ctx, x, y, w, h, 10);
  ctx.fillStyle = darkScreenFill(t, light);
  ctx.fill();
  ctx.strokeStyle = frameRim;
  ctx.lineWidth = 3;
  ctx.stroke();

  // Clip inner display area
  ctx.save();
  rr(ctx, ix, iy, iw, ih, 6);
  ctx.clip();

  if (src.continuous) {
    const grad = vertical
      ? ctx.createLinearGradient(0, iy, 0, iy + ih)
      : ctx.createLinearGradient(ix, 0, ix + iw, 0);
    const sampleNms = [700, 625, 585, 530, 486, 448, 380];
    for (const nm of sampleNms) {
      const frac = lambdaToFrac(nm);
      grad.addColorStop(frac, lighten(wavelengthColor(t, nm), 0.08));
    }
    ctx.fillStyle = grad;
    if (vertical) {
      ctx.fillRect(ix, iy, iw, ih * revealT);
    } else {
      ctx.fillRect(ix, iy, iw * revealT, ih);
    }
  } else {
    const lines = src.lines;
    const total = lines.length;
    for (let i = 0; i < total; i++) {
      const ln = lines[i];
      const lineStart = total > 1 ? (i / total) * 0.72 : 0;
      const lineVis = clamp01((revealT - lineStart) / 0.28);
      if (lineVis <= 0.01) continue;

      const frac = lambdaToFrac(ln.nm);
      // Slight visual separation for the Na D-line doublet so both lines read clearly
      let pos = vertical ? iy + frac * ih : ix + frac * iw;
      if (src.id === 'sodium') {
        pos += i === 0 ? -3 : 3;
      }

      const col = lighten(wavelengthColor(t, ln.nm), 0.16);
      const thick = Math.max(2.6, (ln.weight ?? 0.9) * 3.8);

      // Soft spectral bloom
      ctx.strokeStyle = alpha(col, 0.42 * lineVis);
      ctx.lineWidth = thick * 3.2;
      ctx.beginPath();
      if (vertical) {
        ctx.moveTo(ix, pos);
        ctx.lineTo(ix + iw, pos);
      } else {
        ctx.moveTo(pos, iy);
        ctx.lineTo(pos, iy + ih);
      }
      ctx.stroke();

      // Crisp bright spectral line
      ctx.strokeStyle = alpha(lighten(col, 0.3), 0.96 * lineVis);
      ctx.lineWidth = thick;
      ctx.stroke();
    }
  }
  ctx.restore();

  // Optional wavelength ruler ticks along outer edge
  if (opts.showWavelengths) {
    const tickSize = Math.max(18, Math.round((opts.labelSize ?? 24) * 0.8));
    ctx.font = font(t, 700, tickSize, false);
    ctx.fillStyle = t.labelMuted;
    const marks = [700, 600, 500, 400];
    if (vertical) {
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      for (const nm of marks) {
        const ty = iy + lambdaToFrac(nm) * ih;
        ctx.fillText(`${nm}`, x + w + 6, ty);
      }
    } else {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      for (const nm of marks) {
        const tx = ix + lambdaToFrac(nm) * iw;
        ctx.fillText(`${nm}`, tx, y + h + 5);
      }
    }
  }
  ctx.restore();

  return {
    inner: { x: ix, y: iy, w: iw, h: ih },
    linePos(nm) {
      const f = lambdaToFrac(nm);
      return vertical ? iy + f * ih : ix + f * iw;
    },
  };
}

/**
 * Draw the complete optical spectrum apparatus inside `rect = { x, y, w, h }`:
 * Lamp (left) -> Slit -> Upright Glass Prism -> Refracted Fan/Lines -> Shared Vertical Screen.
 * opts: {
 *   source: 'white'|'sodium'|'mercury'|'hydrogen'|'helium'|'neon',
 *   revealT: number,           // 0..1 fan-out / line-by-line reveal progress (default 1)
 *   focusId: 'lamp'|'slit'|'prism'|'fan'|'screen'|null,
 *   showWavelengths: boolean,  // optional nm tick labels right of screen
 *   labelSize: number,         // design px (default 24)
 * }
 */
export function drawSpectrumApparatus(ctx, rect, t, opts = {}) {
  const { x, y, w, h } = rect;
  const light = isLightLab(t);
  const src = SPECTRA[opts.source] ?? SPECTRA.white;
  const revealT = clamp01(opts.revealT ?? 1);
  const focusId = opts.focusId ?? null;
  const labelSize = opts.labelSize ?? 24;
  const showWavelengths = !!opts.showWavelengths;

  const rightPad = showWavelengths ? 54 : 12;
  const usableW = w - rightPad - 12;
  const midY = y + h * 0.52;

  // Component layout (left -> right)
  const lampX = x + 12;
  const lampW = Math.max(54, Math.round(usableW * 0.145));
  const lampH = Math.min(82, Math.round(h * 0.32));
  const lampY = midY - lampH / 2;

  const slitX = lampX + lampW + Math.round(usableW * 0.085);
  const slitW = 12;
  const slitH = Math.min(118, Math.round(h * 0.48));
  const slitY = midY - slitH / 2;
  const slitGap = 11;

  // Upright equilateral glass prism (apex UP, base DOWN)
  const prismCx = slitX + slitW + Math.round(usableW * 0.19);
  const prismSize = Math.min(Math.round(h * 0.5), Math.round(usableW * 0.24));
  const prismTopY = midY - prismSize * 0.54;
  const prismBotY = midY + prismSize * 0.44;
  const prismHalfW = prismSize * 0.56;
  const apex = { x: prismCx, y: prismTopY };
  const baseL = { x: prismCx - prismHalfW, y: prismBotY };
  const baseR = { x: prismCx + prismHalfW, y: prismBotY };

  // Shared vertical spectrum screen on right
  const screenW = Math.max(46, Math.round(usableW * 0.135));
  const screenH = Math.min(Math.round(h * 0.84), Math.round(h - 24));
  const screenX = x + 12 + usableW - screenW;
  const screenY = y + Math.round((h - screenH) * 0.5);

  // Entry & exit points on prism left and right faces
  const entryU = 0.52;
  const entryPt = {
    x: apex.x + (baseL.x - apex.x) * entryU,
    y: apex.y + (baseL.y - apex.y) * entryU,
  };
  const exitTopU = 0.44;
  const exitBotU = 0.68;
  const exitTopPt = {
    x: apex.x + (baseR.x - apex.x) * exitTopU,
    y: apex.y + (baseR.y - apex.y) * exitTopU,
  };
  const exitBotPt = {
    x: apex.x + (baseR.x - apex.x) * exitBotU,
    y: apex.y + (baseR.y - apex.y) * exitBotU,
  };

  const lampCol = src.continuous ? lighten(t.gold, 0.3) : (t[src.lampColorKey] ?? t.gold);
  const metal = light ? mix(t.stroke, t.label, 0.25) : mix(t.bgSurface, t.stroke, 0.55);
  const metalRim = darken(metal, 0.4);

  const boxes = {
    lamp: { x: lampX, y: lampY, w: lampW, h: lampH },
    slit: { x: slitX - 6, y: slitY, w: slitW + 12, h: slitH },
    prism: { x: baseL.x - 4, y: apex.y - 4, w: prismHalfW * 2 + 8, h: prismBotY - apex.y + 8 },
    fan: { x: exitTopPt.x, y: screenY + 6, w: screenX - exitTopPt.x, h: screenH - 12 },
    screen: { x: screenX, y: screenY, w: screenW, h: screenH },
  };

  ctx.save();

  // 1. Incoming collimated beam: Lamp -> Slit -> Prism left face
  const beamY = entryPt.y;
  const beamStartX = lampX + lampW - 2;
  // Lamp -> slit slightly wider glow
  ctx.strokeStyle = alpha(lampCol, light ? 0.32 : 0.42);
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.moveTo(beamStartX, beamY);
  ctx.lineTo(slitX, beamY);
  ctx.stroke();

  // Narrow collimated beam through slit to prism left face
  ctx.strokeStyle = alpha(lampCol, light ? 0.35 : 0.45);
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(beamStartX, beamY);
  ctx.lineTo(entryPt.x + 2, entryPt.y);
  ctx.stroke();
  ctx.strokeStyle = lighten(lampCol, 0.45);
  ctx.lineWidth = 3.5;
  ctx.stroke();

  // 2. Refracted fan / individual rays from prism right face to shared vertical screen
  const innerScreenTop = screenY + 6;
  const innerScreenH = Math.max(8, screenH - 12);
  const lineY = (nm) => innerScreenTop + lambdaToFrac(nm) * innerScreenH;

  if (revealT > 0.01) {
    if (src.continuous) {
      // Smooth rainbow fan: RED at TOP (least bent), VIOLET at BOTTOM (most bent)
      const bands = 14;
      const fanEndX = exitTopPt.x + (screenX + 4 - exitTopPt.x) * clamp01(revealT * 1.15);
      for (let i = 0; i < bands; i++) {
        const f0 = i / bands;
        const f1 = (i + 1) / bands;
        const midNm = LAMBDA_MAX - ((f0 + f1) * 0.5) * (LAMBDA_MAX - LAMBDA_MIN);
        const bandCol = wavelengthColor(t, midNm);
        const ex0x = exitTopPt.x + (exitBotPt.x - exitTopPt.x) * f0;
        const ex0y = exitTopPt.y + (exitBotPt.y - exitTopPt.y) * f0;
        const ex1x = exitTopPt.x + (exitBotPt.x - exitTopPt.x) * f1;
        const ex1y = exitTopPt.y + (exitBotPt.y - exitTopPt.y) * f1;
        const sy0 = innerScreenTop + f0 * innerScreenH;
        const sy1 = innerScreenTop + f1 * innerScreenH;
        const curY0 = ex0y + (sy0 - ex0y) * clamp01(revealT * 1.15);
        const curY1 = ex1y + (sy1 - ex1y) * clamp01(revealT * 1.15);

        ctx.beginPath();
        ctx.moveTo(ex0x, ex0y);
        ctx.lineTo(fanEndX, curY0);
        ctx.lineTo(fanEndX, curY1);
        ctx.lineTo(ex1x, ex1y);
        ctx.closePath();
        ctx.fillStyle = alpha(bandCol, light ? 0.52 : 0.48);
        ctx.fill();
      }
    } else {
      // Sharp individual refracted rays landing 1:1 on the exact screen line heights
      const lines = src.lines;
      const total = lines.length;
      for (let i = 0; i < total; i++) {
        const ln = lines[i];
        const lineStart = total > 1 ? (i / total) * 0.65 : 0;
        const segT = clamp01((revealT - lineStart) / 0.35);
        if (segT <= 0.01) continue;

        const frac = lambdaToFrac(ln.nm);
        const exX = exitTopPt.x + (exitBotPt.x - exitTopPt.x) * frac;
        const exY = exitTopPt.y + (exitBotPt.y - exitTopPt.y) * frac;
        let targetY = innerScreenTop + frac * innerScreenH;
        if (src.id === 'sodium') targetY += i === 0 ? -3 : 3;

        const curX = exX + (screenX + 4 - exX) * segT;
        const curY = exY + (targetY - exY) * segT;
        const rayCol = wavelengthColor(t, ln.nm);

        ctx.strokeStyle = alpha(rayCol, light ? 0.36 : 0.44);
        ctx.lineWidth = 8;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(exX, exY);
        ctx.lineTo(curX, curY);
        ctx.stroke();

        ctx.strokeStyle = lighten(rayCol, 0.25);
        ctx.lineWidth = 3;
        ctx.stroke();
      }
    }
  }

  // 3. Lamp Housing (left)
  drawShadow(ctx, t, lampX + lampW * 0.5, lampY + lampH + 10, lampW * 0.5, 5, 0.6);
  // Housing body
  rr(ctx, lampX, lampY, lampW - 8, lampH, 12);
  ctx.fillStyle = metal;
  ctx.fill();
  // Cushion shade bottom
  ctx.save();
  rr(ctx, lampX, lampY, lampW - 8, lampH, 12);
  ctx.clip();
  ctx.fillStyle = alpha(darken(metal, 0.35), 0.45);
  ctx.fillRect(lampX, lampY + lampH * 0.62, lampW, lampH * 0.4);
  ctx.fillStyle = alpha(lighten(metal, 0.35), 0.45);
  ctx.fillRect(lampX + 6, lampY + 4, lampW - 20, 5);
  ctx.restore();
  rr(ctx, lampX, lampY, lampW - 8, lampH, 12);
  ctx.strokeStyle = metalRim;
  ctx.lineWidth = 3;
  ctx.stroke();

  // Glowing lamp emitter lens on right face
  const lensX = lampX + lampW - 12;
  const lensH = lampH * 0.56;
  const lensY = beamY - lensH / 2;
  const glowGrad = ctx.createRadialGradient(lensX + 4, beamY, 2, lensX + 4, beamY, lensH * 0.9);
  glowGrad.addColorStop(0, alpha(lighten(lampCol, 0.4), 0.85));
  glowGrad.addColorStop(1, alpha(lampCol, 0));
  ctx.fillStyle = glowGrad;
  ctx.beginPath();
  ctx.arc(lensX + 4, beamY, lensH * 0.9, 0, Math.PI * 2);
  ctx.fill();

  rr(ctx, lensX, lensY, 12, lensH, 6);
  ctx.fillStyle = lighten(lampCol, 0.22);
  ctx.fill();
  ctx.strokeStyle = darken(lampCol, 0.3);
  ctx.lineWidth = 2.2;
  ctx.stroke();

  // 4. Collimating Slit Baffle
  const upperSlitH = Math.max(8, beamY - slitGap / 2 - slitY);
  const lowerSlitY = beamY + slitGap / 2;
  const lowerSlitH = Math.max(8, slitY + slitH - lowerSlitY);
  const slitFill = light ? darken(metal, 0.14) : lighten(metal, 0.12);
  const slitRim = light ? metalRim : lighten(t.stroke, 0.2);
  for (const [sy, sh] of [[slitY, upperSlitH], [lowerSlitY, lowerSlitH]]) {
    rr(ctx, slitX, sy, slitW, sh, 4);
    ctx.fillStyle = slitFill;
    ctx.fill();
    ctx.strokeStyle = slitRim;
    ctx.lineWidth = 2.4;
    ctx.stroke();
  }

  // 5. Upright Glass Prism (apex UP, base DOWN) with internal refracted ray
  drawShadow(ctx, t, prismCx, prismBotY + 8, prismHalfW * 0.88, 6, 0.65);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(apex.x, apex.y);
  ctx.lineTo(baseR.x, baseR.y);
  ctx.lineTo(baseL.x, baseL.y);
  ctx.closePath();

  const pGrad = ctx.createLinearGradient(baseL.x, apex.y, baseR.x, baseR.y);
  pGrad.addColorStop(0, alpha(lighten(t.glass, 0.45), light ? 0.48 : 0.34));
  pGrad.addColorStop(0.45, alpha(t.glass, light ? 0.24 : 0.2));
  pGrad.addColorStop(1, alpha(darken(t.glass, 0.2), light ? 0.42 : 0.36));
  ctx.fillStyle = pGrad;
  ctx.fill();

  // Internal refracted ray inside glass
  ctx.save();
  ctx.clip();
  ctx.beginPath();
  ctx.moveTo(entryPt.x, entryPt.y);
  ctx.lineTo(exitTopPt.x, exitTopPt.y);
  ctx.lineTo(exitBotPt.x, exitBotPt.y);
  ctx.closePath();
  ctx.fillStyle = alpha(lighten(lampCol, 0.35), 0.42);
  ctx.fill();

  // Top-left glass specular streak
  ctx.strokeStyle = alpha(lighten(t.glass, 0.72), light ? 0.75 : 0.42);
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(apex.x - 4, apex.y + 18);
  ctx.lineTo(baseL.x + 14, baseL.y - 18);
  ctx.stroke();
  ctx.restore();

  // Crisp rounded-join glass rim
  ctx.lineJoin = 'round';
  ctx.strokeStyle = darken(t.glass, light ? 0.16 : 0.08);
  ctx.lineWidth = 3.5;
  ctx.stroke();
  ctx.restore();

  // 6. Shared Vertical Spectrum Screen on Right
  drawSpectrumStrip(ctx, boxes.screen, t, {
    source: src.id,
    revealT: clamp01((revealT - 0.12) / 0.88),
    orientation: 'vertical',
    showWavelengths,
    labelSize,
  });

  // 7. Focus halo
  if (focusId && boxes[focusId]) {
    const fb = boxes[focusId];
    drawFocusHalo(ctx, t, fb.x, fb.y, fb.w, fb.h, 14);
  }

  ctx.restore();
  return { boxes, lineY, source: src };
}
