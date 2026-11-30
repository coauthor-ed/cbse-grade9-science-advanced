// DischargeTube.js - Shared Quill canal-ray discharge tube apparatus.
// Orientation LOCKED left -> right:
//   Anode (+) left -> Perforated Cathode (-) mid-left (3 clear holes) ->
//   Optional electric plates (+ top, - bottom) -> Canal rays curve DOWNWARD toward (-) plate ->
//   Glowing spots on right glass screen. Mass order: H+ bends most > Ne+ mid > N2+ smallest.
// Tokens only (zero hex/rgb/rgba).
import {
  mix, alpha, lighten, darken, rr, stadium, font, inkOn, drawShadow, clamp01,
} from 'simulations/base/kit/SimLook.js';
import { isLightLab, drawFocusHalo } from './LabBackdrop.js';

const TAU = Math.PI * 2;

export const CANAL_GASES = {
  H2: { id: 'H2', name: 'Hydrogen', ion: 'H+',  massAmu: 1,  bendFactor: 1.0,  glowKey: 's4' },
  Ne: { id: 'Ne', name: 'Neon',     ion: 'Ne+', massAmu: 20, bendFactor: 0.54, glowKey: 's8' },
  N2: { id: 'N2', name: 'Nitrogen', ion: 'N2+', massAmu: 28, bendFactor: 0.24, glowKey: 's5' },
};

function metalTone(t, light) {
  return light ? mix(t.stroke, t.glass, 0.25) : mix(t.labelMuted, t.glass, 0.22);
}

function drawPolarityBadge(ctx, t, x, y, sign, r, labelSize) {
  const isPos = sign > 0;
  const fill = isPos ? (t.proton ?? t.s6) : (t.electron ?? t.s1);
  const rim = darken(fill, 0.32);
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fillStyle = fill;
  ctx.fill();
  // Cushion shade bottom-right
  ctx.save();
  ctx.clip();
  ctx.beginPath();
  ctx.arc(x - r * 0.22, y - r * 0.25, r * 0.92, 0, TAU);
  ctx.fillStyle = alpha(lighten(fill, 0.22), 0.4);
  ctx.fill();
  ctx.restore();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.strokeStyle = rim;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  const textCol = inkOn(t, fill);
  ctx.font = font(t, 700, Math.max(labelSize, Math.round(r * 1.45)), true);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = textCol;
  ctx.fillText(isPos ? '+' : '\u2212', x, y + 1);
  ctx.restore();
}

function drawStand(ctx, t, x, tubeBottomY, baseY, light) {
  const steel = metalTone(t, light);
  const rim = darken(steel, 0.4);
  const baseW = 46;
  const baseH = 12;
  const rodW = 10;

  ctx.save();
  drawShadow(ctx, t, x, baseY + 2, baseW * 0.65, 5, 0.75);
  // Vertical post
  rr(ctx, x - rodW / 2, tubeBottomY - 4, rodW, baseY - tubeBottomY + 2, 4);
  ctx.fillStyle = steel;
  ctx.fill();
  ctx.fillStyle = alpha(lighten(steel, 0.35), 0.6);
  ctx.fillRect(x - rodW / 2 + 2, tubeBottomY, 2.5, Math.max(4, baseY - tubeBottomY - 6));
  ctx.strokeStyle = rim;
  ctx.lineWidth = 2;
  ctx.stroke();

  // Rubber-cushioned cradle collar
  rr(ctx, x - 14, tubeBottomY - 9, 28, 12, 6);
  ctx.fillStyle = darken(steel, 0.22);
  ctx.fill();
  ctx.strokeStyle = rim;
  ctx.lineWidth = 2;
  ctx.stroke();

  // Weighted stand foot
  rr(ctx, x - baseW / 2, baseY - baseH, baseW, baseH, 6);
  ctx.fillStyle = darken(steel, 0.12);
  ctx.fill();
  ctx.fillStyle = alpha(lighten(steel, 0.3), 0.5);
  ctx.fillRect(x - baseW / 2 + 6, baseY - baseH + 2, baseW - 12, 2.5);
  ctx.strokeStyle = rim;
  ctx.lineWidth = 2.2;
  ctx.stroke();
  ctx.restore();
}

/**
 * Compute y position along one canal-ray streamline from cathode hole to right screen.
 * Stream travels straight to plateStartX, curves parabolically downward inside plates
 * toward the negative bottom plate, then continues straight along the exit tangent.
 */
function streamPoint(u, startX, endX, holeY, plateX0, plateX1, maxBendPx) {
  const x = startX + (endX - startX) * u;
  if (maxBendPx <= 0.01 || x <= plateX0) return { x, y: holeY };
  const plateLen = Math.max(1, plateX1 - plateX0);
  if (x <= plateX1) {
    const s = (x - plateX0) / plateLen;
    return { x, y: holeY + maxBendPx * s * s };
  }
  // Exit slope dy/dx = 2 * maxBendPx / plateLen
  const slope = (2 * maxBendPx) / plateLen;
  return { x, y: holeY + maxBendPx + slope * (x - plateX1) };
}

/**
 * Draw the shared Quill canal-ray discharge tube inside `rect = { x, y, w, h }`.
 * opts: {
 *   gas: 'H2' | 'Ne' | 'N2',     // default 'H2'
 *   streamPhase: number,          // 0..1 continuous animated ion-stream phase
 *   platesOn: boolean,            // true = electric field energized (+ top, - bottom)
 *   showPlates: boolean,          // default true when platesOn, or explicit boolean
 *   deflectProgress: number,      // 0..1 animation progress of bend (default 1 when platesOn)
 *   beamAlpha: number,            // 0..1 beam intensity (default 1)
 *   showReference: boolean,       // dashed straight line when deflected (default false)
 *   showPumpPort: boolean,        // subtle bottom vacuum stub (default false)
 *   focusId: 'anode'|'cathode'|'holes'|'beam'|'plates'|'screen'|null,
 *   labels: boolean,              // show electrode polarity badges & optional plate signs (default true)
 *   labelSize: number,            // design px for text labels (default 24)
 * }
 */
export function drawDischargeTube(ctx, rect, t, opts = {}) {
  const { x, y, w, h } = rect;
  const light = isLightLab(t);
  const gasKey = CANAL_GASES[opts.gas] ? opts.gas : 'H2';
  const gas = CANAL_GASES[gasKey];
  const beamCol = t[gas.glowKey] ?? t.s4;
  const platesOn = !!opts.platesOn;
  const showPlates = opts.showPlates ?? platesOn;
  const deflectProgress = platesOn ? clamp01(opts.deflectProgress ?? 1) : 0;
  const streamPhase = ((opts.streamPhase ?? 0) % 1 + 1) % 1;
  const beamAlpha = clamp01(opts.beamAlpha ?? 1);
  const focusId = opts.focusId ?? null;
  const showLabels = opts.labels !== false;
  const labelSize = opts.labelSize ?? 24;

  // Geometry inside rect
  const padX = Math.max(22, Math.round(w * 0.055));
  const tubeX = x + padX;
  const tubeW = w - padX * 2;
  const tubeH = Math.min(Math.round(h * 0.56), Math.round(tubeW * 0.34));
  const tubeY = y + Math.round((h - tubeH) * 0.44);
  const tubeCy = tubeY + tubeH / 2;
  const tubeR = tubeH / 2;
  const baseY = y + h - 8;

  const anodeX = tubeX + Math.round(tubeW * 0.13);
  const cathodeX = tubeX + Math.round(tubeW * 0.35);
  const plateX0 = tubeX + Math.round(tubeW * 0.46);
  const plateX1 = tubeX + Math.round(tubeW * 0.77);
  const screenX = tubeX + tubeW - Math.round(tubeR * 0.38);
  const innerTop = tubeY + 9;
  const innerBot = tubeY + tubeH - 9;
  const innerH = innerBot - innerTop;

  // 3 cathode perforation y-centres
  const holeSpread = innerH * 0.24;
  const holeYs = [tubeCy - holeSpread, tubeCy, tubeCy + holeSpread];
  const holeR = Math.max(4.5, Math.min(7.5, innerH * 0.068));

  // Deflection geometry (kept strictly clear of lower (-) plate & lower glass wall for H+ at full bend)
  const plateGapY = innerH * 0.37;
  const topPlateY = tubeCy - plateGapY - 5;
  const botPlateY = tubeCy + plateGapY - 2;
  const maxSafeDrop = Math.max(12, (botPlateY - (holeYs[2] + 8)) * 0.92);
  // Total drop at screen = bendAtPlateEnd * (1 + 2*(screenX - plateX1)/plateLen)
  const plateLen = Math.max(1, plateX1 - plateX0);
  const exitMult = 1 + (2 * Math.max(0, screenX - plateX1)) / plateLen;
  const maxBendAtPlate = (maxSafeDrop / exitMult) * gas.bendFactor * deflectProgress;

  const boxes = {
    tube: { x: tubeX, y: tubeY, w: tubeW, h: tubeH },
    anode: { x: anodeX - 16, y: innerTop, w: 32, h: innerH },
    cathode: { x: cathodeX - 18, y: innerTop, w: 36, h: innerH },
    holes: { x: cathodeX - 16, y: holeYs[0] - 14, w: 32, h: holeSpread * 2 + 28 },
    plates: { x: plateX0 - 8, y: topPlateY - 8, w: plateX1 - plateX0 + 16, h: botPlateY - topPlateY + 24 },
    beam: { x: cathodeX + 10, y: holeYs[0] - 12, w: screenX - cathodeX - 18, h: (botPlateY - 4) - (holeYs[0] - 12) },
    screen: { x: screenX - 20, y: tubeY + 12, w: 34, h: tubeH - 24 },
  };

  ctx.save();

  // 1. Support stands behind the tube
  drawStand(ctx, t, tubeX + tubeW * 0.24, tubeY + tubeH, baseY, light);
  drawStand(ctx, t, tubeX + tubeW * 0.76, tubeY + tubeH, baseY, light);

  // Optional subtle vacuum pump stub underneath anode-cathode zone
  if (opts.showPumpPort) {
    const px = (anodeX + cathodeX) * 0.5;
    const pw = 14;
    const ph = Math.min(28, Math.max(14, baseY - (tubeY + tubeH) - 10));
    rr(ctx, px - pw / 2, tubeY + tubeH - 4, pw, ph, 5);
    ctx.fillStyle = alpha(t.glass, light ? 0.25 : 0.2);
    ctx.fill();
    ctx.strokeStyle = alpha(t.glass, 0.85);
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }

  // 2. External electrode lead wires (left anode lead & cathode lead)
  const wireCol = metalTone(t, light);
  ctx.strokeStyle = darken(wireCol, 0.35);
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(tubeX - 16, tubeCy);
  ctx.lineTo(anodeX, tubeCy);
  ctx.stroke();
  ctx.strokeStyle = wireCol;
  ctx.lineWidth = 3;
  ctx.stroke();

  // 3. Glass tube back body (clipped interior)
  ctx.save();
  stadium(ctx, tubeX, tubeY, tubeW, tubeH);
  // Subtle dark chamber interior so glowing rays pop in BOTH light and dark themes
  const chamberCol = light
    ? mix(t.bgDeep, t.label, 0.16)
    : darken(t.bgDeep, 0.24);
  ctx.fillStyle = alpha(chamberCol, light ? 0.58 : 0.78);
  ctx.fill();
  ctx.clip();

  // Inner cylindrical shade (darker bottom-right, soft glass tint)
  const cylGrad = ctx.createLinearGradient(0, tubeY, 0, tubeY + tubeH);
  cylGrad.addColorStop(0, alpha(lighten(t.glass, 0.3), light ? 0.26 : 0.16));
  cylGrad.addColorStop(0.25, alpha(t.glass, 0.04));
  cylGrad.addColorStop(0.82, alpha(darken(t.glass, 0.3), 0.14));
  cylGrad.addColorStop(1, alpha(darken(t.bgDeep, 0.45), light ? 0.22 : 0.38));
  ctx.fillStyle = cylGrad;
  ctx.fillRect(tubeX, tubeY, tubeW, tubeH);

  // Soft gas ionization glow in anode -> cathode chamber
  if (beamAlpha > 0.01) {
    const ionGrad = ctx.createLinearGradient(anodeX, 0, cathodeX, 0);
    ionGrad.addColorStop(0, alpha(beamCol, 0.08 * beamAlpha));
    ionGrad.addColorStop(0.55, alpha(beamCol, 0.22 * beamAlpha));
    ionGrad.addColorStop(1, alpha(beamCol, 0.32 * beamAlpha));
    ctx.fillStyle = ionGrad;
    ctx.fillRect(anodeX, innerTop, cathodeX - anodeX, innerH);
  }

  // Optional electric field subtle vertical arrows between charged plates
  if (showPlates && platesOn && deflectProgress > 0.05) {
    const fieldAlpha = 0.26 * deflectProgress;
    ctx.strokeStyle = alpha(t.warning ?? t.gold, fieldAlpha);
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    for (let i = 0; i < 4; i++) {
      const fx = plateX0 + (plateX1 - plateX0) * ((i + 0.5) / 4);
      ctx.beginPath();
      ctx.moveTo(fx, topPlateY + 14);
      ctx.lineTo(fx, botPlateY - 6);
      ctx.stroke();
    }
    ctx.setLineDash([]);
  }

  // Optional straight-through reference dashed line when deflected
  if (opts.showReference && deflectProgress > 0.05) {
    ctx.strokeStyle = alpha(t.label, light ? 0.35 : 0.32);
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.moveTo(cathodeX + 8, tubeCy);
    ctx.lineTo(screenX, tubeCy);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // 4. Anode (+ left) solid metal disc
  const anodeW = 12;
  const anodeH = innerH * 0.62;
  const posCol = t.proton ?? t.s6;
  rr(ctx, anodeX - anodeW / 2, tubeCy - anodeH / 2, anodeW, anodeH, 5);
  ctx.fillStyle = mix(wireCol, posCol, 0.28);
  ctx.fill();
  ctx.fillStyle = alpha(lighten(wireCol, 0.4), 0.55);
  ctx.fillRect(anodeX - anodeW / 2 + 2, tubeCy - anodeH / 2 + 4, 3, anodeH - 8);
  ctx.strokeStyle = darken(posCol, 0.35);
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // 5. Canal rays: anode -> cathode ions + 3 glowing streams through cathode holes -> right screen
  const spotYs = [];
  if (beamAlpha > 0.01) {
    // Ion drift streams between anode and cathode holes
    for (let hIdx = 0; hIdx < holeYs.length; hIdx++) {
      const hy = holeYs[hIdx];
      ctx.strokeStyle = alpha(beamCol, 0.24 * beamAlpha);
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(anodeX + 8, tubeCy + (hy - tubeCy) * 0.55);
      ctx.lineTo(cathodeX, hy);
      ctx.stroke();

      // Animated ions moving left -> right toward cathode holes
      for (let k = 0; k < 2; k++) {
        const u = (streamPhase + k * 0.5 + hIdx * 0.17) % 1;
        const ix = anodeX + 10 + (cathodeX - anodeX - 14) * u;
        const iy = tubeCy + (hy - tubeCy) * (0.55 + 0.45 * u);
        ctx.beginPath();
        ctx.arc(ix, iy, 3.2, 0, TAU);
        ctx.fillStyle = alpha(lighten(beamCol, 0.3), 0.85 * beamAlpha);
        ctx.fill();
      }
    }

    // 3 canal-ray beams passing LEFT -> RIGHT through cathode holes and bending downward
    const steps = 28;
    for (let hIdx = 0; hIdx < holeYs.length; hIdx++) {
      const hy = holeYs[hIdx];
      const pts = [];
      for (let s = 0; s <= steps; s++) {
        pts.push(streamPoint(s / steps, cathodeX + 2, screenX, hy, plateX0, plateX1, maxBendAtPlate));
      }
      const endPt = pts[pts.length - 1];
      spotYs.push(endPt.y);

      // Soft outer glow bloom
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let s = 1; s < pts.length; s++) ctx.lineTo(pts[s].x, pts[s].y);
      ctx.strokeStyle = alpha(beamCol, (light ? 0.34 : 0.42) * beamAlpha);
      ctx.lineWidth = 11;
      ctx.lineCap = 'round';
      ctx.stroke();

      // Bright core stream
      ctx.strokeStyle = alpha(lighten(beamCol, 0.22), 0.92 * beamAlpha);
      ctx.lineWidth = 4.2;
      ctx.stroke();

      // Animated luminous positive-ion pulses gliding left -> right along the curved stream
      const pulseCount = 4;
      for (let p = 0; p < pulseCount; p++) {
        const u = (streamPhase + p / pulseCount + hIdx * 0.13) % 1;
        const pt = streamPoint(u, cathodeX + 4, screenX - 2, hy, plateX0, plateX1, maxBendAtPlate);
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 4.2, 0, TAU);
        ctx.fillStyle = alpha(lighten(beamCol, 0.55), 0.95 * beamAlpha);
        ctx.fill();
      }

      // Glowing impact spot on right glass wall
      const spotGrad = ctx.createRadialGradient(endPt.x, endPt.y, 1, endPt.x, endPt.y, 13);
      spotGrad.addColorStop(0, alpha(lighten(beamCol, 0.55), 0.95 * beamAlpha));
      spotGrad.addColorStop(0.45, alpha(beamCol, 0.6 * beamAlpha));
      spotGrad.addColorStop(1, alpha(beamCol, 0));
      ctx.fillStyle = spotGrad;
      ctx.beginPath();
      ctx.arc(endPt.x, endPt.y, 13, 0, TAU);
      ctx.fill();
    }
  }

  // 6. Perforated Cathode (- mid-left) with 3 crisp visible holes (drawn over seam so rays clearly thread through)
  const cathW = 14;
  const negCol = t.electron ?? t.s1;
  const cathBody = mix(wireCol, negCol, 0.28);
  const cathRim = darken(negCol, 0.36);

  // Draw solid metallic segments between and around the 3 holes
  const segBounds = [
    [innerTop + 3, holeYs[0] - holeR],
    [holeYs[0] + holeR, holeYs[1] - holeR],
    [holeYs[1] + holeR, holeYs[2] - holeR],
    [holeYs[2] + holeR, innerBot - 3],
  ];
  for (const [sy0, sy1] of segBounds) {
    const sh = Math.max(2, sy1 - sy0);
    rr(ctx, cathodeX - cathW / 2, sy0, cathW, sh, 3.5);
    ctx.fillStyle = cathBody;
    ctx.fill();
    ctx.fillStyle = alpha(lighten(cathBody, 0.35), 0.55);
    ctx.fillRect(cathodeX - cathW / 2 + 2, sy0 + 2, 3, Math.max(1, sh - 4));
    ctx.strokeStyle = cathRim;
    ctx.lineWidth = 2.2;
    ctx.stroke();
  }
  // Hole rim highlights (3 clear circular apertures)
  for (const hy of holeYs) {
    ctx.beginPath();
    ctx.ellipse(cathodeX, hy, 4.5, holeR, 0, 0, TAU);
    ctx.strokeStyle = alpha(lighten(beamCol, 0.35), beamAlpha > 0.1 ? 0.85 : 0.45);
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // 7. Optional Deflection Plates (+ top, - bottom)
  if (showPlates) {
    const pThick = 9;
    const pW = plateX1 - plateX0;
    const topCol = platesOn ? posCol : wireCol;
    const botCol = platesOn ? negCol : wireCol;

    // Upper (+) plate
    rr(ctx, plateX0, topPlateY, pW, pThick, 4.5);
    ctx.fillStyle = mix(wireCol, topCol, platesOn ? 0.55 : 0.12);
    ctx.fill();
    ctx.fillStyle = alpha(lighten(topCol, 0.35), 0.55);
    ctx.fillRect(plateX0 + 5, topPlateY + 1.5, pW - 10, 2);
    ctx.strokeStyle = darken(topCol, 0.35);
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Lower (-) plate
    rr(ctx, plateX0, botPlateY, pW, pThick, 4.5);
    ctx.fillStyle = mix(wireCol, botCol, platesOn ? 0.55 : 0.12);
    ctx.fill();
    ctx.fillStyle = alpha(lighten(botCol, 0.35), 0.55);
    ctx.fillRect(plateX0 + 5, botPlateY + 1.5, pW - 10, 2);
    ctx.strokeStyle = darken(botCol, 0.35);
    ctx.lineWidth = 2.2;
    ctx.stroke();
  }

  // 8. Front glass specular highlight streak (top-left Quill glass)
  ctx.beginPath();
  rr(ctx, tubeX + tubeR * 0.65, tubeY + 7, tubeW - tubeR * 1.3, 8, 4);
  ctx.fillStyle = alpha(lighten(t.glass, 0.65), light ? 0.65 : 0.34);
  ctx.fill();

  ctx.restore(); // end interior clip

  // Outer chunky glass wall rim
  stadium(ctx, tubeX, tubeY, tubeW, tubeH);
  ctx.strokeStyle = darken(t.glass, light ? 0.18 : 0.1);
  ctx.lineWidth = 3.5;
  ctx.stroke();

  // Subtle inner rim highlight
  stadium(ctx, tubeX + 2.5, tubeY + 2.5, tubeW - 5, tubeH - 5);
  ctx.strokeStyle = alpha(lighten(t.glass, 0.45), light ? 0.55 : 0.35);
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // 9. Focus halo (if requested)
  if (focusId && boxes[focusId]) {
    const fb = boxes[focusId];
    drawFocusHalo(ctx, t, fb.x, fb.y, fb.w, fb.h, 14);
  }

  // 10. Polarity badges (+ anode left, - cathode mid-left, optional + / - plates)
  if (showLabels) {
    const badgeR = Math.max(13, Math.round(labelSize * 0.58));
    drawPolarityBadge(ctx, t, anodeX, tubeY - badgeR - 7, +1, badgeR, labelSize);
    drawPolarityBadge(ctx, t, cathodeX, tubeY - badgeR - 7, -1, badgeR, labelSize);
    if (showPlates) {
      const pMidX = (plateX0 + plateX1) * 0.5;
      drawPolarityBadge(ctx, t, pMidX, tubeY - badgeR - 7, +1, Math.max(12, badgeR - 1), labelSize - 2);
      drawPolarityBadge(ctx, t, pMidX, tubeY + tubeH + badgeR + 7, -1, Math.max(12, badgeR - 1), labelSize - 2);
    }
  }

  ctx.restore();
  return {
    boxes,
    spotY: spotYs.length ? spotYs[1] : tubeCy,
    spotYs,
    bendPx: maxBendAtPlate * exitMult,
    gas,
  };
}
