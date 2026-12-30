/**
 * PathwayMetabolismBench.js — Illustrated interactive Agro-Ecology, Organelles & Tissues Lab (SimScene + SimLook).
 *
 * Designed for W=680 x H=520 using CoAuthor's illustrated kit helpers (SimScene, SimLook):
 *   All 6 flagship illustrated presets:
 *     1. 'apiculture-pollination' -> Sunlit mustard-crop farm with wooden bee hives, animated honeybees
 *                                    flying hive <-> blossoms, live Honey Yield & Crop Pollination Boost meters,
 *                                    and interactive "Add Bee Hives" toggle + colony slider.
 *     2. 'composite-fish'         -> Cross-section of a 3-zone freshwater pond (Surface Catla, Middle Rohu,
 *                                    Bottom Mrigal) with animated swimming fish, ripples, aquatic plants, and
 *                                    "Single Species (Crowded)" vs "Composite 3-Zone Culture" toggle.
 *     3. 'fertiliser-humus'       -> 10-year soil cross-section comparing Chemical-Only NPK (pale cracked
 *                                    depleted soil, 0 earthworms) vs Manure + Humus (dark rich crumbly soil,
 *                                    animated earthworms, deep roots, moisture droplets) + Year 1->10 slider.
 *     4. 'plant-mitochondria'     -> Sunlit/moonlit organic cutaway Plant Cell with detailed Chloroplast
 *                                    (double membrane, stacked thylakoid grana + lamellae) & Mitochondrion
 *                                    (folded coral-amber cristae, 24/7 ATP sparks) + Day/Night toggle & meters.
 *     5. 'xylem-phloem'           -> Botanical Plant Stem Cutaway (leaf canopy, woody stem, soil & roots)
 *                                    with dead lignified spiral Xylem (water UP) & living Phloem sieve tubes +
 *                                    nucleated Companion Cells (sugar UP/DOWN) + Switch Sink toggle.
 *     6. 'tendon-ligament'        -> Medical-atlas Human Joint Illustration (shaded ivory bones, glossy
 *                                    cartilage caps, striated bulging muscle, pearlescent Tendon, elastic
 *                                    teal-gold Ligament cross-bands) + Flex slider & Highlight toggle.
 *
 * Control: `pathwayAction` in ['basal-state', 'couple-or-perturb', 'steady-balance'].
 */
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  W, H, rr, drawBackdrop, drawFloor, drawShadow, pill, alpha, darken, lighten, mix,
  clamp, clamp01, lerp, font, inkOn, Burst,
} from 'simulations/base/kit/SimLook.js';
import { emitObservation } from 'simulations/base/SceneWorlds.js';

const BENCH_Y = 404;
const ACTIONS = ['basal-state', 'couple-or-perturb', 'steady-balance'];

// ---------------------------------------------------------------------------
// Small illustrated vector drawing helpers (flat Kurzgesagt / Duolingo style)
// ---------------------------------------------------------------------------

function drawCheckIcon(ctx, x, y, r, col) {
  ctx.save();
  ctx.strokeStyle = col;
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x - r * 0.55, y + r * 0.05);
  ctx.lineTo(x - r * 0.12, y + r * 0.48);
  ctx.lineTo(x + r * 0.62, y - r * 0.42);
  ctx.stroke();
  ctx.restore();
}

function drawMeterBar(ctx, c, x, y, w, h, frac, fillCol, label, valueText) {
  const f = clamp01(frac);
  ctx.save();
  ctx.font = font(c, 800, 11);
  ctx.fillStyle = c.label;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'bottom';
  ctx.fillText(label, x, y - 4);
  ctx.textAlign = 'right';
  ctx.fillStyle = darken(fillCol, 0.16);
  ctx.fillText(valueText, x + w, y - 4);

  rr(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = alpha(c.stroke, 0.24);
  ctx.fill();

  const fw = f > 0.01 ? Math.max(h, w * f) : 0;
  if (fw > 0) {
    rr(ctx, x, y, fw, h, h / 2);
    ctx.fillStyle = fillCol;
    ctx.fill();
    ctx.strokeStyle = darken(fillCol, 0.22);
    ctx.lineWidth = 1.5;
    ctx.stroke();
    // Flat gloss stripe
    ctx.strokeStyle = alpha('#ffffff', 0.48);
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x + h * 0.55, y + h * 0.32);
    ctx.lineTo(x + Math.max(h * 0.6, fw - h * 0.55), y + h * 0.32);
    ctx.stroke();
  }
  ctx.restore();
}

function drawWoodenHive(ctx, c, x, y, scale = 1, active = true) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  drawShadow(ctx, c, 0, 26, 26, 5);

  // Wooden stand legs
  ctx.fillStyle = '#78350f';
  rr(ctx, -20, 14, 7, 13, 2);
  ctx.fill();
  rr(ctx, 13, 14, 7, 13, 2);
  ctx.fill();

  // Base landing board
  rr(ctx, -25, 10, 50, 7, 3);
  ctx.fillStyle = '#92400e';
  ctx.fill();
  ctx.strokeStyle = '#451a03';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Stacked Langstroth hive boxes (3 tiers)
  const boxColors = ['#f59e0b', '#fbbf24', '#f59e0b'];
  for (let i = 0; i < 3; i++) {
    const by = -4 - i * 13;
    rr(ctx, -21, by, 42, 14, 3);
    ctx.fillStyle = active ? boxColors[i] : '#d6d3d1';
    ctx.fill();
    ctx.strokeStyle = active ? '#78350f' : '#78716c';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    // Hand-hold notch
    rr(ctx, -7, by + 4.5, 14, 4, 2);
    ctx.fillStyle = active ? '#b45309' : '#a8a29e';
    ctx.fill();
  }

  // Dark entrance slit at bottom
  rr(ctx, -10, 6.5, 20, 4, 1.5);
  ctx.fillStyle = '#292524';
  ctx.fill();

  // Pitched roof
  ctx.beginPath();
  ctx.moveTo(-26, -30);
  ctx.lineTo(0, -44);
  ctx.lineTo(26, -30);
  ctx.closePath();
  ctx.fillStyle = active ? '#b45309' : '#a8a29e';
  ctx.fill();
  ctx.strokeStyle = '#451a03';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  // Roof highlight
  ctx.strokeStyle = alpha('#fef3c7', 0.5);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-18, -32);
  ctx.lineTo(0, -41);
  ctx.stroke();

  ctx.restore();
}

function drawHoneybee(ctx, x, y, angle, t, seed = 0, hasPollen = true) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);

  // Fluttering translucent wings
  const flap = Math.sin(t * 36 + seed * 3.1) * 0.35;
  ctx.save();
  ctx.translate(1, -4);
  ctx.rotate(-0.45 + flap);
  ctx.beginPath();
  ctx.ellipse(0, -4, 4.2, 7.2, 0, 0, Math.PI * 2);
  ctx.fillStyle = alpha('#ffffff', 0.82);
  ctx.fill();
  ctx.strokeStyle = alpha('#94a3b8', 0.7);
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.translate(-3, -4);
  ctx.rotate(0.25 - flap);
  ctx.beginPath();
  ctx.ellipse(0, -3.5, 3.4, 6.0, 0, 0, Math.PI * 2);
  ctx.fillStyle = alpha('#e0f2fe', 0.78);
  ctx.fill();
  ctx.strokeStyle = alpha('#94a3b8', 0.6);
  ctx.lineWidth = 0.9;
  ctx.stroke();
  ctx.restore();

  // Plump oval bee body
  ctx.beginPath();
  ctx.ellipse(0, 0, 8.5, 5.2, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#facc15';
  ctx.fill();
  ctx.strokeStyle = '#1c1917';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Black stripes clipped inside body
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(0, 0, 8.2, 4.9, 0, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = '#1c1917';
  ctx.fillRect(-5.2, -6, 2.5, 12);
  ctx.fillRect(-0.8, -6, 2.5, 12);
  ctx.fillRect(4.8, -6, 4.2, 12); // dark head
  ctx.restore();

  // Cute eye dot
  ctx.beginPath();
  ctx.arc(6.5, -1.2, 1.1, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();

  // Golden pollen basket on hind leg
  if (hasPollen) {
    ctx.beginPath();
    ctx.arc(-2.5, 5.2, 2.3, 0, Math.PI * 2);
    ctx.fillStyle = '#f59e0b';
    ctx.fill();
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = 0.8;
    ctx.stroke();
  }

  ctx.restore();
}

function drawMustardPlant(ctx, x, y, scale, sway, bloomRichness = 1, showPods = true) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  const tipX = sway * 5;

  // Stem
  ctx.strokeStyle = '#15803d';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(tipX * 0.4, -22, tipX, -44);
  ctx.stroke();

  // Lush leaves
  ctx.fillStyle = '#22c55e';
  ctx.strokeStyle = '#14532d';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.ellipse(-8 + tipX * 0.25, -16, 8, 4.2, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.ellipse(9 + tipX * 0.35, -24, 8, 4.2, 0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Seed pods when pollinated
  if (showPods && bloomRichness > 0.45) {
    ctx.strokeStyle = '#65a30d';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(tipX * 0.65, -30);
    ctx.lineTo(tipX * 0.65 - 9, -37);
    ctx.moveTo(tipX * 0.72, -33);
    ctx.lineTo(tipX * 0.72 + 10, -40);
    ctx.stroke();
  }

  // Yellow mustard blossom cluster (4-petal florets)
  const nFlorets = bloomRichness > 0.65 ? 3 : 2;
  const offsets = [[0, -46], [-8, -39], [8, -40]];
  for (let i = 0; i < nFlorets; i++) {
    const fx = tipX + offsets[i][0];
    const fy = offsets[i][1];
    const r = (i === 0 ? 5.2 : 4.2) * (0.82 + 0.28 * bloomRichness);
    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = '#ca8a04';
    ctx.lineWidth = 1;
    for (let p = 0; p < 4; p++) {
      const a = (p * Math.PI) / 2 + 0.35;
      ctx.beginPath();
      ctx.arc(fx + Math.cos(a) * r * 0.62, fy + Math.sin(a) * r * 0.62, r * 0.56, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(fx, fy, r * 0.34, 0, Math.PI * 2);
    ctx.fillStyle = '#ea580c';
    ctx.fill();
  }

  ctx.restore();
}

function drawFish(ctx, x, y, dir, species, t, seed = 0, scale = 1) {
  // species: 'catla' (surface, plump silvery-blue), 'rohu' (middle, olive-silver + coral fins), 'mrigal' (bottom, slender bronze-gold)
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir * scale, scale);

  const wag = Math.sin(t * 7.5 + seed * 2.3) * 3.8;
  const spec = species === 'catla'
    ? { rx: 21, ry: 12.5, body: '#38bdf8', belly: '#e0f2fe', fin: '#0284c7', rim: '#0c4a6e', mouthY: -2 }
    : species === 'rohu'
      ? { rx: 22, ry: 9.8, body: '#34d399', belly: '#ecfdf5', fin: '#fb7185', rim: '#065f46', mouthY: 0.5 }
      : { rx: 23, ry: 7.8, body: '#f59e0b', belly: '#fef3c7', fin: '#d97706', rim: '#78350f', mouthY: 3.2 };

  // Swishing forked tail fin
  ctx.beginPath();
  ctx.moveTo(-spec.rx + 2, 0);
  ctx.lineTo(-spec.rx - 13, -9 + wag);
  ctx.lineTo(-spec.rx - 8, wag * 0.4);
  ctx.lineTo(-spec.rx - 13, 9 + wag);
  ctx.closePath();
  ctx.fillStyle = spec.fin;
  ctx.fill();
  ctx.strokeStyle = spec.rim;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Dorsal fin
  ctx.beginPath();
  ctx.moveTo(-6, -spec.ry + 1);
  ctx.quadraticCurveTo(2, -spec.ry - 9, 9, -spec.ry + 2);
  ctx.closePath();
  ctx.fillStyle = spec.fin;
  ctx.fill();
  ctx.strokeStyle = spec.rim;
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Lower pectoral fin
  ctx.beginPath();
  ctx.ellipse(2, spec.ry - 1, 6.5, 3.2, 0.35, 0, Math.PI * 2);
  ctx.fillStyle = spec.fin;
  ctx.fill();
  ctx.strokeStyle = spec.rim;
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Main body
  ctx.beginPath();
  ctx.ellipse(0, 0, spec.rx, spec.ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = spec.body;
  ctx.fill();

  // Lighter lower belly highlight clipped to body
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(0, 0, spec.rx - 0.5, spec.ry - 0.5, 0, 0, Math.PI * 2);
  ctx.clip();
  ctx.beginPath();
  ctx.ellipse(2, spec.ry * 0.72, spec.rx * 0.9, spec.ry * 0.65, 0, 0, Math.PI * 2);
  ctx.fillStyle = spec.belly;
  ctx.fill();
  ctx.restore();

  // Body outline
  ctx.beginPath();
  ctx.ellipse(0, 0, spec.rx, spec.ry, 0, 0, Math.PI * 2);
  ctx.strokeStyle = spec.rim;
  ctx.lineWidth = 1.8;
  ctx.stroke();

  // Gill curve
  ctx.beginPath();
  ctx.arc(spec.rx * 0.42, 0, spec.ry * 0.62, Math.PI * 0.65, Math.PI * 1.35);
  ctx.strokeStyle = spec.rim;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Eye
  ctx.beginPath();
  ctx.arc(spec.rx * 0.62, -spec.ry * 0.22, 3.2, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.strokeStyle = spec.rim;
  ctx.lineWidth = 1.1;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(spec.rx * 0.66, -spec.ry * 0.22, 1.6, 0, Math.PI * 2);
  ctx.fillStyle = '#0f172a';
  ctx.fill();

  // Mouth / barbel detail (upturned for Catla, downward + barbel for Mrigal)
  ctx.strokeStyle = spec.rim;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(spec.rx - 1, spec.mouthY);
  ctx.lineTo(spec.rx - 6, spec.mouthY + (species === 'catla' ? 2 : -1));
  ctx.stroke();
  if (species === 'mrigal') {
    ctx.beginPath();
    ctx.moveTo(spec.rx - 3, spec.mouthY + 1);
    ctx.quadraticCurveTo(spec.rx + 2, spec.mouthY + 6, spec.rx - 1, spec.mouthY + 8);
    ctx.stroke();
  }

  ctx.restore();
}

function drawEarthworm(ctx, x, y, len, t, seed = 0) {
  ctx.save();
  const steps = 22;
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const wx = x + u * len;
    const wy = y + Math.sin(u * Math.PI * 2.1 + t * 3.2 + seed) * 5.4;
    pts.push({ x: wx, y: wy });
  }

  const traceBody = (offsetY = 0) => {
    ctx.beginPath();
    for (let i = 0; i < pts.length; i++) {
      if (i === 0) ctx.moveTo(pts[i].x, pts[i].y + offsetY);
      else ctx.lineTo(pts[i].x, pts[i].y + offsetY);
    }
  };

  // Soft burrow drop shadow
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(15, 6, 2, 0.45)';
  ctx.lineWidth = 10.2;
  traceBody(1.6);
  ctx.stroke();

  // Deep berry-plum outer outline
  ctx.strokeStyle = '#881337';
  ctx.lineWidth = 9.2;
  traceBody(0);
  ctx.stroke();

  // Plump pink-coral body fill
  ctx.strokeStyle = '#fb7185';
  ctx.lineWidth = 6.6;
  traceBody(0);
  ctx.stroke();

  // Subtle warmer coral underside tone
  ctx.strokeStyle = '#f43f5e';
  ctx.lineWidth = 2.6;
  traceBody(1.2);
  ctx.stroke();

  // Segmented ring creases perpendicular to spine
  ctx.strokeStyle = 'rgba(136, 19, 55, 0.46)';
  ctx.lineWidth = 1.1;
  for (let i = 2; i < pts.length - 1; i += 2) {
    const pPrev = pts[i - 1];
    const pCurr = pts[i];
    const pNext = pts[i + 1];
    const dx = pNext.x - pPrev.x;
    const dy = pNext.y - pPrev.y;
    const d = Math.hypot(dx, dy) || 1;
    const nx = -dy / d;
    const ny = dx / d;
    ctx.beginPath();
    ctx.moveTo(pCurr.x - nx * 2.9, pCurr.y - ny * 2.9);
    ctx.lineTo(pCurr.x + nx * 2.9, pCurr.y + ny * 2.9);
    ctx.stroke();
  }

  // Plump lighter-pink clitellum saddle band
  const cIdx = Math.round(steps * 0.34);
  const cp = pts[cIdx];
  const cpNext = pts[Math.min(steps, cIdx + 1)];
  const cAng = Math.atan2(cpNext.y - cp.y, cpNext.x - cp.x);
  ctx.save();
  ctx.translate(cp.x, cp.y);
  ctx.rotate(cAng);
  ctx.beginPath();
  ctx.ellipse(0, 0, 4.6, 4.1, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#fecdd3';
  ctx.fill();
  ctx.strokeStyle = '#be123c';
  ctx.lineWidth = 1.1;
  ctx.stroke();
  ctx.restore();

  // Glossy specular highlight along upper ridge
  ctx.strokeStyle = 'rgba(255, 241, 242, 0.72)';
  ctx.lineWidth = 1.6;
  traceBody(-1.6);
  ctx.stroke();

  // Cute tiny eye & rosy cheek at head end (right tip)
  const head = pts[pts.length - 1];
  ctx.beginPath();
  ctx.arc(head.x - 1.2, head.y - 0.9, 1.1, 0, Math.PI * 2);
  ctx.fillStyle = '#3b0720';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(head.x - 1.5, head.y - 1.2, 0.4, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();

  ctx.restore();
}

function drawCropShoot(ctx, x, y, height, health, sway) {
  // health: 0 (wilted yellowing dry stalk) to 1 (lush vibrant green wheat/maize with golden grain head)
  ctx.save();
  ctx.translate(x, y);

  const wilt = clamp01(1 - health);
  const stemBase = mix('#926227', '#15803d', health);
  const stemHi = mix('#d6a84f', '#4ade80', health);
  const leafCol = mix('#d4a72c', '#22c55e', health);
  const leafHi = mix('#ebd07c', '#86efac', health);
  const rimCol = mix('#6e4815', '#14532d', health);

  // Wilted stalks droop sideways; healthy stalks stand tall & gently sway
  const droopX = wilt * 11 * (sway >= 0 ? 1 : -1) + sway * (1.8 + health * 3.8);
  const topY = -height * (1 - wilt * 0.14);
  const midX = droopX * 0.42;
  const midY = topY * 0.52;

  // Helper for curved botanical leaf blade (tapered bezier)
  const drawBlade = (bx, by, dir, bLen, bWid, lift, droop) => {
    const tipX = bx + dir * bLen;
    const tipY = by - lift + droop;
    const ctrl1X = bx + dir * bLen * 0.45;
    const ctrl1Y = by - lift * 1.35 - bWid;
    const ctrl2X = bx + dir * bLen * 0.52;
    const ctrl2Y = by - lift * 0.6 + bWid * 0.9 + droop * 0.35;

    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.quadraticCurveTo(ctrl1X, ctrl1Y, tipX, tipY);
    ctx.quadraticCurveTo(ctrl2X, ctrl2Y, bx, by + 1.5);
    ctx.closePath();

    const lg = ctx.createLinearGradient(bx, by, tipX, tipY);
    lg.addColorStop(0, leafCol);
    lg.addColorStop(1, leafHi);
    ctx.fillStyle = lg;
    ctx.fill();
    ctx.strokeStyle = rimCol;
    ctx.lineWidth = 1.05;
    ctx.stroke();

    // Subtle central midrib vein
    ctx.beginPath();
    ctx.moveTo(bx, by + 0.5);
    ctx.quadraticCurveTo(bx + dir * bLen * 0.48, by - lift * 0.95 + droop * 0.18, tipX, tipY);
    ctx.strokeStyle = alpha(rimCol, 0.45);
    ctx.lineWidth = 0.7;
    ctx.stroke();
  };

  // Lower & mid alternating leaf blades (drooping when wilted, arching vigorously when healthy)
  const bLen1 = 11 + health * 11;
  const bLen2 = 10 + health * 10;
  const droopAmt = wilt * 11;
  const liftAmt = health * 10 + 1;

  drawBlade(midX * 0.45, topY * 0.28, -1, bLen1, 3.0 + health * 1.4, liftAmt * 0.7, droopAmt);
  drawBlade(midX * 0.72, topY * 0.48, 1, bLen1 * 0.95, 2.8 + health * 1.4, liftAmt * 0.85, droopAmt * 0.95);
  drawBlade(midX * 0.95, topY * 0.68, -1, bLen2, 2.4 + health * 1.2, liftAmt, droopAmt * 0.85);
  if (health > 0.42) {
    drawBlade(droopX * 0.82, topY * 0.80, 1, bLen2 * 0.82, 2.2 + health * 1.0, liftAmt * 1.05, droopAmt * 0.5);
  }

  // Main stalk with sunlit edge highlight
  ctx.lineCap = 'round';
  ctx.strokeStyle = rimCol;
  ctx.lineWidth = 3.8 + health * 1.6;
  ctx.beginPath();
  ctx.moveTo(0, 1);
  ctx.quadraticCurveTo(midX, midY, droopX, topY);
  ctx.stroke();

  ctx.strokeStyle = stemBase;
  ctx.lineWidth = 2.5 + health * 1.2;
  ctx.stroke();

  ctx.strokeStyle = alpha(stemHi, 0.75);
  ctx.lineWidth = 1.0;
  ctx.beginPath();
  ctx.moveTo(-0.6, 0);
  ctx.quadraticCurveTo(midX - 0.6, midY, droopX - 0.5, topY);
  ctx.stroke();

  // Golden wheat/maize grain head on thriving stalks (or tiny shriveled brown tip when wilted)
  if (health > 0.48) {
    const headScale = clamp01((health - 0.45) / 0.55);
    const tilt = Math.atan2(droopX - midX, -(topY - midY)) * 0.45;
    ctx.save();
    ctx.translate(droopX, topY);
    ctx.rotate(tilt);

    // Delicate golden awns (whiskers) at top of wheat ear
    ctx.strokeStyle = alpha('#eab308', 0.85);
    ctx.lineWidth = 0.85;
    for (let a = -2; a <= 2; a++) {
      ctx.beginPath();
      ctx.moveTo(a * 1.3, -10 * headScale);
      ctx.lineTo(a * 2.4, -18 * headScale - Math.abs(a) * 0.6);
      ctx.stroke();
    }

    // Layered plump golden kernels
    const rows = 4;
    for (let r = 0; r < rows; r++) {
      const ky = -2 - r * (3.2 * headScale);
      const kw = (2.6 - r * 0.25) * (0.7 + 0.3 * headScale);
      const kh = (3.6 - r * 0.2) * (0.7 + 0.3 * headScale);
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.ellipse(side * (1.8 * headScale), ky, kw, kh, side * 0.32, 0, Math.PI * 2);
        ctx.fillStyle = r % 2 === 0 ? '#facc15' : '#eab308';
        ctx.fill();
        ctx.strokeStyle = '#a16207';
        ctx.lineWidth = 0.85;
        ctx.stroke();
      }
    }
    // Bright top kernel highlight
    ctx.beginPath();
    ctx.ellipse(0, -2 - rows * (3.1 * headScale), 2.1 * headScale, 3.3 * headScale, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#fef08a';
    ctx.fill();
    ctx.strokeStyle = '#a16207';
    ctx.lineWidth = 0.85;
    ctx.stroke();
    ctx.restore();
  } else {
    // Shriveled dry tip on wilted chemical stalk
    ctx.beginPath();
    ctx.ellipse(droopX, topY - 2, 2.2, 4.2, wilt * 0.55, 0, Math.PI * 2);
    ctx.fillStyle = '#b48a3e';
    ctx.fill();
    ctx.strokeStyle = '#6e4815';
    ctx.lineWidth = 0.9;
    ctx.stroke();
  }

  ctx.restore();
}

function drawRootSystem(ctx, x, y, depth, spread, health) {
  ctx.save();
  ctx.lineCap = 'round';
  const mainCol = mix('#b8aa96', '#fef3c7', health);
  const fineCol = mix('#a89b86', '#fde68a', health);
  const branches = health > 0.55 ? 6 : (health > 0.35 ? 4 : 2);

  for (let i = 0; i < branches; i++) {
    const f = branches === 1 ? 0 : (i / (branches - 1) - 0.5) * 2;
    const lenFactor = 0.68 + 0.32 * (1 - Math.abs(f));
    const endX = x + f * spread * (0.85 + 0.25 * Math.sin(i * 1.7));
    const endY = y + depth * lenFactor;
    const ctrlX = x + f * spread * 0.45 + Math.sin(i * 2.3) * 4;
    const ctrlY = y + depth * 0.45 * lenFactor;

    // Primary root
    ctx.strokeStyle = alpha(mainCol, 0.88);
    ctx.lineWidth = 1.4 + health * 1.1 - Math.abs(f) * 0.35;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(ctrlX, ctrlY, endX, endY);
    ctx.stroke();

    // Lush secondary & tertiary fibrous root hairs when healthy
    if (health > 0.45) {
      const subCount = health > 0.7 ? 3 : 2;
      ctx.strokeStyle = alpha(fineCol, 0.62);
      ctx.lineWidth = 0.85;
      for (let j = 1; j <= subCount; j++) {
        const u = j / (subCount + 0.7);
        const rx = (1 - u) * (1 - u) * x + 2 * (1 - u) * u * ctrlX + u * u * endX;
        const ry = (1 - u) * (1 - u) * y + 2 * (1 - u) * u * ctrlY + u * u * endY;
        const dir = (i + j) % 2 === 0 ? 1 : -1;
        const subLen = (7 + health * 9) * (1 - u * 0.35);
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.quadraticCurveTo(rx + dir * subLen * 0.55, ry + subLen * 0.3, rx + dir * subLen, ry + subLen * 0.75);
        ctx.stroke();
      }
    }
  }
  ctx.restore();
}

// ---------------------------------------------------------------------------
// High-craft Biological Illustration Helpers (Organelles, Vascular, Anatomy)
// ---------------------------------------------------------------------------

function traceCapsule(ctx, cx, cy, rx, ry, pw = 3.1, steps = 64) {
  ctx.beginPath();
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    const cs = Math.cos(a), sn = Math.sin(a);
    const x = cx + Math.sign(cs) * Math.pow(Math.abs(cs), 2 / pw) * rx;
    const y = cy + Math.sign(sn) * Math.pow(Math.abs(sn), 2 / pw) * ry;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function drawAtpSpark(ctx, x, y, r, glow = 1) {
  ctx.save();
  ctx.translate(x, y);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 2.2);
  g.addColorStop(0, alpha('#fef08a', 0.9 * glow));
  g.addColorStop(0.5, alpha('#f59e0b', 0.45 * glow));
  g.addColorStop(1, alpha('#f59e0b', 0));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, r * 2.2, 0, Math.PI * 2);
  ctx.fill();

  // Crisp 4-point starburst
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const rad = i % 2 === 0 ? r * 1.35 : r * 0.45;
    const px = Math.cos(a) * rad, py = Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = '#fef9c3';
  ctx.fill();
  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();
}

function drawGlucoseOrb(ctx, x, y, r, alphaVal = 1) {
  ctx.save();
  ctx.globalAlpha = clamp01(alphaVal);
  const halo = ctx.createRadialGradient(x, y, 0, x, y, r * 2.1);
  halo.addColorStop(0, alpha('#fde047', 0.75));
  halo.addColorStop(1, alpha('#f59e0b', 0));
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(x, y, r * 2.1, 0, Math.PI * 2);
  ctx.fill();

  const og = ctx.createRadialGradient(x - r * 0.32, y - r * 0.32, r * 0.1, x, y, r);
  og.addColorStop(0, '#fef9c3');
  og.addColorStop(0.55, '#facc15');
  og.addColorStop(1, '#d97706');
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = og;
  ctx.fill();
  ctx.strokeStyle = '#92400e';
  ctx.lineWidth = 1.1;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(x - r * 0.3, y - r * 0.32, r * 0.28, 0, Math.PI * 2);
  ctx.fillStyle = alpha('#ffffff', 0.85);
  ctx.fill();
  ctx.restore();
}

function drawWaterDroplet(ctx, x, y, r) {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.moveTo(0, -r * 1.45);
  ctx.bezierCurveTo(r * 0.85, -r * 0.35, r * 1.1, r * 0.5, 0, r * 1.05);
  ctx.bezierCurveTo(-r * 1.1, r * 0.5, -r * 0.85, -r * 0.35, 0, -r * 1.45);
  ctx.closePath();
  const g = ctx.createRadialGradient(-r * 0.25, -r * 0.1, r * 0.1, 0, r * 0.15, r * 1.25);
  g.addColorStop(0, '#e0f2fe');
  g.addColorStop(0.45, '#38bdf8');
  g.addColorStop(1, '#0284c7');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = '#0369a1';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.beginPath();
  ctx.ellipse(-r * 0.28, r * 0.1, r * 0.18, r * 0.34, -0.3, 0, Math.PI * 2);
  ctx.fillStyle = alpha('#ffffff', 0.85);
  ctx.fill();
  ctx.restore();
}

function drawChloroplastCutaway(ctx, cx, cy, rx, ry, rot, isDay, t) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);

  // Soft cast shadow
  ctx.beginPath();
  ctx.ellipse(4, 7, rx * 0.98, ry * 0.92, 0, 0, Math.PI * 2);
  ctx.fillStyle = alpha('#064e3b', 0.22);
  ctx.fill();

  // Outer membrane (smooth emerald double-envelope)
  const outG = ctx.createRadialGradient(-rx * 0.25, -ry * 0.35, rx * 0.1, 0, 0, rx * 1.08);
  outG.addColorStop(0, isDay ? '#4ade80' : '#86efac');
  outG.addColorStop(0.55, isDay ? '#16a34a' : '#22c55e');
  outG.addColorStop(1, '#14532d');
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = outG;
  ctx.fill();
  ctx.strokeStyle = '#052e16';
  ctx.lineWidth = 2.4;
  ctx.stroke();

  // Top-left glossy highlight arc on outer membrane
  ctx.beginPath();
  ctx.ellipse(-rx * 0.12, -ry * 0.62, rx * 0.56, ry * 0.16, -0.06, Math.PI * 1.05, Math.PI * 1.92);
  ctx.strokeStyle = alpha('#dcfce7', 0.62);
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  ctx.stroke();

  // Intermembrane space & Inner membrane
  ctx.beginPath();
  ctx.ellipse(0, 0, rx * 0.91, ry * 0.84, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#065f46';
  ctx.fill();

  // Stroma interior (minty shaded cavity)
  const stG = ctx.createRadialGradient(-rx * 0.15, -ry * 0.2, 4, 0, 0, rx * 0.88);
  stG.addColorStop(0, isDay ? '#ecfdf5' : '#d1fae5');
  stG.addColorStop(0.65, isDay ? '#a7f3d0' : '#86efac');
  stG.addColorStop(1, '#34d399');
  ctx.beginPath();
  ctx.ellipse(0, 0, rx * 0.85, ry * 0.76, 0, 0, Math.PI * 2);
  ctx.fillStyle = stG;
  ctx.fill();
  ctx.strokeStyle = '#047857';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Subtle stroma granules & circular chloroplast DNA
  ctx.fillStyle = alpha('#065f46', 0.22);
  for (let i = 0; i < 16; i++) {
    const gx = Math.cos(i * 2.1) * rx * (0.28 + (i % 3) * 0.17);
    const gy = Math.sin(i * 1.7) * ry * (0.25 + (i % 2) * 0.22);
    ctx.beginPath();
    ctx.arc(gx, gy, 1.3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.ellipse(rx * 0.52, -ry * 0.34, 7.5, 4.5, 0.3, 0, Math.PI * 2);
  ctx.strokeStyle = alpha('#7c3aed', 0.55);
  ctx.lineWidth = 1.3;
  ctx.stroke();

  // Stroma lamellae (curving connecting bridges between grana stacks)
  const stacks = [
    { x: -rx * 0.48, y: ry * 0.04, n: 4 },
    { x: -rx * 0.16, y: -ry * 0.20, n: 5 },
    { x: rx * 0.18, y: ry * 0.14, n: 5 },
    { x: rx * 0.48, y: -ry * 0.04, n: 4 },
  ];
  ctx.strokeStyle = '#15803d';
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let i = 0; i < stacks.length - 1; i++) {
    const a = stacks[i], b = stacks[i + 1];
    ctx.moveTo(a.x, a.y);
    ctx.quadraticCurveTo((a.x + b.x) / 2, (a.y + b.y) / 2 + 5, b.x, b.y);
  }
  ctx.stroke();
  ctx.strokeStyle = '#4ade80';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // 3D Stacked Thylakoid Grana Discs
  const dw = rx * 0.15, dh = 4.6;
  const glowPulse = isDay ? 0.5 + 0.5 * Math.sin(t * 4.2) : 0;
  for (const st of stacks) {
    // Cast shadow beneath stack
    ctx.beginPath();
    ctx.ellipse(st.x + 2, st.y + (st.n * dh) / 2 + 2.5, dw * 1.05, dh * 0.8, 0, 0, Math.PI * 2);
    ctx.fillStyle = alpha('#064e3b', 0.28);
    ctx.fill();

    for (let i = st.n - 1; i >= 0; i--) {
      const dy = st.y + (i - (st.n - 1) / 2) * dh;
      // Disc cylinder body
      rr(ctx, st.x - dw, dy - dh * 0.42, dw * 2, dh * 0.92, dh * 0.42);
      ctx.fillStyle = isDay ? '#15803d' : '#166534';
      ctx.fill();
      ctx.strokeStyle = '#052e16';
      ctx.lineWidth = 1;
      ctx.stroke();
      // Lit top rim
      ctx.beginPath();
      ctx.ellipse(st.x, dy - dh * 0.32, dw * 0.92, dh * 0.36, 0, 0, Math.PI * 2);
      ctx.fillStyle = isDay ? mix('#22c55e', '#86efac', 0.35 + glowPulse * 0.25) : '#4ade80';
      ctx.fill();
    }
    // Specular glint on top disc
    const topY = st.y - ((st.n - 1) / 2) * dh - dh * 0.35;
    ctx.beginPath();
    ctx.ellipse(st.x - dw * 0.32, topY, dw * 0.32, dh * 0.16, 0, 0, Math.PI * 2);
    ctx.fillStyle = alpha('#ffffff', isDay ? 0.72 : 0.35);
    ctx.fill();
  }

  // Subtle sleeping tint when paused at night
  if (!isDay) {
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = alpha('#0f172a', 0.22);
    ctx.fill();
  }

  ctx.restore();
}

function drawMitochondrionCutaway(ctx, cx, cy, rx, ry, rot, t) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  const pulse = 1 + Math.sin(t * 4.4) * 0.026;
  ctx.scale(pulse, pulse);

  // Soft cast shadow
  ctx.beginPath();
  ctx.ellipse(4, 7, rx * 0.98, ry * 0.92, 0, 0, Math.PI * 2);
  ctx.fillStyle = alpha('#7c2d12', 0.24);
  ctx.fill();

  // Outer smooth bean/capsule membrane (rich terracotta-coral gradient)
  const outG = ctx.createRadialGradient(-rx * 0.28, -ry * 0.38, rx * 0.12, 0, 0, rx * 1.1);
  outG.addColorStop(0, '#fdba74');
  outG.addColorStop(0.5, '#f97316');
  outG.addColorStop(1, '#9a3412');
  traceCapsule(ctx, 0, 0, rx, ry, 3.0);
  ctx.fillStyle = outG;
  ctx.fill();
  ctx.strokeStyle = '#7c2d12';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Top-left glossy specular highlight
  ctx.beginPath();
  ctx.moveTo(-rx * 0.62, -ry * 0.70);
  ctx.quadraticCurveTo(-rx * 0.12, -ry * 0.92, rx * 0.42, -ry * 0.74);
  ctx.strokeStyle = alpha('#ffedd5', 0.68);
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  ctx.stroke();

  // Intermembrane space
  traceCapsule(ctx, 0, 0, rx * 0.91, ry * 0.83, 3.0);
  ctx.fillStyle = '#fed7aa';
  ctx.fill();
  ctx.strokeStyle = '#c2410c';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Folded Inner Membrane (Organic Cristae Ridges enclosing golden Matrix)
  const irx = rx * 0.82, iry = ry * 0.71;
  const fingers = [
    { u: -0.62, top: true, reach: 0.76 },
    { u: -0.34, top: false, reach: 0.84 },
    { u: -0.05, top: true, reach: 0.88 },
    { u: 0.24, top: false, reach: 0.82 },
    { u: 0.54, top: true, reach: 0.74 },
  ];
  const yEdge = (u) => iry * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), 3.0)), 1 / 3.0);

  const traceInnerCristae = () => {
    ctx.beginPath();
    // Top edge left -> right with inward downward fingers
    const topF = fingers.filter((f) => f.top);
    ctx.moveTo(-irx, 0);
    ctx.quadraticCurveTo(-irx, -iry * 0.92, -irx * 0.78, -yEdge(-0.78));
    for (const f of topF) {
      const fx = f.u * irx, y0 = -yEdge(f.u), fw = irx * 0.085, tipY = y0 + iry * 1.28 * f.reach;
      ctx.lineTo(fx - fw, y0);
      ctx.bezierCurveTo(fx - fw * 0.85, tipY, fx + fw * 0.85, tipY, fx + fw, y0);
    }
    ctx.quadraticCurveTo(irx, -iry * 0.92, irx, 0);
    // Bottom edge right -> left with inward upward fingers
    const botF = fingers.filter((f) => !f.top).reverse();
    ctx.quadraticCurveTo(irx, iry * 0.92, irx * 0.78, yEdge(0.78));
    for (const f of botF) {
      const fx = f.u * irx, y0 = yEdge(f.u), fw = irx * 0.085, tipY = y0 - iry * 1.28 * f.reach;
      ctx.lineTo(fx + fw, y0);
      ctx.bezierCurveTo(fx + fw * 0.85, tipY, fx - fw * 0.85, tipY, fx - fw, y0);
    }
    ctx.quadraticCurveTo(-irx, iry * 0.92, -irx, 0);
    ctx.closePath();
  };

  // Warm amber-gold Matrix fill inside cristae
  const matG = ctx.createRadialGradient(-rx * 0.1, -ry * 0.1, 4, 0, 0, irx);
  matG.addColorStop(0, '#fef9c3');
  matG.addColorStop(0.55, '#fde68a');
  matG.addColorStop(1, '#fbbf24');
  traceInnerCristae();
  ctx.fillStyle = matG;
  ctx.fill();

  // Matrix granules & tiny mtDNA loop clipped inside matrix
  ctx.save();
  traceInnerCristae();
  ctx.clip();
  ctx.fillStyle = alpha('#9a3412', 0.24);
  for (let i = 0; i < 18; i++) {
    const gx = Math.cos(i * 2.4) * irx * 0.68;
    const gy = Math.sin(i * 1.9) * iry * 0.62;
    ctx.beginPath();
    ctx.arc(gx, gy, 1.3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.ellipse(-irx * 0.44, iry * 0.34, 7.5, 4.5, -0.2, 0, Math.PI * 2);
  ctx.strokeStyle = alpha('#7c3aed', 0.58);
  ctx.lineWidth = 1.3;
  ctx.stroke();
  ctx.restore();

  // Layered ribbon stroke on inner cristae membrane
  traceInnerCristae();
  ctx.strokeStyle = '#9a3412';
  ctx.lineWidth = 4.4;
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.strokeStyle = '#fb923c';
  ctx.lineWidth = 2.3;
  ctx.stroke();
  ctx.strokeStyle = alpha('#fff7ed', 0.72);
  ctx.lineWidth = 0.9;
  ctx.stroke();

  ctx.restore();
}

function drawAnatomicalBone(ctx, p1, p2, rShaft, rHead1, rHead2) {
  const dx = p2.x - p1.x, dy = p2.y - p1.y;
  const len = Math.hypot(dx, dy) || 1;
  const ang = Math.atan2(dy, dx);
  ctx.save();
  ctx.translate(p1.x, p1.y);
  ctx.rotate(ang);

  const traceBone = () => {
    ctx.beginPath();
    ctx.moveTo(0, -rHead1 * 0.92);
    ctx.bezierCurveTo(len * 0.14, -rHead1 * 1.15, len * 0.18, -rShaft, len * 0.32, -rShaft);
    ctx.lineTo(len * 0.68, -rShaft);
    ctx.bezierCurveTo(len * 0.82, -rShaft, len * 0.86, -rHead2 * 1.15, len, -rHead2 * 0.92);
    ctx.arc(len, 0, rHead2 * 0.94, -Math.PI * 0.46, Math.PI * 0.46);
    ctx.bezierCurveTo(len * 0.86, rHead2 * 1.15, len * 0.82, rShaft, len * 0.68, rShaft);
    ctx.lineTo(len * 0.32, rShaft);
    ctx.bezierCurveTo(len * 0.18, rShaft, len * 0.14, rHead1 * 1.15, 0, rHead1 * 0.92);
    ctx.arc(0, 0, rHead1 * 0.94, Math.PI * 0.54, Math.PI * 1.46);
    ctx.closePath();
  };

  // Subtle drop shadow on parchment
  ctx.save();
  ctx.translate(2, 4);
  traceBone();
  ctx.fillStyle = alpha('#78350f', 0.14);
  ctx.fill();
  ctx.restore();

  // 3D cylindrical ivory shading across bone width
  const maxR = Math.max(rShaft, rHead1, rHead2);
  const bg = ctx.createLinearGradient(0, -maxR, 0, maxR);
  bg.addColorStop(0, '#fffef7');
  bg.addColorStop(0.32, '#f8f3e3');
  bg.addColorStop(0.75, '#e7dec6');
  bg.addColorStop(1, '#c8bba0');
  traceBone();
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.strokeStyle = '#6b5e4c';
  ctx.lineWidth = 2.1;
  ctx.lineJoin = 'round';
  ctx.stroke();

  // Smooth specular periosteum highlight along shaft
  ctx.beginPath();
  ctx.moveTo(len * 0.16, -rShaft * 0.48);
  ctx.lineTo(len * 0.84, -rShaft * 0.48);
  ctx.strokeStyle = alpha('#ffffff', 0.72);
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  ctx.stroke();

  ctx.restore();
}

function drawJointCartilageCap(ctx, cx, cy, r, startAng, endAng) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, startAng, endAng);
  ctx.strokeStyle = '#0284c7';
  ctx.lineWidth = 7.5;
  ctx.lineCap = 'round';
  ctx.stroke();

  ctx.strokeStyle = '#bae6fd';
  ctx.lineWidth = 4.6;
  ctx.stroke();

  ctx.strokeStyle = alpha('#ffffff', 0.85);
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.restore();
}

function drawStriatedMuscle(ctx, p1, p2, bulge) {
  const dx = p2.x - p1.x, dy = p2.y - p1.y;
  const len = Math.hypot(dx, dy) || 1;
  const ang = Math.atan2(dy, dx);
  ctx.save();
  ctx.translate(p1.x, p1.y);
  ctx.rotate(ang);

  const traceBelly = () => {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(len * 0.24, -bulge * 1.15, len * 0.76, -bulge * 1.15, len, 0);
    ctx.bezierCurveTo(len * 0.76, bulge * 0.95, len * 0.24, bulge * 0.95, 0, 0);
    ctx.closePath();
  };

  // Soft shadow
  ctx.save();
  ctx.translate(2, 4);
  traceBelly();
  ctx.fillStyle = alpha('#881337', 0.16);
  ctx.fill();
  ctx.restore();

  // Rich coral-red 3D muscle gradient
  const mg = ctx.createLinearGradient(0, -bulge, 0, bulge);
  mg.addColorStop(0, '#fda4af');
  mg.addColorStop(0.28, '#f43f5e');
  mg.addColorStop(0.74, '#be123c');
  mg.addColorStop(1, '#881337');
  traceBelly();
  ctx.fillStyle = mg;
  ctx.fill();

  // Curved longitudinal muscle fiber striations clipped to belly
  ctx.save();
  traceBelly();
  ctx.clip();
  for (const k of [-0.62, -0.34, -0.06, 0.24, 0.54]) {
    ctx.beginPath();
    ctx.moveTo(len * 0.04, 0);
    ctx.bezierCurveTo(len * 0.28, bulge * k * 1.25, len * 0.72, bulge * k * 1.25, len * 0.96, 0);
    ctx.strokeStyle = k < 0 ? alpha('#fff1f2', 0.42) : alpha('#4c0519', 0.34);
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }
  ctx.restore();

  // Crisp anatomical outline
  traceBelly();
  ctx.strokeStyle = '#881337';
  ctx.lineWidth = 2.2;
  ctx.stroke();

  ctx.restore();
}

function drawPearlescentTendon(ctx, p1, p2, width, highlighted) {
  ctx.save();
  if (highlighted) {
    ctx.strokeStyle = alpha('#f59e0b', 0.42);
    ctx.lineWidth = width + 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.stroke();
  }
  // Outer rim
  ctx.strokeStyle = highlighted ? '#b45309' : '#64748b';
  ctx.lineWidth = width + 3.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(p1.x, p1.y);
  ctx.lineTo(p2.x, p2.y);
  ctx.stroke();

  // Pearlescent ivory-white core
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = width;
  ctx.stroke();

  // Parallel glistening collagen fibers
  const dx = p2.x - p1.x, dy = p2.y - p1.y;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len, ny = dx / len;
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 1.1;
  for (const off of [-width * 0.24, width * 0.24]) {
    ctx.beginPath();
    ctx.moveTo(p1.x + nx * off, p1.y + ny * off);
    ctx.lineTo(p2.x + nx * off, p2.y + ny * off);
    ctx.stroke();
  }
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(p1.x - nx * width * 0.14, p1.y - ny * width * 0.14);
  ctx.lineTo(p2.x - nx * width * 0.14, p2.y - ny * width * 0.14);
  ctx.stroke();
  ctx.restore();
}

function drawElasticLigamentBand(ctx, p1, ctrl, p2, width, highlighted) {
  ctx.save();
  if (highlighted) {
    ctx.strokeStyle = alpha('#14b8a6', 0.42);
    ctx.lineWidth = width + 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.quadraticCurveTo(ctrl.x, ctrl.y, p2.x, p2.y);
    ctx.stroke();
  }
  ctx.strokeStyle = '#0f766e';
  ctx.lineWidth = width + 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(p1.x, p1.y);
  ctx.quadraticCurveTo(ctrl.x, ctrl.y, p2.x, p2.y);
  ctx.stroke();

  ctx.strokeStyle = '#14b8a6';
  ctx.lineWidth = width;
  ctx.stroke();

  // Crisp golden elastin thread sheen
  ctx.strokeStyle = '#fef08a';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.restore();
}

function drawLeaderTag(ctx, c, tx, ty, ax, ay, text, opts = {}) {
  const bg = opts.bg || '#1e293b';
  const ink = opts.ink || '#ffffff';
  const lineCol = opts.lineCol || bg;
  ctx.save();
  ctx.strokeStyle = alpha(lineCol, 0.85);
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(tx, ty);
  ctx.lineTo(ax, ay);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(ax, ay, 3.6, 0, Math.PI * 2);
  ctx.fillStyle = lineCol;
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  pill(ctx, c, text, tx, ty, { bg, ink, size: opts.size || 10.5 });
  ctx.restore();
}

// ---------------------------------------------------------------------------
// Main SimScene class
// ---------------------------------------------------------------------------

export class PathwayMetabolismBench extends SimScene {
  static WORKBENCH_PRESETS = {"explore": {"label": "explore"}, "compare": {"label": "compare"}, "plant-mitochondria": {"label": "plant-mitochondria"}, "xylem-phloem": {"label": "xylem-phloem"}, "tendon-ligament": {"label": "tendon-ligament"}, "fertiliser-humus": {"label": "fertiliser-humus"}, "composite-fish": {"label": "composite-fish"}, "apiculture-pollination": {"label": "apiculture-pollination"}};
  static WIDTH = W;
  static HEIGHT = H;
  static CONTINUOUS = false;
  static DRAGGABLE = true;
  static ARIA_LABEL = 'Interactive biology ecology, soil health, aquaculture, organelles, and tissues workbench.';
  static CONTROLS = [
    {
      type: 'segmented',
      id: 'pathwayAction',
      label: 'Experiment',
      value: 'basal-state',
      options: [
        { value: 'basal-state', label: 'Baseline' },
        { value: 'couple-or-perturb', label: 'Perturb / Test' },
        { value: 'steady-balance', label: 'Balanced System' },
      ],
    },
  ];

  enter() {
    this._s = {
      scenarioMode: 'apiculture-pollination',
      pathwayAction: 'basal-state',
      hideObsText: false,
      // Apiculture
      hivesActive: true,
      hiveCount: 2,
      // Composite fish
      compositeMode: true,
      // Fertiliser vs Humus
      year: 7,
      focusSoil: 'manure', // 'chemical' | 'manure'
      // Biology flagship modes
      lightFrac: 0.85,
      phloemSink: 'both', // 'shoot' | 'root' | 'both'
      vascularFocus: 'both', // kept for backwards compatibility
      flexFrac: 0.42,
      jointHighlight: 'both', // 'both' | 'tendon' | 'ligament'
      // Animation
      t: 0,
      burst: null,
    };
    this._hitZones = [];
    this._dragging = null;
    this.animateFor(6000);
  }

  getControlValue(id) {
    if (id === 'pathwayAction') return this._s?.pathwayAction ?? 'basal-state';
    return undefined;
  }

  applyPreset(presetId, preset) {
    if (!this._s) this.enter();
    const p = preset && typeof preset.params === 'object' ? preset.params : (preset || {});
    const knownModes = [
      'apiculture-pollination',
      'composite-fish',
      'fertiliser-humus',
      'plant-mitochondria',
      'xylem-phloem',
      'tendon-ligament',
    ];
    let mode = p.scenarioMode;
    if (!knownModes.includes(mode)) {
      if (knownModes.includes(presetId)) mode = presetId;
      else mode = 'apiculture-pollination'; // default for explore / compare
    }

    this._s.scenarioMode = mode;
    this._s.pathwayAction = ACTIONS.includes(p.pathwayAction) ? p.pathwayAction : 'basal-state';
    this._s.hideObsText = Boolean(p.hideObsText || p.hideSpoilers);
    this._s.burst = null;

    if (mode === 'apiculture-pollination') {
      const bf = typeof p.beeFrac === 'number' ? clamp01(p.beeFrac) : (this._s.pathwayAction === 'basal-state' ? 0.55 : 0.85);
      this._s.hiveCount = Math.max(0, Math.min(4, Math.round(bf * 4)));
      this._s.hivesActive = this._s.hiveCount > 0;
    } else if (mode === 'composite-fish') {
      this._s.compositeMode = this._s.pathwayAction !== 'basal-state' || p.depthFrac != null;
    } else if (mode === 'fertiliser-humus') {
      const yf = typeof p.yrFrac === 'number' ? clamp01(p.yrFrac) : 0.75;
      this._s.year = clamp(Math.round(1 + yf * 9), 1, 10);
      this._s.focusSoil = this._s.pathwayAction === 'couple-or-perturb' ? 'chemical' : 'manure';
    } else if (mode === 'plant-mitochondria') {
      this._s.lightFrac = typeof p.lightFrac === 'number'
        ? clamp01(p.lightFrac)
        : (this._s.pathwayAction === 'couple-or-perturb' ? 0.10 : 0.86);
    } else if (mode === 'xylem-phloem') {
      const pf = typeof p.probeFrac === 'number' ? p.probeFrac : 0.5;
      this._s.phloemSink = pf < 0.35 ? 'root' : pf > 0.65 ? 'shoot' : 'both';
      this._s.vascularFocus = 'both';
    } else if (mode === 'tendon-ligament') {
      this._s.flexFrac = typeof p.flexFrac === 'number' ? clamp(p.flexFrac, 0.1, 0.9) : 0.42;
      this._s.jointHighlight = 'both';
    }

    this.animateFor(7000);
  }

  onControlChange(id, value) {
    if (!this._s) this.enter();
    if (id !== 'pathwayAction' || !ACTIONS.includes(value)) return;
    this._s.pathwayAction = value;
    const mode = this._s.scenarioMode;

    if (mode === 'apiculture-pollination') {
      if (value === 'basal-state') {
        this._s.hivesActive = false;
        this._s.hiveCount = 0;
      } else if (value === 'couple-or-perturb') {
        this._s.hivesActive = true;
        this._s.hiveCount = 2;
        this._triggerCelebration(240, 220);
      } else {
        this._s.hivesActive = true;
        this._s.hiveCount = 4;
        this._triggerCelebration(280, 200);
      }
    } else if (mode === 'composite-fish') {
      if (value === 'basal-state') {
        this._s.compositeMode = false;
      } else {
        this._s.compositeMode = true;
        this._triggerCelebration(240, 240);
      }
    } else if (mode === 'fertiliser-humus') {
      if (value === 'basal-state') {
        this._s.year = 1;
        this._s.focusSoil = 'manure';
      } else if (value === 'couple-or-perturb') {
        this._s.year = 8;
        this._s.focusSoil = 'chemical';
      } else {
        this._s.year = 10;
        this._s.focusSoil = 'manure';
        this._triggerCelebration(340, 220);
      }
    } else if (mode === 'plant-mitochondria') {
      this._s.lightFrac = value === 'basal-state' ? 0.88 : value === 'couple-or-perturb' ? 0.10 : 0.88;
    } else if (mode === 'xylem-phloem') {
      this._s.phloemSink = value === 'basal-state' ? 'root' : value === 'couple-or-perturb' ? 'shoot' : 'both';
      this._s.vascularFocus = 'both';
    } else if (mode === 'tendon-ligament') {
      if (value === 'basal-state') {
        this._s.flexFrac = 0.18;
        this._s.jointHighlight = 'both';
      } else if (value === 'couple-or-perturb') {
        this._s.flexFrac = 0.82;
        this._s.jointHighlight = 'tendon';
      } else {
        this._s.flexFrac = 0.52;
        this._s.jointHighlight = 'ligament';
      }
    }

    this.animateFor(8000);
    if (!this._applyingEpisodeState) {
      emitObservation(this, { control: id, value, source: 'learner' });
    }
  }

  _triggerCelebration(x, y) {
    try {
      this._s.burst = new Burst(x, y, { n: 16 });
    } catch {
      this._s.burst = null;
    }
  }

  _emitAction(value) {
    this._s.pathwayAction = value;
    if (!this._applyingEpisodeState) {
      emitObservation(this, { control: 'pathwayAction', value, source: 'learner' });
    }
  }

  update(dt) {
    if (!this._s) return;
    this._s.t += dt;
    if (this._s.burst) {
      this._s.burst.update(dt);
      if (this._s.burst.done) this._s.burst = null;
    }
  }

  busy() {
    if (!this._s) return false;
    return Boolean(this._s.burst || this._s.t < 7);
  }

  pointerDown(pt) {
    if (this._workbenchReadOnly || !this._s) return;
    for (const z of this._hitZones) {
      if (pt.x >= z.x && pt.x <= z.x + z.w && pt.y >= z.y && pt.y <= z.y + z.h) {
        if (z.kind === 'slider') {
          this._dragging = z;
          this._applySlider(z, pt.x);
          this.animateFor(7000);
          return;
        }
        if (z.kind === 'button') {
          z.onClick();
          this.animateFor(8000);
          this.requestUiUpdate?.();
          return;
        }
      }
    }
  }

  pointerMove(pt) {
    if (!this._dragging || this._workbenchReadOnly) return;
    this._applySlider(this._dragging, pt.x);
    this.animateFor(5000);
  }

  pointerUp() {
    this._dragging = null;
  }

  _applySlider(z, px) {
    const u = clamp01((px - z.x) / Math.max(1, z.w));
    if (z.id === 'hiveCount') {
      const n = Math.round(u * 4);
      const wasZero = this._s.hiveCount === 0;
      this._s.hiveCount = n;
      this._s.hivesActive = n > 0;
      if (wasZero && n > 0) this._triggerCelebration(240, 220);
      this._emitAction(n === 0 ? 'basal-state' : n >= 3 ? 'steady-balance' : 'couple-or-perturb');
    } else if (z.id === 'soilYear') {
      const yr = clamp(Math.round(1 + u * 9), 1, 10);
      this._s.year = yr;
      this._emitAction(yr <= 2 ? 'basal-state' : yr >= 8 ? 'steady-balance' : 'couple-or-perturb');
    } else if (z.id === 'dayLight') {
      this._s.lightFrac = u;
      this._emitAction(u > 0.5 ? 'couple-or-perturb' : 'steady-balance');
    } else if (z.id === 'jointFlex') {
      this._s.flexFrac = lerp(0.1, 0.9, u);
      this._emitAction(u > 0.55 ? 'couple-or-perturb' : 'steady-balance');
    }
  }

  // -------------------------------------------------------------------------
  // Shared UI Chrome: Header + Bottom Tray Controls
  // -------------------------------------------------------------------------

  _drawHeader(ctx, c, title, subtitle) {
    ctx.save();
    rr(ctx, 16, 10, W - 32, 46, 12);
    ctx.fillStyle = alpha(c.bgSurface, 0.94);
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.55);
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.font = font(c, 900, 15.5);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(title, 28, 15);
    if (subtitle) {
      ctx.font = font(c, 600, 11.5);
      ctx.fillStyle = c.labelMuted;
      ctx.fillText(subtitle, 28, 35);
    }
    ctx.restore();
  }

  _drawButton(ctx, c, x, y, w, h, label, active, onClick, toneCol = null) {
    if (this._workbenchReadOnly) return;
    this._hitZones.push({ kind: 'button', x, y, w, h, onClick });
    const col = toneCol || c.accent;
    const bg = active ? col : c.bgSurface;
    ctx.save();
    // 3D bottom lip
    rr(ctx, x, y + 3.5, w, h, 10);
    ctx.fillStyle = active ? darken(col, 0.28) : darken(c.stroke, 0.16);
    ctx.fill();
    // Button body
    rr(ctx, x, y, w, h, 10);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.strokeStyle = active ? darken(col, 0.2) : c.stroke;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.font = font(c, 800, 12.5);
    ctx.fillStyle = active ? '#ffffff' : c.label;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x + w / 2, y + h / 2);
    ctx.restore();
  }

  _drawSlider(ctx, c, id, x, y, w, u, label, valueText) {
    if (this._workbenchReadOnly) return;
    this._hitZones.push({ kind: 'slider', id, x, y: y - 16, w, h: 38 });
    ctx.save();
    ctx.font = font(c, 800, 11.5);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'bottom';
    ctx.fillText(label, x, y - 8);
    ctx.textAlign = 'right';
    ctx.fillStyle = darken(c.accent, 0.12);
    ctx.fillText(valueText, x + w, y - 8);

    rr(ctx, x, y, w, 10, 5);
    ctx.fillStyle = alpha(c.stroke, 0.42);
    ctx.fill();
    rr(ctx, x, y, Math.max(10, w * clamp01(u)), 10, 5);
    ctx.fillStyle = c.accent;
    ctx.fill();

    const kx = x + w * clamp01(u);
    ctx.beginPath();
    ctx.arc(kx, y + 5, 10.5, 0, Math.PI * 2);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
  }

  draw(ctx, c) {
    if (!this._s) this.enter();
    this._hitZones = [];
    const mode = this._s.scenarioMode;
    if (mode === 'composite-fish') {
      this._drawCompositeFish(ctx, c);
    } else if (mode === 'fertiliser-humus') {
      this._drawFertiliserHumus(ctx, c);
    } else if (mode === 'plant-mitochondria') {
      this._drawPlantMito(ctx, c);
    } else if (mode === 'xylem-phloem') {
      this._drawXylemPhloem(ctx, c);
    } else if (mode === 'tendon-ligament') {
      this._drawTendonLigament(ctx, c);
    } else {
      this._drawApiculture(ctx, c);
    }
    if (this._s.burst) this._s.burst.draw(ctx, c);
  }

  // =========================================================================
  // MODE 1: APICULTURE & CROP POLLINATION
  // =========================================================================
  _drawApiculture(ctx, c) {
    const s = this._s;
    const hives = s.hivesActive ? Math.max(1, s.hiveCount) : 0;
    const honeyKg = hives * 15;
    const cropBoostPct = hives === 0 ? 0 : Math.round(14 + hives * 8);
    const cropTotalPct = 100 + cropBoostPct;
    const bloomRich = 0.35 + (hives / 4) * 0.65;

    drawBackdrop(ctx, c, 'plain');
    drawFloor(ctx, c, BENCH_Y, { seams: false });

    this._drawHeader(
      ctx, c,
      'Mustard Farm & Apiculture: Dual Harvest Lab',
      'Place beehives beside flowering crops to harvest honey AND boost cross-pollination yield!'
    );

    // --- LEFT HERO FARM FRAME (x=18..444, y=64..398) ---
    const fx = 18, fy = 64, fw = 426, fh = 334;
    ctx.save();
    rr(ctx, fx, fy, fw, fh, 16);
    ctx.clip();

    // Warm golden-hour sky gradient
    const skyG = ctx.createLinearGradient(0, fy, 0, fy + 185);
    skyG.addColorStop(0, '#7dd3fc');
    skyG.addColorStop(0.42, '#bae6fd');
    skyG.addColorStop(0.78, '#fef3c7');
    skyG.addColorStop(1, '#fde68a');
    ctx.fillStyle = skyG;
    ctx.fillRect(fx, fy, fw, 190);

    // Radiant golden-hour sun with soft concentric halos & diagonal warm sunbeams
    const sunX = fx + 368, sunY = fy + 44;
    ctx.save();
    for (const [r, op] of [[56, 0.12], [38, 0.2], [26, 0.32]]) {
      ctx.beginPath();
      ctx.arc(sunX, sunY, r, 0, Math.PI * 2);
      ctx.fillStyle = alpha('#fde047', op);
      ctx.fill();
    }
    // Subtle diagonal warm sunlight shafts across the mustard field
    ctx.fillStyle = alpha('#fef08a', 0.14);
    for (let b = 0; b < 3; b++) {
      ctx.beginPath();
      ctx.moveTo(sunX - 10 + b * 8, sunY + 12);
      ctx.lineTo(fx + 145 + b * 95, fy + 225);
      ctx.lineTo(fx + 185 + b * 95, fy + 225);
      ctx.closePath();
      ctx.fill();
    }
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4 + s.t * 0.14;
      ctx.strokeStyle = alpha('#fde047', 0.72);
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(sunX + Math.cos(a) * 21, sunY + Math.sin(a) * 21);
      ctx.lineTo(sunX + Math.cos(a) * 29, sunY + Math.sin(a) * 29);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(sunX, sunY, 17, 0, Math.PI * 2);
    ctx.fillStyle = '#fef08a';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(sunX, sunY, 14.5, 0, Math.PI * 2);
    ctx.fillStyle = '#facc15';
    ctx.fill();
    ctx.restore();

    // Sculpted Kurzgesagt cumulus clouds with warm cream undersides
    const drawCloud = (cx, cy, sc) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(sc, sc);
      ctx.fillStyle = alpha('#fef3c7', 0.85);
      rr(ctx, -26, -1, 52, 13, 6.5);
      ctx.fill();
      ctx.fillStyle = alpha('#ffffff', 0.94);
      ctx.beginPath();
      ctx.arc(-14, 1, 10.5, 0, Math.PI * 2);
      ctx.arc(0, -5, 14.5, 0, Math.PI * 2);
      ctx.arc(15, 1, 10.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };
    drawCloud(fx + 86 + Math.sin(s.t * 0.22) * 8, fy + 44, 0.86);
    drawCloud(fx + 228 + Math.cos(s.t * 0.18) * 10, fy + 34, 0.74);
    drawCloud(fx + 308 + Math.sin(s.t * 0.15 + 1.2) * 6, fy + 68, 0.56);

    // Layer 1: Hazy far mountain/ridge silhouette
    ctx.beginPath();
    ctx.moveTo(fx, fy + 168);
    ctx.quadraticCurveTo(fx + 95, fy + 116, fx + 210, fy + 148);
    ctx.quadraticCurveTo(fx + 325, fy + 112, fx + fw, fy + 150);
    ctx.lineTo(fx + fw, fy + 215);
    ctx.lineTo(fx, fy + 215);
    ctx.closePath();
    ctx.fillStyle = '#93c5ab';
    ctx.fill();

    // Layer 2: Sunlit mid-distance rolling hill with distant trees & farm cottage
    ctx.beginPath();
    ctx.moveTo(fx, fy + 174);
    ctx.quadraticCurveTo(fx + 128, fy + 138, fx + 255, fy + 168);
    ctx.quadraticCurveTo(fx + 355, fy + 146, fx + fw, fy + 170);
    ctx.lineTo(fx + fw, fy + 222);
    ctx.lineTo(fx, fy + 222);
    ctx.closePath();
    ctx.fillStyle = '#65a30d';
    ctx.fill();

    // Distant horizon farm cottage + windbreak trees on the mid-hill ridge
    ctx.save();
    // Little warm farm shed
    const bx = fx + 298, by = fy + 156;
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(bx, by - 12, 22, 13);
    ctx.beginPath();
    ctx.moveTo(bx - 3, by - 12);
    ctx.lineTo(bx + 11, by - 21);
    ctx.lineTo(bx + 25, by - 12);
    ctx.closePath();
    ctx.fillStyle = '#c2410c';
    ctx.fill();
    ctx.fillStyle = '#78350f';
    ctx.fillRect(bx + 8, by - 7, 5, 8);
    // Stylized windbreak trees along the ridge
    for (const [tx, ty, tr] of [
      [fx + 104, fy + 152, 8], [fx + 120, fy + 150, 9.5], [fx + 136, fy + 153, 7.5],
      [fx + 332, fy + 156, 8.5], [fx + 347, fy + 154, 10], [fx + 364, fy + 157, 7.5],
    ]) {
      ctx.fillStyle = '#78350f';
      ctx.fillRect(tx - 1.5, ty - 2, 3, 9);
      ctx.beginPath();
      ctx.arc(tx, ty - 6, tr, 0, Math.PI * 2);
      ctx.fillStyle = '#15803d';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(tx - tr * 0.25, ty - 6 - tr * 0.25, tr * 0.55, 0, Math.PI * 2);
      ctx.fillStyle = '#4ade80';
      ctx.fill();
    }
    ctx.restore();

    // Layer 3: Near sunlit green meadow verge + distant blooming mustard strip
    const meadG = ctx.createLinearGradient(0, fy + 174, 0, fy + 222);
    meadG.addColorStop(0, '#84cc16');
    meadG.addColorStop(1, '#4d7c0f');
    ctx.fillStyle = meadG;
    ctx.fillRect(fx, fy + 174, fw, 48);

    // Soft golden distant mustard glow along the back pasture edge
    ctx.fillStyle = alpha('#facc15', 0.42);
    for (let gx = fx + 148; gx < fx + fw - 8; gx += 18) {
      ctx.beginPath();
      ctx.ellipse(gx, fy + 188 + ((gx * 7) % 5), 11, 3.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Wooden split-rail farm fence along the back edge of the tilled field
    ctx.save();
    ctx.fillStyle = '#92400e';
    ctx.fillRect(fx + 124, fy + 199, fw - 124, 3);
    ctx.fillRect(fx + 124, fy + 207, fw - 124, 3);
    for (let px = fx + 138; px < fx + fw; px += 46) {
      rr(ctx, px - 2.5, fy + 193, 5, 22, 1.5);
      ctx.fillStyle = '#78350f';
      ctx.fill();
      ctx.fillStyle = '#b45309';
      ctx.fillRect(px - 2, fy + 194, 2, 20);
    }
    ctx.restore();

    // Rich warm tilled farm soil bed with depth gradient & sunlit furrow crests
    const soilG = ctx.createLinearGradient(0, fy + 216, 0, fy + fh);
    soilG.addColorStop(0, '#7c4318');
    soilG.addColorStop(0.55, '#633310');
    soilG.addColorStop(1, '#4a240a');
    ctx.fillStyle = soilG;
    ctx.fillRect(fx, fy + 216, fw, fh - 216);

    // Crisp grass border edge between meadow & tilled soil
    ctx.fillStyle = '#3f6212';
    ctx.fillRect(fx, fy + 214, fw, 5);

    // Sunlit tilled soil furrows (warm crest + shadowed trough)
    for (let r = 0; r < 4; r++) {
      const ry = fy + 240 + r * 26;
      ctx.strokeStyle = alpha('#a16207', 0.34);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(fx + 134, ry - 2);
      ctx.lineTo(fx + fw - 8, ry - 2);
      ctx.stroke();
      ctx.strokeStyle = alpha('#291205', 0.4);
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(fx + 134, ry + 1.5);
      ctx.lineTo(fx + fw - 8, ry + 1.5);
      ctx.stroke();
    }

    // Natural meadow-and-timber hive deck on left edge (soft grassy verge + warm planks)
    rr(ctx, fx + 12, fy + 204, 116, 118, 12);
    ctx.fillStyle = '#65a30d';
    ctx.fill();
    ctx.strokeStyle = '#3f6212';
    ctx.lineWidth = 2;
    ctx.stroke();
    // Warm timber plank platform inside the grassy verge
    rr(ctx, fx + 20, fy + 214, 100, 98, 8);
    ctx.fillStyle = '#d6b88e';
    ctx.fill();
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.strokeStyle = alpha('#78350f', 0.28);
    ctx.lineWidth = 1.2;
    for (let py = fy + 234; py < fy + 306; py += 20) {
      ctx.beginPath();
      ctx.moveTo(fx + 22, py);
      ctx.lineTo(fx + 118, py);
      ctx.stroke();
    }

    if (hives === 0) {
      // Empty dashed pad
      ctx.save();
      ctx.setLineDash([6, 4]);
      rr(ctx, fx + 32, fy + 228, 76, 68, 8);
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
      ctx.font = font(c, 800, 10.5);
      ctx.fillStyle = '#475569';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('No Hives', fx + 70, fy + 256);
      ctx.fillText('Placed', fx + 70, fy + 271);
    } else {
      const hivePos = [
        [fx + 52, fy + 278, 0.88],
        [fx + 96, fy + 286, 0.82],
        [fx + 52, fy + 236, 0.72],
        [fx + 96, fy + 240, 0.72],
      ];
      // Draw back hives first, then front hives
      const order = [2, 3, 0, 1];
      for (const idx of order) {
        if (idx < hives) {
          const [hx, hy, sc] = hivePos[idx];
          drawWoodenHive(ctx, c, hx, hy, sc, true);
        }
      }
    }

    // Mustard crop rows (3 rows x 6 plants)
    const flowerTargets = [];
    for (let row = 0; row < 3; row++) {
      const py = fy + 248 + row * 36;
      const sc = 0.82 + row * 0.12;
      for (let col = 0; col < 5; col++) {
        const px = fx + 158 + col * 56 + (row % 2 ? 18 : 0);
        const sway = Math.sin(s.t * 2.1 + col * 0.9 + row * 1.4);
        drawMustardPlant(ctx, px, py, sc, sway, bloomRich, hives > 0);
        if (row <= 1) flowerTargets.push({ x: px + sway * 4, y: py - 42 * sc });
      }
    }

    // Animated pollen sparkles between flowers when hives active
    if (hives > 0) {
      ctx.save();
      for (let i = 0; i < 8; i++) {
        const u = (s.t * 0.45 + i * 0.13) % 1;
        const px = fx + 150 + ((i * 39 + u * 90) % 255);
        const py = fy + 178 + Math.sin(u * Math.PI * 2 + i) * 28 + (i % 3) * 18;
        ctx.beginPath();
        ctx.arc(px, py, 2.3, 0, Math.PI * 2);
        ctx.fillStyle = alpha('#fde047', Math.sin(u * Math.PI) * 0.9);
        ctx.fill();
      }
      ctx.restore();
    }

    // Animated buzzing honeybees flying from wooden hives to yellow flowers!
    const nBees = hives === 0 ? 1 : 3 + hives * 2;
    const hiveExit = { x: fx + 74, y: fy + 258 };
    for (let i = 0; i < nBees; i++) {
      const target = flowerTargets[(i * 3) % flowerTargets.length] || { x: fx + 300, y: fy + 210 };
      if (hives === 0) {
        // 1 lonely distant wild bee
        const bx = fx + 290 + Math.cos(s.t * 1.3) * 65;
        const by = fy + 132 + Math.sin(s.t * 2.1) * 18;
        drawHoneybee(ctx, bx, by, Math.sin(s.t * 1.3) > 0 ? Math.PI : 0, s.t, i, false);
      } else {
        const cyc = (s.t * (0.34 + (i % 3) * 0.08) + i * 0.21) % 1;
        // Outbound 0..0.5, Return 0.5..1.0
        const going = cyc < 0.5;
        const u = going ? cyc * 2 : (1 - cyc) * 2;
        const bx = lerp(hiveExit.x, target.x, u);
        const arcH = 44 + (i % 4) * 18;
        const by = lerp(hiveExit.y, target.y, u) - Math.sin(u * Math.PI) * arcH + Math.sin(s.t * 9 + i) * 3;

        // Subtle dashed flight trail for first 2 bees
        if (i < 2) {
          ctx.save();
          ctx.setLineDash([4, 5]);
          ctx.strokeStyle = alpha('#f59e0b', 0.35);
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(hiveExit.x, hiveExit.y);
          ctx.quadraticCurveTo((hiveExit.x + target.x) / 2, Math.min(hiveExit.y, target.y) - arcH * 1.3, target.x, target.y);
          ctx.stroke();
          ctx.restore();
        }

        const dirAng = going ? -0.15 : Math.PI + 0.15;
        drawHoneybee(ctx, bx, by, dirAng, s.t, i, !going);
      }
    }

    // Scene status pill at top-left of farm
    pill(ctx, c, hives > 0 ? `${hives} Active Bee Hive${hives > 1 ? 's' : ''}` : 'Wind Pollination Only', fx + 12, fy + 22, {
      align: 'left',
      bg: hives > 0 ? '#16a34a' : '#64748b',
      ink: '#ffffff',
      size: 11,
    });

    ctx.restore();

    // Crisp outer border of farm card
    rr(ctx, fx, fy, fw, fh, 16);
    ctx.strokeStyle = hives > 0 ? '#16a34a' : c.stroke;
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // --- RIGHT LIVE YIELD DASHBOARD CARD (x=454..664, y=64..398) ---
    const cx = 454, cy = 64, cw = 210, ch = 334;
    rr(ctx, cx, cy, cw, ch, 16);
    ctx.fillStyle = alpha(c.bgSurface, 0.97);
    ctx.fill();
    ctx.strokeStyle = hives > 0 ? c.good : c.stroke;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Card header
    rr(ctx, cx + 10, cy + 10, cw - 20, 34, 10);
    ctx.fillStyle = hives > 0 ? alpha(c.good, 0.16) : alpha(c.stroke, 0.16);
    ctx.fill();
    ctx.font = font(c, 900, 12.5);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Live Farm Harvest', cx + cw / 2, cy + 27);

    // Meter 1: Honey Yield
    drawMeterBar(ctx, c, cx + 16, cy + 78, cw - 32, 16, honeyKg / 60, '#f59e0b', 'Honey Yield', `${honeyKg} kg`);
    ctx.font = font(c, 600, 10);
    ctx.fillStyle = c.labelMuted;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(hives > 0 ? 'Bonus income from nectar' : 'No hives = 0 kg honey', cx + 16, cy + 98);

    // Meter 2: Crop Pollination Boost
    drawMeterBar(ctx, c, cx + 16, cy + 148, cw - 32, 16, (cropTotalPct - 70) / 80, '#22c55e', 'Mustard Crop Yield', `${cropTotalPct}%`);
    ctx.font = font(c, 700, 10.5);
    ctx.fillStyle = hives > 0 ? '#15803d' : c.labelMuted;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(hives > 0 ? `+${cropBoostPct}% cross-pollination boost!` : 'Baseline (wind-only flowers)', cx + 16, cy + 168);

    // Divider
    ctx.strokeStyle = alpha(c.stroke, 0.35);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(cx + 16, cy + 196);
    ctx.lineTo(cx + cw - 16, cy + 196);
    ctx.stroke();

    // Pollination status pill
    pill(ctx, c, hives > 0 ? 'Mutual Benefit!' : 'Missing Pollinators', cx + cw / 2, cy + 220, {
      bg: hives > 0 ? c.good : c.warning,
      ink: inkOn(c, hives > 0 ? c.good : c.warning),
      size: 11.5,
    });

    // Clear 2-bullet summary card
    rr(ctx, cx + 12, cy + 244, cw - 24, 78, 10);
    ctx.fillStyle = alpha(c.raised, 0.65);
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.35);
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.font = font(c, 700, 10.5);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    if (s.hideObsText) {
      ctx.fillText('Toggle hives below to', cx + 22, cy + 258);
      ctx.fillText('compare honey & crop', cx + 22, cy + 275);
      ctx.fillText('yield together.', cx + 22, cy + 292);
    } else {
      ctx.fillText('1. Bees collect nectar', cx + 20, cy + 254);
      ctx.font = font(c, 600, 10);
      ctx.fillStyle = c.labelMuted;
      ctx.fillText('   -> Produce honey + wax', cx + 20, cy + 269);
      ctx.font = font(c, 700, 10.5);
      ctx.fillStyle = c.label;
      ctx.fillText('2. Bees carry pollen', cx + 20, cy + 287);
      ctx.font = font(c, 600, 10);
      ctx.fillStyle = c.labelMuted;
      ctx.fillText('   -> More pods & seed yield', cx + 20, cy + 302);
    }

    // --- BOTTOM CONTROL TRAY (below BENCH_Y) ---
    this._drawButton(
      ctx, c, 24, 446, 236, 38,
      s.hivesActive ? 'Bee Hives: ON (Remove)' : 'Add Bee Hives to Farm',
      s.hivesActive,
      () => {
        s.hivesActive = !s.hivesActive;
        if (s.hivesActive && s.hiveCount === 0) s.hiveCount = 2;
        if (s.hivesActive) this._triggerCelebration(240, 220);
        this._emitAction(s.hivesActive ? 'steady-balance' : 'basal-state');
      },
      '#16a34a'
    );

    this._drawSlider(
      ctx, c, 'hiveCount', 288, 466, 366, hives / 4,
      'Beehive Colonies (drag to scale)',
      `${hives} hive${hives === 1 ? '' : 's'} · +${cropBoostPct}% crop`
    );
  }

  // =========================================================================
  // MODE 2: COMPOSITE FISH CULTURE (3-ZONE FRESHWATER POND)
  // =========================================================================
  _drawCompositeFish(ctx, c) {
    const s = this._s;
    const comp = s.compositeMode;

    drawBackdrop(ctx, c, 'plain');
    drawFloor(ctx, c, BENCH_Y, { seams: false });

    this._drawHeader(
      ctx, c,
      'Composite Fish Culture: 3-Zone Freshwater Pond',
      'Compare a crowded single-species pond vs 3 non-competing species feeding at separate depths!'
    );

    // --- LEFT POND CROSS-SECTION (x=18..444, y=64..398) ---
    const px = 18, py = 64, pw = 426, ph = 334;
    const waterTop = py + 44;
    const waterH = ph - 44;
    const zH = (waterH - 24) / 3; // 3 equal depth zones + 24px sandy pond bed

    ctx.save();
    rr(ctx, px, py, pw, ph, 16);
    ctx.clip();

    // Sky strip above pond
    ctx.fillStyle = '#e0f2fe';
    ctx.fillRect(px, py, pw, 48);

    // Grassy left & right banks + reeds
    ctx.fillStyle = '#4ade80';
    ctx.beginPath();
    ctx.ellipse(px + 20, waterTop + 2, 42, 16, 0, 0, Math.PI * 2);
    ctx.ellipse(px + pw - 20, waterTop + 2, 42, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    // Cattail reeds on left bank
    ctx.strokeStyle = '#15803d';
    ctx.lineWidth = 2.4;
    for (const rx of [px + 14, px + 26, px + pw - 22]) {
      const sway = Math.sin(s.t * 2 + rx) * 3;
      ctx.beginPath();
      ctx.moveTo(rx, waterTop + 2);
      ctx.quadraticCurveTo(rx + sway, waterTop - 16, rx + sway * 1.4, waterTop - 32);
      ctx.stroke();
      rr(ctx, rx + sway * 1.2 - 2.5, waterTop - 30, 5, 11, 2.5);
      ctx.fillStyle = '#78350f';
      ctx.fill();
    }

    // 3 Layered Water Depth Zones
    const zColors = ['#7dd3fc', '#38bdf8', '#0284c7'];
    for (let z = 0; z < 3; z++) {
      ctx.fillStyle = zColors[z];
      ctx.fillRect(px, waterTop + z * zH, pw, zH + 2);
    }

    // Dashed zone dividers
    ctx.save();
    ctx.setLineDash([6, 5]);
    ctx.strokeStyle = alpha('#ffffff', 0.55);
    ctx.lineWidth = 1.5;
    for (let z = 1; z <= 2; z++) {
      const zy = waterTop + z * zH;
      ctx.beginPath();
      ctx.moveTo(px + 8, zy);
      ctx.lineTo(px + pw - 8, zy);
      ctx.stroke();
    }
    ctx.restore();

    // Animated water surface ripples
    ctx.beginPath();
    ctx.moveTo(px, waterTop);
    for (let x = 0; x <= pw; x += 14) {
      const wy = waterTop + Math.sin(s.t * 3.2 + x * 0.06) * 2.5;
      ctx.lineTo(px + x, wy);
    }
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.6;
    ctx.stroke();

    // Pond bed (sandy brown mud + pebbles + swaying aquatic weeds)
    const bedY = py + ph - 26;
    ctx.fillStyle = '#92400e';
    ctx.fillRect(px, bedY, pw, 28);
    ctx.fillStyle = '#b45309';
    for (let i = 0; i < 9; i++) {
      ctx.beginPath();
      ctx.ellipse(px + 26 + i * 48, bedY + 12 + (i % 2) * 5, 12, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Swaying aquatic plants anchored on pond bed
    for (const wx of [px + 56, px + 148, px + 286, px + 382]) {
      ctx.save();
      ctx.strokeStyle = '#15803d';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      const sw = Math.sin(s.t * 2.2 + wx * 0.05) * 8;
      ctx.beginPath();
      ctx.moveTo(wx, bedY + 4);
      ctx.quadraticCurveTo(wx + sw, bedY - 34, wx - sw * 0.5, bedY - 68);
      ctx.stroke();
      ctx.fillStyle = '#22c55e';
      for (let k = 1; k <= 3; k++) {
        ctx.beginPath();
        ctx.ellipse(wx + sw * 0.4 + (k % 2 ? 7 : -7), bedY - k * 18, 7, 3, k % 2 ? 0.5 : -0.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Food particles in each zone
    // Surface plankton (depleted when crowded!)
    const surfFood = comp ? 10 : 3;
    for (let i = 0; i < surfFood; i++) {
      const fx = px + 112 + ((i * 33 + s.t * 6) % (pw - 130));
      const fy = waterTop + 14 + (i % 3) * 16 + Math.sin(s.t * 2 + i) * 3;
      ctx.beginPath();
      ctx.arc(fx, fy, 2.5, 0, Math.PI * 2);
      ctx.fillStyle = '#bef264';
      ctx.fill();
    }
    // Middle algae specks
    for (let i = 0; i < 10; i++) {
      const fx = px + 112 + ((i * 37 + s.t * 4) % (pw - 130));
      const fy = waterTop + zH + 18 + (i % 3) * 20;
      ctx.beginPath();
      ctx.arc(fx, fy, 2.6, 0, Math.PI * 2);
      ctx.fillStyle = '#86efac';
      ctx.fill();
    }
    // Bottom detritus flecks
    for (let i = 0; i < 12; i++) {
      const fx = px + 108 + (i * 27) % (pw - 125);
      const fy = bedY - 4 - (i % 3) * 5;
      ctx.beginPath();
      ctx.arc(fx, fy, 2.6, 0, Math.PI * 2);
      ctx.fillStyle = '#fde68a';
      ctx.fill();
    }

    // Swim Fish!
    if (comp) {
      // Composite 3-zone culture: 2 Catla (Surface), 2 Rohu (Middle), 2 Mrigal (Bottom)
      const swim = (zIdx, species, i) => {
        const cy = waterTop + zIdx * zH + zH * (i === 0 ? 0.42 : 0.66);
        const speed = 26 + zIdx * 4 + i * 7;
        const span = pw - 175;
        const raw = ((s.t * speed + i * 130 + zIdx * 75) % (span * 2));
        const dir = raw < span ? 1 : -1;
        const cx = px + 132 + (dir === 1 ? raw : span * 2 - raw);
        const bob = Math.sin(s.t * 3 + i * 2 + zIdx) * 3.5;
        drawFish(ctx, cx, cy + bob, dir, species, s.t, i + zIdx * 3, 0.96);
      };
      swim(0, 'catla', 0); swim(0, 'catla', 1);
      swim(1, 'rohu', 0); swim(1, 'rohu', 1);
      swim(2, 'mrigal', 0); swim(2, 'mrigal', 1);
    } else {
      // Single Species (Crowded): All 6 Catla jammed into Surface Zone!
      for (let i = 0; i < 6; i++) {
        const cx = px + 135 + ((i * 46 + Math.sin(s.t * 2.5 + i * 1.4) * 26) % (pw - 160));
        const cy = waterTop + 24 + (i % 3) * 21 + Math.cos(s.t * 3.2 + i) * 4;
        const dir = i % 2 === 0 ? 1 : -1;
        drawFish(ctx, cx, cy, dir, 'catla', s.t, i, 0.86);
      }
      // Red competition warning badge inside surface zone
      pill(ctx, c, 'CROWDED! Fighting for surface food', px + pw * 0.62, waterTop + zH - 14, {
        bg: '#ef4444',
        ink: '#ffffff',
        size: 10,
      });
      // Empty / unused notices in middle & bottom zones
      pill(ctx, c, 'Middle food unused', px + pw * 0.62, waterTop + zH * 1.5, {
        bg: alpha('#0f172a', 0.45),
        ink: '#e2e8f0',
        size: 10.5,
      });
      pill(ctx, c, 'Bottom food unused', px + pw * 0.62, waterTop + zH * 2.5, {
        bg: alpha('#0f172a', 0.45),
        ink: '#e2e8f0',
        size: 10.5,
      });
    }

    // Crisp left depth-zone badges (always readable, zero overlap with fish since fish swim right of x=132)
    const zoneLabels = [
      { title: 'SURFACE', sub: 'Catla', y: waterTop + zH * 0.5, col: '#0369a1' },
      { title: 'MIDDLE', sub: comp ? 'Rohu' : 'Empty', y: waterTop + zH * 1.5, col: '#047857' },
      { title: 'BOTTOM', sub: comp ? 'Mrigal' : 'Empty', y: waterTop + zH * 2.5, col: '#b45309' },
    ];
    for (const zl of zoneLabels) {
      rr(ctx, px + 8, zl.y - 20, 86, 40, 9);
      ctx.fillStyle = alpha('#ffffff', 0.88);
      ctx.fill();
      ctx.strokeStyle = zl.col;
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.font = font(c, 900, 9.5);
      ctx.fillStyle = zl.col;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(zl.title, px + 51, zl.y - 14);
      ctx.font = font(c, 800, 11.5);
      ctx.fillStyle = '#0f172a';
      ctx.fillText(zl.sub, px + 51, zl.y - 1);
    }

    ctx.restore();

    // Outer frame border
    rr(ctx, px, py, pw, ph, 16);
    ctx.strokeStyle = comp ? '#0284c7' : c.bad;
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // --- RIGHT POND YIELD DASHBOARD CARD (x=454..664, y=64..398) ---
    const cx = 454, cy = 64, cw = 210, ch = 334;
    rr(ctx, cx, cy, cw, ch, 16);
    ctx.fillStyle = alpha(c.bgSurface, 0.97);
    ctx.fill();
    ctx.strokeStyle = comp ? c.good : c.bad;
    ctx.lineWidth = 2;
    ctx.stroke();

    rr(ctx, cx + 10, cy + 10, cw - 20, 34, 10);
    ctx.fillStyle = comp ? alpha(c.good, 0.16) : alpha(c.bad, 0.16);
    ctx.fill();
    ctx.font = font(c, 900, 12.5);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(comp ? '3-Zone Niche Split' : 'Single-Zone Crowding', cx + cw / 2, cy + 27);

    // 3 Zone status chips
    const rows = [
      { name: 'Surface (Catla)', ok: comp, status: comp ? 'Feeding' : 'Crowded!' },
      { name: 'Middle (Rohu)', ok: comp, status: comp ? 'Feeding' : 'Unused' },
      { name: 'Bottom (Mrigal)', ok: comp, status: comp ? 'Feeding' : 'Unused' },
    ];
    rows.forEach((r, idx) => {
      const ry = cy + 56 + idx * 30;
      rr(ctx, cx + 14, ry, cw - 28, 24, 7);
      ctx.fillStyle = r.ok ? alpha(c.good, 0.15) : alpha(c.stroke, 0.15);
      ctx.fill();
      ctx.font = font(c, 700, 10.5);
      ctx.fillStyle = c.label;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(r.name, cx + 22, ry + 12);
      ctx.textAlign = 'right';
      ctx.font = font(c, 800, 10);
      ctx.fillStyle = r.ok ? '#15803d' : (idx === 0 ? '#dc2626' : c.labelMuted);
      ctx.fillText(r.status, cx + cw - 22, ry + 12);
    });

    // Food Competition Meter
    drawMeterBar(
      ctx, c, cx + 16, cy + 174, cw - 32, 15,
      comp ? 0.04 : 0.88,
      comp ? '#22c55e' : '#ef4444',
      'Food Competition',
      comp ? 'Zero (0%)' : 'High (88%)'
    );

    // Total Pond Fish Yield Meter
    drawMeterBar(
      ctx, c, cx + 16, cy + 226, cw - 32, 16,
      comp ? 0.94 : 0.34,
      comp ? '#0ea5e9' : '#f59e0b',
      'Total Pond Yield',
      comp ? '2.8x Harvest!' : '1.0x Baseline'
    );

    // Takeaway box
    rr(ctx, cx + 12, cy + 258, cw - 24, 64, 10);
    ctx.fillStyle = alpha(c.raised, 0.65);
    ctx.fill();
    ctx.font = font(c, 700, 10.5);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    if (s.hideObsText) {
      ctx.fillText('Toggle culture mode below', cx + 20, cy + 272);
      ctx.fillText('to compare competition', cx + 20, cy + 288);
      ctx.fillText('and total pond harvest.', cx + 20, cy + 304);
    } else if (comp) {
      ctx.fillText('Every depth zone is used!', cx + 20, cy + 268);
      ctx.font = font(c, 600, 10);
      ctx.fillStyle = c.labelMuted;
      ctx.fillText('No food competition ->', cx + 20, cy + 285);
      ctx.fillText('higher total fish yield.', cx + 20, cy + 300);
    } else {
      ctx.fillText('Only surface food is eaten.', cx + 20, cy + 268);
      ctx.font = font(c, 600, 10);
      ctx.fillStyle = c.labelMuted;
      ctx.fillText('Middle & bottom food go', cx + 20, cy + 285);
      ctx.fillText('to waste; fish compete.', cx + 20, cy + 300);
    }

    // --- BOTTOM CONTROL TRAY ---
    this._drawButton(
      ctx, c, 44, 446, 280, 38,
      'Single Species (Crowded)',
      !comp,
      () => {
        s.compositeMode = false;
        this._emitAction('basal-state');
      },
      '#ef4444'
    );
    this._drawButton(
      ctx, c, 356, 446, 280, 38,
      'Composite 3-Zone Culture',
      comp,
      () => {
        const wasSingle = !s.compositeMode;
        s.compositeMode = true;
        if (wasSingle) this._triggerCelebration(240, 230);
        this._emitAction('steady-balance');
      },
      '#0ea5e9'
    );
  }

  // =========================================================================
  // MODE 3: FERTILISER VS MANURE + HUMUS (10-YEAR SOIL CROSS-SECTION)
  // =========================================================================
  _drawFertiliserHumus(ctx, c) {
    const s = this._s;
    const yr = clamp(s.year, 1, 10);
    const yf = (yr - 1) / 9; // 0 at Yr 1, 1 at Yr 10

    // Fertility & humus models over Years 1 -> 10
    const chemHumus = clamp01(0.52 - yf * 0.44);
    const chemYield = clamp01(0.88 - yf * 0.56 + (yr <= 2 ? 0.08 : 0));
    const chemMoist = clamp01(0.48 - yf * 0.36);

    const manHumus = clamp01(0.52 + yf * 0.42);
    const manYield = clamp01(0.66 + yf * 0.28);
    const manMoist = clamp01(0.55 + yf * 0.37);

    const focusManure = s.focusSoil === 'manure';

    drawBackdrop(ctx, c, 'plain');
    drawFloor(ctx, c, BENCH_Y, { seams: false });

    this._drawHeader(
      ctx, c,
      `10-Year Soil Health Lab (Year ${yr})`,
      'Slide from Year 1 to Year 10: Chemical-Only NPK cracks & depletes soil, while Manure builds rich humus!'
    );

    // Helper for stylized Kurzgesagt cloud puffs
    const drawCloud = (cx0, cy0, scale, fillCol) => {
      ctx.save();
      ctx.translate(cx0, cy0);
      ctx.scale(scale, scale);
      ctx.fillStyle = fillCol;
      ctx.beginPath();
      ctx.arc(-11, 2, 7.5, 0, Math.PI * 2);
      ctx.arc(-2, -3, 10, 0, Math.PI * 2);
      ctx.arc(9, 1, 8, 0, Math.PI * 2);
      ctx.arc(17, 4, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(-13, 3, 30, 6.5);
      ctx.restore();
    };

    // Helper to draw one lush soil cross-section column
    const drawSoilCol = (x, y, w, h, kind, active) => {
      const isMan = kind === 'manure';
      const health = isMan ? manHumus : chemHumus;
      const moist = isMan ? manMoist : chemMoist;
      const surfY = y + 112;

      ctx.save();
      rr(ctx, x, y, w, h, 14);
      ctx.clip();

      // 1. WARM SKY & HORIZON GRADIENT
      const skyG = ctx.createLinearGradient(x, y, x, surfY);
      if (isMan) {
        skyG.addColorStop(0, '#38bdf8');
        skyG.addColorStop(0.56, '#bae6fd');
        skyG.addColorStop(1, '#fef9c3');
      } else {
        // Warm sun-baked slightly hazy sky on chemical plot
        skyG.addColorStop(0, mix('#7dd3fc', '#fcd34d', yf * 0.32));
        skyG.addColorStop(0.58, mix('#e0f2fe', '#fef3c7', 0.55 + yf * 0.35));
        skyG.addColorStop(1, mix('#fef9c3', '#fde68a', 0.45 + yf * 0.45));
      }
      ctx.fillStyle = skyG;
      ctx.fillRect(x, y, w, surfY - y + 6);

      // Soft warm sun glow in upper sky corner
      const sunX = isMan ? x + w - 26 : x + 26;
      const sunY = y + 40;
      const sunHalo = ctx.createRadialGradient(sunX, sunY, 3, sunX, sunY, 44);
      sunHalo.addColorStop(0, alpha('#fef08a', isMan ? 0.85 : 0.92));
      sunHalo.addColorStop(0.45, alpha('#fde047', isMan ? 0.28 : 0.36));
      sunHalo.addColorStop(1, alpha('#fef08a', 0));
      ctx.fillStyle = sunHalo;
      ctx.beginPath();
      ctx.arc(sunX, sunY, 44, 0, Math.PI * 2);
      ctx.fill();

      // Subtle drifting Kurzgesagt clouds
      const drift = Math.sin(s.t * 0.25 + (isMan ? 0 : 1.8)) * 6;
      drawCloud(x + 42 + drift, y + 44, 0.72, alpha('#ffffff', isMan ? 0.85 : 0.62));
      drawCloud(x + 150 - drift * 0.7, y + 54, 0.58, alpha('#fffbeb', isMan ? 0.78 : 0.55));

      // Distant soft horizon hills behind soil rim
      ctx.beginPath();
      ctx.moveTo(x, surfY + 2);
      ctx.quadraticCurveTo(x + w * 0.28, surfY - 18, x + w * 0.58, surfY - 6);
      ctx.quadraticCurveTo(x + w * 0.84, surfY - 16, x + w, surfY - 4);
      ctx.lineTo(x + w, surfY + 4);
      ctx.closePath();
      ctx.fillStyle = isMan
        ? alpha('#86efac', 0.75)
        : alpha(mix('#bef264', '#d6c198', yf), 0.78);
      ctx.fill();

      // 2. LAYERED SOIL STRATA (organic wavy topsoil -> subsoil)
      const topSoilTop = isMan
        ? mix('#6b3410', '#3b1c0b', yf)
        : mix('#a16207', '#d9c095', yf);
      const topSoilBot = isMan
        ? mix('#4a220a', '#241006', yf)
        : mix('#8a5a2b', '#cbb082', yf);
      const subSoilTop = isMan
        ? mix('#54270d', '#2c1508', yf)
        : mix('#9e8c74', '#c5b79f', yf);
      const subSoilBot = isMan
        ? mix('#3b1a08', '#1a0c04', yf)
        : mix('#786c5c', '#afa18b', yf);

      // Subsoil base fill
      const subG = ctx.createLinearGradient(x, surfY + 108, x, y + h);
      subG.addColorStop(0, subSoilTop);
      subG.addColorStop(1, subSoilBot);
      ctx.fillStyle = subG;
      ctx.fillRect(x, surfY + 92, w, h - (surfY - y) - 90);

      // Topsoil rich organic wave band
      const topG = ctx.createLinearGradient(x, surfY, x, surfY + 124);
      topG.addColorStop(0, topSoilTop);
      topG.addColorStop(1, topSoilBot);
      ctx.fillStyle = topG;
      ctx.beginPath();
      ctx.moveTo(x, surfY);
      ctx.lineTo(x + w, surfY);
      ctx.lineTo(x + w, surfY + 116);
      ctx.bezierCurveTo(x + w * 0.72, surfY + 126, x + w * 0.34, surfY + 106, x, surfY + 118);
      ctx.closePath();
      ctx.fill();

      if (isMan) {
        // --- MANURE + HUMUS SOIL DETAILS ---
        // Crumbly organic humus aggregates & compost flecks
        const nFlecks = Math.round(28 + yf * 36);
        for (let i = 0; i < nFlecks; i++) {
          const fx = x + 8 + ((i * 37 + 13) % (w - 16));
          const fy = surfY + 10 + ((i * 29 + 7) % 180);
          const fr = 1.6 + (i % 4) * 0.85;
          ctx.beginPath();
          ctx.ellipse(fx, fy, fr * 1.25, fr * 0.85, (i * 0.7) % Math.PI, 0, Math.PI * 2);
          ctx.fillStyle = i % 3 === 0
            ? '#160a04'
            : (i % 3 === 1 ? '#5c2c12' : alpha('#a16207', 0.65));
          ctx.fill();
        }
        // Subtle tiny golden compost straw flecks in upper humus
        ctx.strokeStyle = alpha('#d97706', 0.55);
        ctx.lineWidth = 1.1;
        for (let i = 0; i < 10; i++) {
          const sx0 = x + 14 + ((i * 43) % (w - 28));
          const sy0 = surfY + 10 + ((i * 19) % 52);
          ctx.beginPath();
          ctx.moveTo(sx0, sy0);
          ctx.lineTo(sx0 + 5, sy0 + (i % 2 === 0 ? 2.5 : -2.2));
          ctx.stroke();
        }

        // Glistening translucent blue water-moisture pockets nestled in humus
        const nPockets = Math.round(7 + moist * 11);
        for (let i = 0; i < nPockets; i++) {
          const px = x + 16 + ((i * 41 + 9) % (w - 32));
          const py = surfY + 22 + ((i * 31 + 11) % 146) + Math.sin(s.t * 1.8 + i) * 1.4;
          const pr = 4.2 + (i % 3) * 1.6;
          const pg = ctx.createRadialGradient(px - pr * 0.25, py - pr * 0.25, 0.8, px, py, pr * 1.45);
          pg.addColorStop(0, alpha('#e0f2fe', 0.92));
          pg.addColorStop(0.5, alpha('#38bdf8', 0.62));
          pg.addColorStop(1, alpha('#0284c7', 0));
          ctx.fillStyle = pg;
          ctx.beginPath();
          ctx.ellipse(px, py, pr * 1.35, pr * 0.95, (i * 0.6) % Math.PI, 0, Math.PI * 2);
          ctx.fill();

          // Crisp glossy water highlight
          ctx.beginPath();
          ctx.arc(px - pr * 0.28, py - pr * 0.22, pr * 0.28, 0, Math.PI * 2);
          ctx.fillStyle = alpha('#ffffff', 0.88);
          ctx.fill();
        }

        // Dark soil burrows + animated cute segmented earthworms!
        const nWorms = yr >= 4 ? 3 : 2;
        for (let i = 0; i < nWorms; i++) {
          const baseWx = x + 22 + (i % 2) * 74;
          const wy = surfY + 56 + i * 44;
          const wx = baseWx + Math.sin(s.t * 0.85 + i * 2.1) * 12;

          // Dark excavated soil burrow tunnel behind worm
          ctx.save();
          ctx.lineCap = 'round';
          ctx.strokeStyle = alpha('#4a220d', 0.55);
          ctx.lineWidth = 17;
          ctx.beginPath();
          ctx.moveTo(baseWx - 16, wy + 2);
          ctx.quadraticCurveTo(baseWx + 24, wy - 7, baseWx + 62, wy + 3);
          ctx.stroke();

          ctx.strokeStyle = '#140803';
          ctx.lineWidth = 13;
          ctx.stroke();
          ctx.restore();

          drawEarthworm(ctx, wx, wy, 44, s.t, i * 2.1);
        }
      } else {
        // --- CHEMICAL NPK PARCELS & DRY CRACKED SOIL DETAILS ---
        // Dusty pale sediment streaks & dry mineral pebbles
        for (let i = 0; i < 24; i++) {
          const dx = x + 8 + ((i * 31 + 5) % (w - 16));
          const dy = surfY + 14 + ((i * 23 + 9) % 176);
          ctx.beginPath();
          ctx.arc(dx, dy, 1.4 + (i % 3) * 0.65, 0, Math.PI * 2);
          ctx.fillStyle = i % 2 === 0 ? alpha('#f5ebd6', 0.42) : alpha('#786855', 0.45);
          ctx.fill();
        }

        // Realistic branching dry-earth fissure cracks (grow deeper & wider Yr 2 -> Yr 10)
        const crackAmt = clamp01((yr - 1) / 8);
        if (crackAmt > 0.08) {
          const fissures = [
            { x0: x + 36, depth: 92 * crackAmt, dir: -1, w0: 2.2 + crackAmt * 2.4 },
            { x0: x + 102, depth: 128 * crackAmt, dir: 1, w0: 2.8 + crackAmt * 3.0 },
            { x0: x + 166, depth: 98 * crackAmt, dir: -1, w0: 2.2 + crackAmt * 2.4 },
          ];
          fissures.forEach((f, idx) => {
            const d = f.depth;
            const p0 = { x: f.x0, y: surfY + 1 };
            const p1 = { x: f.x0 + f.dir * 9, y: surfY + d * 0.30 };
            const p2 = { x: f.x0 - f.dir * 7, y: surfY + d * 0.62 };
            const p3 = { x: f.x0 + f.dir * 4, y: surfY + d };

            // Sunlit dry crust rim highlight on right edge of fissure
            ctx.save();
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.strokeStyle = alpha('#f5e6c8', 0.65);
            ctx.lineWidth = f.w0 + 2.0;
            ctx.beginPath();
            ctx.moveTo(p0.x + 1.4, p0.y);
            ctx.lineTo(p1.x + 1.2, p1.y);
            ctx.lineTo(p2.x + 0.8, p2.y);
            ctx.lineTo(p3.x, p3.y);
            ctx.stroke();

            // Dark tapered V-shaped chasm polygon
            ctx.fillStyle = '#3b2e21';
            ctx.beginPath();
            ctx.moveTo(p0.x - f.w0 * 0.65, p0.y);
            ctx.lineTo(p1.x - f.w0 * 0.42, p1.y);
            ctx.lineTo(p2.x - f.w0 * 0.22, p2.y);
            ctx.lineTo(p3.x, p3.y);
            ctx.lineTo(p2.x + f.w0 * 0.22, p2.y);
            ctx.lineTo(p1.x + f.w0 * 0.42, p1.y);
            ctx.lineTo(p0.x + f.w0 * 0.65, p0.y);
            ctx.closePath();
            ctx.fill();

            // Secondary branching hairline cracks off p1 and p2
            ctx.strokeStyle = '#4a3a2a';
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(p1.x, p1.y);
            ctx.lineTo(p1.x - f.dir * 16, p1.y + 16 * crackAmt);
            ctx.lineTo(p1.x - f.dir * 24, p1.y + 28 * crackAmt);
            ctx.stroke();

            if (crackAmt > 0.35) {
              ctx.lineWidth = 1.1;
              ctx.beginPath();
              ctx.moveTo(p2.x, p2.y);
              ctx.lineTo(p2.x + f.dir * 18, p2.y + 14 * crackAmt);
              ctx.stroke();
              if (idx === 1) {
                ctx.beginPath();
                ctx.moveTo(p1.x, p1.y);
                ctx.lineTo(p1.x + 14, p1.y + 22 * crackAmt);
                ctx.stroke();
              }
            }
            ctx.restore();
          });
        }

        // Chalky synthetic NPK pellets scattered along parched surface
        for (let i = 0; i < 9; i++) {
          const px = x + 15 + i * 22;
          const py = surfY + 2 + (i % 2) * 2.2;
          ctx.beginPath();
          ctx.arc(px, py + 1, 2.8, 0, Math.PI * 2);
          ctx.fillStyle = alpha('#574736', 0.35);
          ctx.fill();
          ctx.beginPath();
          ctx.arc(px, py, 2.6, 0, Math.PI * 2);
          ctx.fillStyle = i % 3 === 0 ? '#e0f2fe' : '#f8fafc';
          ctx.fill();
          ctx.strokeStyle = '#94a3b8';
          ctx.lineWidth = 0.85;
          ctx.stroke();
        }
      }

      // 3. ORGANIC SURFACE TURF / CRUST RIM
      ctx.beginPath();
      ctx.moveTo(x, surfY + 3);
      for (let gx = 0; gx <= w; gx += 16) {
        const wave = Math.sin((gx / w) * Math.PI * 4 + (isMan ? 0 : 1.2)) * 1.8;
        ctx.lineTo(x + gx, surfY - 3 + wave);
      }
      ctx.lineTo(x + w, surfY + 4);
      ctx.closePath();
      ctx.fillStyle = isMan ? '#16a34a' : mix('#84a938', '#bfa980', yf);
      ctx.fill();

      // Tiny grass blades along manure turf
      if (isMan) {
        ctx.strokeStyle = '#15803d';
        ctx.lineWidth = 1.3;
        ctx.lineCap = 'round';
        for (let gx = 10; gx < w - 8; gx += 12) {
          ctx.beginPath();
          ctx.moveTo(x + gx, surfY - 2);
          ctx.lineTo(x + gx + ((gx % 24 === 10) ? -2.5 : 2.5), surfY - 7);
          ctx.stroke();
        }
      }

      // 4. THREE CROP STALKS + ROOT NETWORKS
      for (let i = 0; i < 3; i++) {
        const sx = x + 42 + i * 61;
        const sway = Math.sin(s.t * 1.9 + i * 1.3 + (isMan ? 0 : 1.1));
        const shootH = isMan ? lerp(40, 56, yf) : lerp(50, 26, yf);
        const rootDepth = isMan ? lerp(58, 114, yf) : lerp(40, 21, yf);
        const rootSpread = isMan ? lerp(24, 34, yf) : lerp(18, 11, yf);
        drawRootSystem(ctx, sx, surfY + 3, rootDepth, rootSpread, health);
        drawCropShoot(ctx, sx, surfY - 1, shootH, health, sway);
      }

      // 5. TOP TITLE PILL & BOTTOM STATUS BADGE
      pill(ctx, c, isMan ? 'Manure + Humus' : 'Chemical NPK Only', x + w / 2, y + 18, {
        bg: isMan ? '#15803d' : '#dc2626',
        ink: '#ffffff',
        size: 11,
      });

      pill(
        ctx, c,
        isMan ? 'Rich Humus · Worms Active' : (yr >= 4 ? 'Cracked Dry · 0 Worms' : 'Short Spike · No Humus'),
        x + w / 2, y + h - 18,
        {
          bg: isMan ? alpha('#dcfce7', 0.95) : alpha('#fee2e2', 0.95),
          ink: isMan ? '#14532d' : '#991b1b',
          size: 9.8,
        }
      );

      ctx.restore();

      // Column border (highlighted when focused)
      rr(ctx, x, y, w, h, 14);
      ctx.strokeStyle = active ? (isMan ? '#16a34a' : '#ef4444') : alpha(c.stroke, 0.7);
      ctx.lineWidth = active ? 3 : 1.6;
      ctx.stroke();
    };

    // Left column: Chemical-Only NPK (x=18..224)
    drawSoilCol(18, 64, 206, 334, 'chemical', !focusManure);
    // Right column: Manure + Humus (x=234..440)
    drawSoilCol(234, 64, 206, 334, 'manure', focusManure);

    // --- RIGHT SOIL METRICS & 10-YEAR TREND CARD (x=452..664, y=64..398) ---
    const cx = 452, cy = 64, cw = 212, ch = 334;
    rr(ctx, cx, cy, cw, ch, 16);
    ctx.fillStyle = alpha(c.bgSurface, 0.97);
    ctx.fill();
    ctx.strokeStyle = focusManure ? c.good : c.bad;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Header
    rr(ctx, cx + 10, cy + 10, cw - 20, 32, 10);
    ctx.fillStyle = alpha(focusManure ? c.good : c.bad, 0.16);
    ctx.fill();
    ctx.font = font(c, 900, 12);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`Year ${yr} Soil Scorecard`, cx + cw / 2, cy + 26);

    // Mini 10-Year Fertility Trend Sparkline (y=50..146)
    const gx = cx + 18, gy = cy + 62, gw = cw - 36, gh = 64;
    rr(ctx, gx - 6, cy + 48, gw + 12, gh + 34, 8);
    ctx.fillStyle = alpha(c.raised, 0.55);
    ctx.fill();

    // Compact legend above sparkline (zero overlap)
    ctx.font = font(c, 700, 9);
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#16a34a';
    ctx.fillRect(gx, cy + 54, 10, 2.5);
    ctx.textAlign = 'left';
    ctx.fillStyle = c.label;
    ctx.fillText('Manure', gx + 14, cy + 55);

    ctx.fillStyle = '#ef4444';
    ctx.fillRect(gx + 78, cy + 54, 4, 2.5);
    ctx.fillRect(gx + 84, cy + 54, 4, 2.5);
    ctx.fillStyle = c.label;
    ctx.fillText('NPK Only', gx + 92, cy + 55);

    // Axes
    ctx.strokeStyle = alpha(c.labelMuted, 0.55);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.lineTo(gx, gy + gh);
    ctx.lineTo(gx + gw, gy + gh);
    ctx.stroke();

    // Green rising curve (Manure + Humus)
    ctx.strokeStyle = '#16a34a';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(gx, gy + gh * 0.54);
    ctx.quadraticCurveTo(gx + gw * 0.5, gy + gh * 0.32, gx + gw, gy + gh * 0.10);
    ctx.stroke();

    // Red spike-then-crash curve (Chemical NPK)
    ctx.save();
    ctx.setLineDash([5, 3]);
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(gx, gy + gh * 0.22);
    ctx.quadraticCurveTo(gx + gw * 0.22, gy + gh * 0.08, gx + gw, gy + gh * 0.86);
    ctx.stroke();
    ctx.restore();

    // Current year vertical marker + live curve dots
    const curX = gx + yf * gw;
    ctx.strokeStyle = alpha(c.accent, 0.65);
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(curX, gy);
    ctx.lineTo(curX, gy + gh);
    ctx.stroke();

    const manCurveY = gy + gh * ((1 - yf) * (1 - yf) * 0.54 + 2 * (1 - yf) * yf * 0.32 + yf * yf * 0.10);
    const chemCurveY = gy + gh * ((1 - yf) * (1 - yf) * 0.22 + 2 * (1 - yf) * yf * 0.08 + yf * yf * 0.86);
    for (const [dotY, dotCol] of [[manCurveY, '#16a34a'], [chemCurveY, '#ef4444']]) {
      ctx.beginPath();
      ctx.arc(curX, dotY, 3.4, 0, Math.PI * 2);
      ctx.fillStyle = dotCol;
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }

    ctx.font = font(c, 700, 9.5);
    ctx.fillStyle = c.labelMuted;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('Yr 1', gx, gy + gh + 3);
    ctx.textAlign = 'center';
    ctx.fillText('Yr 5', gx + gw / 2, gy + gh + 3);
    ctx.textAlign = 'right';
    ctx.fillText('Yr 10', gx + gw, gy + gh + 3);

    // Focused soil meters
    const humVal = focusManure ? manHumus : chemHumus;
    const moiVal = focusManure ? manMoist : chemMoist;
    const yldVal = focusManure ? manYield : chemYield;
    const barCol = focusManure ? '#16a34a' : '#ef4444';

    ctx.font = font(c, 800, 10.5);
    ctx.fillStyle = barCol;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(focusManure ? 'Viewing: Manure + Humus' : 'Viewing: Chemical-Only NPK', cx + cw / 2, cy + 154);

    drawMeterBar(ctx, c, cx + 16, cy + 190, cw - 32, 13, humVal, barCol, 'Humus Content', `${Math.round(humVal * 100)}%`);
    drawMeterBar(ctx, c, cx + 16, cy + 232, cw - 32, 13, moiVal, '#0ea5e9', 'Moisture Held', `${Math.round(moiVal * 100)}%`);
    drawMeterBar(ctx, c, cx + 16, cy + 274, cw - 32, 13, yldVal, '#f59e0b', 'Crop Health', `${Math.round(yldVal * 100)}%`);

    pill(ctx, c, focusManure ? 'Earthworms: Active' : 'Earthworms: 0 (Depleted)', cx + cw / 2, cy + 312, {
      bg: focusManure ? c.good : c.bad,
      ink: inkOn(c, focusManure ? c.good : c.bad),
      size: 10.5,
    });

    // --- BOTTOM CONTROL TRAY ---
    this._drawSlider(
      ctx, c, 'soilYear', 28, 466, 360, yf,
      'Elapsed Farming Years (Year 1 -> Year 10)',
      `Year ${yr}`
    );
    this._drawButton(
      ctx, c, 412, 446, 244, 38,
      focusManure ? 'Focus: Manure + Humus' : 'Focus: Chemical-Only',
      focusManure,
      () => {
        s.focusSoil = focusManure ? 'chemical' : 'manure';
        if (s.focusSoil === 'manure') this._triggerCelebration(340, 220);
        this._emitAction(s.focusSoil === 'manure' ? 'steady-balance' : 'couple-or-perturb');
      },
      focusManure ? '#16a34a' : '#ef4444'
    );
  }

  // =========================================================================
  // MODE 4: PLANT CELL (CHLOROPLAST + MITOCHONDRIA 24/7 ATP)
  // =========================================================================
  _drawPlantMito(ctx, c) {
    const s = this._s;
    const lf = clamp01(s.lightFrac);
    const isDay = lf > 0.48;

    drawBackdrop(ctx, c, 'lab');
    drawFloor(ctx, c, BENCH_Y, { seams: false });

    this._drawHeader(
      ctx, c,
      'Plant Cell Organelles: Chloroplast vs Mitochondrion',
      'Toggle Daylight & Nighttime: chloroplasts pause in darkness, while mitochondria power ATP 24/7!'
    );

    // --- LEFT SUNLIT / MOONLIT MICROSCOPE PLANT CELL STAGE (x=18..444, y=64..398) ---
    const fx = 18, fy = 64, fw = 426, fh = 334;
    ctx.save();
    rr(ctx, fx, fy, fw, fh, 16);
    ctx.clip();

    // Warm sunlit / cool moonlit lab-microscope field gradient
    const bgG = ctx.createRadialGradient(fx + fw * 0.65, fy + 48, 14, fx + fw * 0.5, fy + fh * 0.55, fw * 0.78);
    bgG.addColorStop(0, mix('#1e293b', '#fef9c3', lf));
    bgG.addColorStop(0.55, mix('#0f172a', '#ecfccb', lf));
    bgG.addColorStop(1, mix('#090d16', '#bbf7d0', lf));
    ctx.fillStyle = bgG;
    ctx.fillRect(fx, fy, fw, fh);

    // Subtle twilight stars when dark
    if (lf < 0.65) {
      const starA = clamp01((0.65 - lf) / 0.55);
      for (let i = 0; i < 14; i++) {
        const sx0 = fx + 24 + ((i * 67) % (fw - 48));
        const sy0 = fy + 16 + ((i * 23) % 44);
        const tw = 0.5 + 0.5 * Math.sin(s.t * 3.2 + i * 1.9);
        ctx.beginPath();
        ctx.arc(sx0, sy0, 1.3 + (i % 2) * 0.7, 0, Math.PI * 2);
        ctx.fillStyle = alpha('#fef9c3', starA * (0.35 + tw * 0.55));
        ctx.fill();
      }
    }

    // Celestial Sun or Crescent Moon at top-right
    const celX = fx + fw - 44, celY = fy + 34;
    if (isDay) {
      // Soft golden sun halo
      const halo = ctx.createRadialGradient(celX, celY, 6, celX, celY, 44);
      halo.addColorStop(0, alpha('#fde047', 0.85));
      halo.addColorStop(1, alpha('#facc15', 0));
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(celX, celY, 44, 0, Math.PI * 2);
      ctx.fill();
      // Rotating sun rays
      for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI) / 5 + s.t * 0.22;
        ctx.strokeStyle = alpha('#f59e0b', 0.78);
        ctx.lineWidth = 2.4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(celX + Math.cos(a) * 20, celY + Math.sin(a) * 20);
        ctx.lineTo(celX + Math.cos(a) * 28, celY + Math.sin(a) * 28);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(celX, celY, 15.5, 0, Math.PI * 2);
      ctx.fillStyle = '#facc15';
      ctx.fill();
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 1.8;
      ctx.stroke();
    } else {
      const mHalo = ctx.createRadialGradient(celX, celY, 4, celX, celY, 34);
      mHalo.addColorStop(0, alpha('#e2e8f0', 0.45));
      mHalo.addColorStop(1, alpha('#94a3b8', 0));
      ctx.fillStyle = mHalo;
      ctx.beginPath();
      ctx.arc(celX, celY, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(celX, celY, 15, 0, Math.PI * 2);
      ctx.fillStyle = '#fef08a';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(celX + 7, celY - 4, 13, 0, Math.PI * 2);
      ctx.fillStyle = mix('#1e293b', '#fef9c3', lf);
      ctx.fill();
    }

    // --- ORGANIC CUTAWAY PLANT CELL ---
    const cwX = fx + 24, cwY = fy + 58, cwW = fw - 48, cwH = fh - 72;
    // Outer drop shadow
    rr(ctx, cwX + 4, cwY + 6, cwW, cwH, 32);
    ctx.fillStyle = alpha('#052e16', 0.24);
    ctx.fill();

    // Thick layered cellulose cell wall
    rr(ctx, cwX, cwY, cwW, cwH, 30);
    ctx.fillStyle = '#15803d';
    ctx.fill();
    ctx.strokeStyle = '#052e16';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Mid cellulose layer
    rr(ctx, cwX + 6, cwY + 6, cwW - 12, cwH - 12, 25);
    ctx.fillStyle = '#4ade80';
    ctx.fill();

    // Inner plasma membrane + translucent cytoplasm
    const cytG = ctx.createRadialGradient(fx + fw * 0.46, fy + 160, 18, fx + fw * 0.5, fy + 210, 210);
    cytG.addColorStop(0, mix('#d1fae5', '#f7fee7', lf));
    cytG.addColorStop(0.65, mix('#a7f3d0', '#dcfce7', lf));
    cytG.addColorStop(1, mix('#6ee7b7', '#bbf7d0', lf));
    rr(ctx, cwX + 11, cwY + 11, cwW - 22, cwH - 22, 21);
    ctx.fillStyle = cytG;
    ctx.fill();
    ctx.strokeStyle = '#16a34a';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Subtle organic cytoplasm stipples
    ctx.fillStyle = alpha('#15803d', 0.14);
    for (let i = 0; i < 24; i++) {
      const gx = cwX + 24 + ((i * 53) % (cwW - 48));
      const gy = cwY + 24 + ((i * 37) % (cwH - 48));
      ctx.beginPath();
      ctx.arc(gx, gy, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Small shaded Nucleus (upper-left inside cell)
    const nucX = cwX + 58, nucY = cwY + 48;
    const nucG = ctx.createRadialGradient(nucX - 6, nucY - 5, 2, nucX, nucY, 24);
    nucG.addColorStop(0, '#ddd6fe');
    nucG.addColorStop(0.6, '#a855f7');
    nucG.addColorStop(1, '#6b21a8');
    ctx.beginPath();
    ctx.ellipse(nucX, nucY, 25, 18, -0.18, 0, Math.PI * 2);
    ctx.fillStyle = nucG;
    ctx.fill();
    ctx.strokeStyle = '#581c87';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(nucX + 4, nucY - 1, 6, 0, Math.PI * 2);
    ctx.fillStyle = '#4c1d95';
    ctx.fill();
    ctx.font = font(c, 800, 9.5);
    ctx.fillStyle = '#581c87';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText('Nucleus', nucX, nucY + 21);

    // Large Central Vacuole (upper-center-right inside cell)
    const vacX = cwX + 108, vacY = cwY + 22, vacW = 216, vacH = 54;
    const vacG = ctx.createLinearGradient(vacX, vacY, vacX, vacY + vacH);
    vacG.addColorStop(0, alpha('#e0f2fe', 0.88));
    vacG.addColorStop(1, alpha('#7dd3fc', 0.56));
    rr(ctx, vacX, vacY, vacW, vacH, 22);
    ctx.fillStyle = vacG;
    ctx.fill();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    // Glossy highlight arc on vacuole
    ctx.beginPath();
    ctx.moveTo(vacX + 24, vacY + 10);
    ctx.quadraticCurveTo(vacX + vacW * 0.45, vacY + 4, vacX + vacW - 34, vacY + 11);
    ctx.strokeStyle = alpha('#ffffff', 0.72);
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.font = font(c, 800, 10.5);
    ctx.fillStyle = '#0369a1';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Central Vacuole', vacX + vacW / 2, vacY + vacH / 2 + 2);

    // Organelle positions
    const chX = fx + 122, chY = fy + 220;
    const mX = fx + 306, mY = fy + 220;

    // Golden sunbeams streaming diagonally onto Chloroplast in Daylight!
    if (isDay) {
      ctx.save();
      const beamAlpha = clamp01((lf - 0.45) / 0.45) * 0.34;
      for (const off of [-26, 0, 26]) {
        const bG = ctx.createLinearGradient(celX - 18, celY + 10, chX + off, chY - 12);
        bG.addColorStop(0, alpha('#fde047', beamAlpha));
        bG.addColorStop(1, alpha('#fef08a', 0.02));
        ctx.fillStyle = bG;
        ctx.beginPath();
        ctx.moveTo(celX - 24 + off * 0.25, celY + 12);
        ctx.lineTo(celX - 6 + off * 0.25, celY + 18);
        ctx.lineTo(chX + off + 22, chY - 8);
        ctx.lineTo(chX + off - 18, chY - 18);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    // Subtle glucose transfer pathway between Chloroplast and Mitochondrion
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = isDay ? alpha('#d97706', 0.55) : alpha('#64748b', 0.35);
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(chX + 52, chY - 14);
    ctx.quadraticCurveTo((chX + mX) / 2, chY - 46, mX - 52, mY - 14);
    ctx.stroke();
    ctx.restore();

    // Draw detailed Cutaway Chloroplast (left) & Mitochondrion (right)
    drawChloroplastCutaway(ctx, chX, chY, 70, 41, -0.09, isDay, s.t);
    drawMitochondrionCutaway(ctx, mX, mY, 70, 41, 0.08, s.t);

    // Animated glowing Glucose orbs!
    if (isDay) {
      // Flowing freshly made Glucose from Chloroplast -> Mitochondrion
      for (let i = 0; i < 4; i++) {
        const u = (s.t * 0.36 + i * 0.25) % 1;
        const gx = lerp(chX + 46, mX - 48, u);
        const gy = lerp(chY - 10, mY - 10, u) - Math.sin(u * Math.PI) * 28;
        drawGlucoseOrb(ctx, gx, gy, 5.2, Math.sin(u * Math.PI) * 1.15);
      }
      ctx.font = font(c, 800, 9.5);
      ctx.fillStyle = '#b45309';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText('Glucose ->', (chX + mX) / 2, chY - 36);
    } else {
      // At night: stored glucose reserves from cytoplasm feed Mitochondrion
      for (let i = 0; i < 3; i++) {
        const u = (s.t * 0.32 + i * 0.33) % 1;
        const gx = lerp(fx + 216, mX - 46, u);
        const gy = lerp(chY - 42, mY - 10, u);
        drawGlucoseOrb(ctx, gx, gy, 4.5, Math.sin(u * Math.PI) * 1.1);
      }
      ctx.font = font(c, 800, 9.5);
      ctx.fillStyle = '#92400e';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText('Stored sugar ->', fx + 226, chY - 42);
    }

    // Tiny blue O2 bubbles entering Mitochondrion 24/7
    for (let i = 0; i < 3; i++) {
      const u = (s.t * 0.4 + i * 0.33) % 1;
      const ox = lerp(mX + 64, mX + 26, u);
      const oy = lerp(mY - 56, mY - 18, u);
      ctx.beginPath();
      ctx.arc(ox, oy, 3.6, 0, Math.PI * 2);
      ctx.fillStyle = alpha('#38bdf8', Math.sin(u * Math.PI) * 0.9);
      ctx.fill();
      ctx.strokeStyle = alpha('#0369a1', Math.sin(u * Math.PI) * 0.85);
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    ctx.font = font(c, 800, 9);
    ctx.fillStyle = '#0369a1';
    ctx.textAlign = 'left';
    ctx.fillText('+ O2', mX + 46, mY - 52);

    // Radiating glowing ATP energy sparks 24/7 (BOTH Day AND Night!)
    for (let i = 0; i < 7; i++) {
      const a = (i * Math.PI * 2) / 7 + s.t * 0.95;
      const u = (s.t * 0.65 + i * 0.17) % 1;
      const dist = 36 + u * 34;
      const sx0 = mX + Math.cos(a) * dist * 1.12;
      const sy0 = mY + Math.sin(a) * dist * 0.72;
      drawAtpSpark(ctx, sx0, sy0, 4.2 + (1 - u) * 1.6, Math.sin(u * Math.PI));
    }

    // Organelle caption pills (cleanly below each organelle)
    pill(ctx, c, isDay ? 'Chloroplast (Active)' : 'Chloroplast (Paused)', chX, chY + 60, {
      bg: isDay ? '#15803d' : '#64748b',
      ink: '#ffffff',
      size: 10.5,
    });
    pill(ctx, c, 'Mitochondrion (ATP 24/7)', mX, mY + 60, {
      bg: '#ea580c',
      ink: '#ffffff',
      size: 10.5,
    });

    // Top-left status badge inside stage
    pill(ctx, c, isDay ? 'Daylight · Sunbeams ON' : 'Nighttime · No Sunlight', fx + 12, fy + 22, {
      align: 'left',
      bg: isDay ? '#d97706' : '#334155',
      ink: '#ffffff',
      size: 10.5,
    });

    ctx.restore();

    // Crisp outer stage border
    rr(ctx, fx, fy, fw, fh, 16);
    ctx.strokeStyle = isDay ? '#16a34a' : '#475569';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // --- RIGHT LIVE DUAL-METER DASHBOARD CARD (x=454..664, y=64..398) ---
    const rx = 454, ry = 64, rw = 210, rh = 334;
    rr(ctx, rx, ry, rw, rh, 16);
    ctx.fillStyle = alpha(c.bgSurface, 0.97);
    ctx.fill();
    ctx.strokeStyle = isDay ? '#16a34a' : '#ea580c';
    ctx.lineWidth = 2;
    ctx.stroke();

    rr(ctx, rx + 10, ry + 10, rw - 20, 34, 10);
    ctx.fillStyle = isDay ? alpha('#f59e0b', 0.18) : alpha('#334155', 0.16);
    ctx.fill();
    ctx.font = font(c, 900, 12);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(isDay ? 'Daylight Metabolism' : 'Nighttime Metabolism', rx + rw / 2, ry + 27);

    // Dual Meters: Glucose Production vs ATP Energy Output
    const gluFrac = isDay ? clamp01(0.4 + lf * 0.6) : 0.02;
    drawMeterBar(
      ctx, c, rx + 16, ry + 78, rw - 32, 16,
      gluFrac,
      isDay ? '#22c55e' : '#94a3b8',
      'Glucose Production',
      isDay ? `${Math.round(gluFrac * 100)}%` : '0% (Dark)'
    );
    ctx.font = font(c, 600, 10);
    ctx.fillStyle = c.labelMuted;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(isDay ? 'Chloroplast captures sunlight' : 'Chloroplast pauses at night', rx + 16, ry + 98);

    drawMeterBar(
      ctx, c, rx + 16, ry + 146, rw - 32, 16,
      0.96,
      '#f97316',
      'ATP Energy Output',
      '100% (24/7)'
    );
    ctx.font = font(c, 700, 10);
    ctx.fillStyle = '#c2410c';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('Mitochondria never pause!', rx + 16, ry + 166);

    pill(ctx, c, isDay ? 'Both Organelles Active' : 'Mitochondria Power Cell!', rx + rw / 2, ry + 202, {
      bg: isDay ? '#16a34a' : '#ea580c',
      ink: '#ffffff',
      size: 10.5,
    });

    // Clear 2-bullet explanation box
    rr(ctx, rx + 12, ry + 224, rw - 24, 98, 10);
    ctx.fillStyle = alpha(c.raised, 0.65);
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.35);
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.font = font(c, 700, 10.5);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    if (s.hideObsText) {
      ctx.fillText('Toggle Day & Night below', rx + 20, ry + 240);
      ctx.fillText('and compare Glucose vs', rx + 20, ry + 258);
      ctx.fillText('ATP output meters.', rx + 20, ry + 276);
    } else {
      ctx.fillText('1. Chloroplast (Day only)', rx + 18, ry + 234);
      ctx.font = font(c, 600, 9.8);
      ctx.fillStyle = c.labelMuted;
      ctx.fillText('   Light + CO2 -> Glucose', rx + 18, ry + 249);
      ctx.font = font(c, 700, 10.5);
      ctx.fillStyle = c.label;
      ctx.fillText('2. Mitochondrion (24/7)', rx + 18, ry + 272);
      ctx.font = font(c, 600, 9.8);
      ctx.fillStyle = c.labelMuted;
      ctx.fillText('   Glucose + O2 -> ATP energy', rx + 18, ry + 287);
      ctx.fillText('   powers cell day & night!', rx + 18, ry + 301);
    }

    // --- BOTTOM CONTROL TRAY ---
    this._drawButton(ctx, c, 24, 446, 142, 38, 'Daylight (Sun)', isDay, () => {
      s.lightFrac = 0.88;
      this._triggerCelebration(chX, chY);
      this._emitAction('basal-state');
    }, '#d97706');

    this._drawButton(ctx, c, 176, 446, 152, 38, 'Nighttime (Moon)', !isDay, () => {
      s.lightFrac = 0.10;
      this._triggerCelebration(mX, mY);
      this._emitAction('couple-or-perturb');
    }, '#334155');

    this._drawSlider(ctx, c, 'dayLight', 352, 466, 304, lf, 'Sunlight Level (Night <-> Day)', isDay ? 'Daylight' : 'Night');
  }

  // =========================================================================
  // MODE 5: XYLEM VS PHLOEM BOTANICAL STEM CUTAWAY
  // =========================================================================
  _drawXylemPhloem(ctx, c) {
    const s = this._s;
    const sink = s.phloemSink || 'both'; // 'root' | 'shoot' | 'both'

    drawBackdrop(ctx, c, 'plain');
    drawFloor(ctx, c, BENCH_Y, { seams: false });

    this._drawHeader(
      ctx, c,
      'Plant Stem Vascular Cutaway: Xylem vs Phloem',
      'Switch the Phloem sink: Xylem pulls water strictly UP, while Phloem transports sugar UP & DOWN!'
    );

    // --- LEFT BOTANICAL STEM CUTAWAY STAGE (x=18..444, y=64..398) ---
    const sx = 18, sy = 64, sw = 426, sh = 334;
    const canopyBot = sy + 72;
    const soilTop = sy + 266;

    ctx.save();
    rr(ctx, sx, sy, sw, sh, 16);
    ctx.clip();

    // 1) Sunlit Sky & Leaf Canopy Band (top)
    const skyG = ctx.createLinearGradient(0, sy, 0, canopyBot + 16);
    skyG.addColorStop(0, '#bae6fd');
    skyG.addColorStop(1, '#f0fdf4');
    ctx.fillStyle = skyG;
    ctx.fillRect(sx, sy, sw, canopyBot - sy + 18);

    // Subtle sunlit warm backdrop behind stem
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(sx, canopyBot, sw, soilTop - canopyBot);

    // 2) Rich Dark Soil Cross-Section (bottom)
    const soilG = ctx.createLinearGradient(0, soilTop, 0, sy + sh);
    soilG.addColorStop(0, '#78350f');
    soilG.addColorStop(1, '#451a03');
    ctx.fillStyle = soilG;
    ctx.fillRect(sx, soilTop, sw, sy + sh - soilTop);
    ctx.fillStyle = '#16a34a';
    ctx.fillRect(sx, soilTop - 3, sw, 5);
    // Soil pebbles
    ctx.fillStyle = alpha('#a16207', 0.45);
    for (let i = 0; i < 16; i++) {
      ctx.beginPath();
      ctx.ellipse(sx + 18 + (i * 29) % (sw - 36), soilTop + 14 + (i % 4) * 14, 4 + (i % 3), 2.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // --- SUNLIT GREEN LEAF CANOPY (top of stem) ---
    const drawCanopyLeaf = (lx, ly, rxL, ryL, ang, col = '#22c55e') => {
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(ang);
      ctx.beginPath();
      ctx.ellipse(rxL * 0.7, 0, rxL, ryL, 0, 0, Math.PI * 2);
      ctx.fillStyle = col;
      ctx.fill();
      ctx.strokeStyle = '#14532d';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      // Midrib vein
      ctx.beginPath();
      ctx.moveTo(-rxL * 0.2, 0);
      ctx.lineTo(rxL * 1.45, 0);
      ctx.strokeStyle = alpha('#dcfce7', 0.8);
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.restore();
    };
    const sway = Math.sin(s.t * 2.0) * 0.04;
    drawCanopyLeaf(sx + 128, canopyBot - 16, 42, 16, -2.55 + sway, '#16a34a');
    drawCanopyLeaf(sx + 150, canopyBot - 22, 46, 17, -2.1 + sway, '#22c55e');
    drawCanopyLeaf(sx + 304, canopyBot - 18, 44, 16, -0.58 - sway, '#22c55e');
    drawCanopyLeaf(sx + 324, canopyBot - 12, 38, 15, -0.18 - sway, '#16a34a');

    // Transpiration water vapor wisps rising from left canopy leaves!
    for (let i = 0; i < 4; i++) {
      const u = (s.t * 0.42 + i * 0.25) % 1;
      const wx = sx + 68 + i * 24 + Math.sin(u * 5 + i) * 4;
      const wy = canopyBot - 24 - u * 34;
      ctx.beginPath();
      ctx.arc(wx, wy, 2.6, 0, Math.PI * 2);
      ctx.fillStyle = alpha('#38bdf8', Math.sin(u * Math.PI) * 0.75);
      ctx.fill();
    }

    // Tender Growing Shoot Apex Bud (top-right above Phloem)
    const shootX = sx + 286, shootY = canopyBot - 36;
    if (sink === 'shoot' || sink === 'both') {
      const shGlow = ctx.createRadialGradient(shootX, shootY, 4, shootX, shootY, 34);
      shGlow.addColorStop(0, alpha('#fde047', 0.72));
      shGlow.addColorStop(1, alpha('#facc15', 0));
      ctx.fillStyle = shGlow;
      ctx.beginPath();
      ctx.arc(shootX, shootY, 34, 0, Math.PI * 2);
      ctx.fill();
    }
    drawCanopyLeaf(shootX - 2, shootY + 12, 20, 9, -2.2 + sway, '#84cc16');
    drawCanopyLeaf(shootX + 2, shootY + 12, 20, 9, -0.95 - sway, '#a3e635');
    ctx.beginPath();
    ctx.ellipse(shootX, shootY + 4, 8, 13, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#bef264';
    ctx.fill();
    ctx.strokeStyle = '#3f6212';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // --- ROOTS IN SOIL (bottom) ---
    // Left water-absorbing fibrous roots under Xylem
    const xX = sx + 148;
    ctx.save();
    ctx.strokeStyle = '#fef3c7';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    for (const dxR of [-44, -22, 0, 22, 40]) {
      ctx.beginPath();
      ctx.moveTo(xX, soilTop + 2);
      ctx.quadraticCurveTo(xX + dxR * 0.6, soilTop + 24, xX + dxR, soilTop + 52 - Math.abs(dxR) * 0.25);
      ctx.stroke();
    }
    // Tiny blue water drops entering left root hairs
    for (let i = 0; i < 3; i++) {
      const u = (s.t * 0.5 + i * 0.33) % 1;
      drawWaterDroplet(ctx, xX - 26 + i * 26, lerp(soilTop + 46, soilTop + 8, u), 3.6);
    }
    ctx.restore();

    // Right plump Storage Root (carrot-like tuber) under Phloem!
    const pX = sx + 280;
    if (sink === 'root' || sink === 'both') {
      const rGlow = ctx.createRadialGradient(pX, soilTop + 28, 6, pX, soilTop + 28, 42);
      rGlow.addColorStop(0, alpha('#fde047', 0.65));
      rGlow.addColorStop(1, alpha('#f59e0b', 0));
      ctx.fillStyle = rGlow;
      ctx.beginPath();
      ctx.arc(pX, soilTop + 28, 42, 0, Math.PI * 2);
      ctx.fill();
    }
    const rootG = ctx.createLinearGradient(pX - 24, soilTop, pX + 24, soilTop);
    rootG.addColorStop(0, '#fdba74');
    rootG.addColorStop(0.5, '#f97316');
    rootG.addColorStop(1, '#c2410c');
    ctx.beginPath();
    ctx.moveTo(pX - 22, soilTop + 2);
    ctx.quadraticCurveTo(pX - 18, soilTop + 34, pX, soilTop + 60);
    ctx.quadraticCurveTo(pX + 18, soilTop + 34, pX + 22, soilTop + 2);
    ctx.closePath();
    ctx.fillStyle = rootG;
    ctx.fill();
    ctx.strokeStyle = '#9a3412';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // --- WOODY PLANT STEM CUTAWAY BODY (middle) ---
    const stemX = sx + 56, stemW = sw - 112;
    const stemY = canopyBot - 4, stemH = soilTop - canopyBot + 8;
    const barkG = ctx.createLinearGradient(stemX, 0, stemX + stemW, 0);
    barkG.addColorStop(0, '#14532d');
    barkG.addColorStop(0.08, '#22c55e');
    barkG.addColorStop(0.14, '#dcfce7');
    barkG.addColorStop(0.86, '#dcfce7');
    barkG.addColorStop(0.92, '#22c55e');
    barkG.addColorStop(1, '#14532d');
    rr(ctx, stemX, stemY, stemW, stemH, 10);
    ctx.fillStyle = barkG;
    ctx.fill();
    ctx.strokeStyle = '#14532d';
    ctx.lineWidth = 2.4;
    ctx.stroke();

    // Cutaway recessed pith window inside stem
    rr(ctx, stemX + 18, stemY + 6, stemW - 36, stemH - 12, 8);
    ctx.fillStyle = '#f8fafc';
    ctx.fill();
    ctx.strokeStyle = alpha('#15803d', 0.35);
    ctx.lineWidth = 1.4;
    ctx.stroke();

    const tubeY = stemY + 12, tubeH = stemH - 24;

    // --- LEFT CONDUIT: XYLEM (Thick dead lignified pipe + helical spiral rings, Water UP ONLY) ---
    // Companion xylem tracheid/fibre sliver on far left
    rr(ctx, xX - 54, tubeY + 6, 14, tubeH - 12, 6);
    ctx.fillStyle = '#d6d3d1';
    ctx.fill();
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Main wide hollow Xylem vessel
    rr(ctx, xX - 30, tubeY, 60, tubeH, 7);
    const xylG = ctx.createLinearGradient(xX - 30, 0, xX + 30, 0);
    xylG.addColorStop(0, '#bae6fd');
    xylG.addColorStop(0.5, '#f0f9ff');
    xylG.addColorStop(1, '#bae6fd');
    ctx.fillStyle = xylG;
    ctx.fill();

    // Helical spiral lignin thickening rings inside pipe
    ctx.save();
    rr(ctx, xX - 27, tubeY + 2, 54, tubeH - 4, 5);
    ctx.clip();
    for (let k = 0; k < 9; k++) {
      const ry0 = tubeY + 10 + k * 21;
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = 3.6;
      ctx.beginPath();
      ctx.moveTo(xX - 28, ry0);
      ctx.quadraticCurveTo(xX, ry0 + 7, xX + 28, ry0 + 13);
      ctx.stroke();
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
    ctx.restore();

    // Thick lignified outer walls
    rr(ctx, xX - 30, tubeY, 60, tubeH, 7);
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 6.5;
    ctx.stroke();
    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 2.4;
    ctx.stroke();

    // Animated glistening blue water + mineral droplets moving STRICTLY UPWARD!
    for (let i = 0; i < 6; i++) {
      const u = (s.t * 0.46 + i / 6) % 1;
      const dy = tubeY + tubeH - 12 - u * (tubeH - 24);
      const dx = xX + (i % 2 === 0 ? -11 : 11);
      drawWaterDroplet(ctx, dx, dy, 5.2);
      // Tiny dissolved mineral ion speck beside droplet
      ctx.beginPath();
      ctx.arc(dx + (i % 2 === 0 ? 7 : -7), dy + 5, 2.0, 0, Math.PI * 2);
      ctx.fillStyle = '#0d9488';
      ctx.fill();
    }

    // Crisp upward transpiration pull chevron arrow beside Xylem
    const axX = xX + 42;
    ctx.strokeStyle = '#0284c7';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(axX, tubeY + tubeH - 26);
    ctx.lineTo(axX, tubeY + 26);
    ctx.moveTo(axX - 7, tubeY + 36);
    ctx.lineTo(axX, tubeY + 25);
    ctx.lineTo(axX + 7, tubeY + 36);
    ctx.stroke();

    // --- RIGHT CONDUIT: PHLOEM (Living sieve-tube + perforated sieve plates + nucleated Companion Cells) ---
    rr(ctx, pX - 30, tubeY, 60, tubeH, 7);
    const phlG = ctx.createLinearGradient(pX - 30, 0, pX + 30, 0);
    phlG.addColorStop(0, '#bbf7d0');
    phlG.addColorStop(0.5, '#f0fdf4');
    phlG.addColorStop(1, '#bbf7d0');
    ctx.fillStyle = phlG;
    ctx.fill();
    ctx.strokeStyle = '#15803d';
    ctx.lineWidth = 3.2;
    ctx.stroke();

    // Subtle living cytoplasmic strands inside sieve tube
    ctx.strokeStyle = alpha('#15803d', 0.25);
    ctx.lineWidth = 1.2;
    for (const off of [-12, 0, 12]) {
      ctx.beginPath();
      ctx.moveTo(pX + off, tubeY + 4);
      ctx.bezierCurveTo(pX + off + 4, tubeY + tubeH * 0.35, pX + off - 4, tubeY + tubeH * 0.65, pX + off, tubeY + tubeH - 4);
      ctx.stroke();
    }

    // Perforated Sieve Plates (2 horizontal emerald bands with open oval pores)
    for (const spY of [tubeY + Math.round(tubeH * 0.34), tubeY + Math.round(tubeH * 0.67)]) {
      rr(ctx, pX - 28, spY - 4, 56, 8, 2);
      ctx.fillStyle = '#15803d';
      ctx.fill();
      for (let k = -2; k <= 2; k++) {
        ctx.beginPath();
        ctx.ellipse(pX + k * 10, spY, 2.3, 3.6, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#fef9c3';
        ctx.fill();
      }
    }

    // Nucleated Companion Cells stacked right alongside the Phloem sieve tube!
    const ccX = pX + 34, ccW = 28;
    const cellH = tubeH / 3;
    for (let i = 0; i < 3; i++) {
      const cy0 = tubeY + i * cellH + 2;
      const ch0 = cellH - 4;
      rr(ctx, ccX, cy0, ccW, ch0, 6);
      ctx.fillStyle = '#86efac';
      ctx.fill();
      ctx.strokeStyle = '#15803d';
      ctx.lineWidth = 1.8;
      ctx.stroke();
      // Prominent shaded purple Nucleus + Nucleolus
      const nx = ccX + ccW / 2, ny = cy0 + ch0 / 2;
      ctx.beginPath();
      ctx.ellipse(nx, ny, 6.5, 9.5, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#9333ea';
      ctx.fill();
      ctx.strokeStyle = '#581c87';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(nx + 1.2, ny - 1.5, 2.4, 0, Math.PI * 2);
      ctx.fillStyle = '#3b0764';
      ctx.fill();
      // Fine plasmodesmata pores connecting companion cell -> sieve tube
      ctx.strokeStyle = '#15803d';
      ctx.lineWidth = 1.4;
      for (const pyOff of [-10, 0, 10]) {
        ctx.beginPath();
        ctx.moveTo(ccX - 4, ny + pyOff);
        ctx.lineTo(ccX + 2, ny + pyOff);
        ctx.stroke();
      }
    }

    // Animated glowing golden Sucrose/Sugar Orbs (responds to Switch Sink!)
    for (let i = 0; i < 6; i++) {
      const u = (s.t * 0.36 + i / 6) % 1;
      const goUp = sink === 'shoot' ? true : sink === 'root' ? false : (i % 2 === 0);
      const dy = goUp ? tubeY + tubeH - 12 - u * (tubeH - 24) : tubeY + 12 + u * (tubeH - 24);
      const dx = sink === 'both' ? (pX + (goUp ? -12 : 12)) : (pX + (i % 2 === 0 ? -10 : 10));
      drawGlucoseOrb(ctx, dx, dy, 5.2, 1);
    }

    // Directional amber arrow beside Phloem showing active translocation direction
    const apX = pX - 42;
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(apX, tubeY + 26);
    ctx.lineTo(apX, tubeY + tubeH - 26);
    if (sink === 'shoot' || sink === 'both') {
      ctx.moveTo(apX - 7, tubeY + 36);
      ctx.lineTo(apX, tubeY + 25);
      ctx.lineTo(apX + 7, tubeY + 36);
    }
    if (sink === 'root' || sink === 'both') {
      ctx.moveTo(apX - 7, tubeY + tubeH - 36);
      ctx.lineTo(apX, tubeY + tubeH - 25);
      ctx.lineTo(apX + 7, tubeY + tubeH - 36);
    }
    ctx.stroke();

    // Clean non-overlapping labels
    pill(ctx, c, 'XYLEM (UP)', xX - 6, sy + 20, { bg: '#0284c7', ink: '#ffffff', size: 10.5 });
    pill(ctx, c, sink === 'shoot' ? 'PHLOEM (UP)' : sink === 'root' ? 'PHLOEM (DOWN)' : 'PHLOEM (2-WAY)', pX + 12, sy + 20, {
      bg: '#15803d',
      ink: '#ffffff',
      size: 10.5,
    });
    pill(ctx, c, 'Soil Water In', xX - 6, sy + sh - 16, { bg: alpha('#e0f2fe', 0.94), ink: '#0369a1', size: 9.8 });
    pill(ctx, c, 'Storage Root', pX + 10, sy + sh - 16, { bg: alpha('#fef3c7', 0.94), ink: '#92400e', size: 9.8 });

    ctx.restore();

    // Crisp outer border
    rr(ctx, sx, sy, sw, sh, 16);
    ctx.strokeStyle = '#15803d';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // --- RIGHT COMPARISON DASHBOARD CARD (x=454..664, y=64..398) ---
    const rx = 454, ry = 64, rw = 210, rh = 334;
    rr(ctx, rx, ry, rw, rh, 16);
    ctx.fillStyle = alpha(c.bgSurface, 0.97);
    ctx.fill();
    ctx.strokeStyle = c.stroke;
    ctx.lineWidth = 2;
    ctx.stroke();

    rr(ctx, rx + 10, ry + 10, rw - 20, 32, 10);
    ctx.fillStyle = alpha('#16a34a', 0.14);
    ctx.fill();
    ctx.font = font(c, 900, 12);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Live Transport Flow', rx + rw / 2, ry + 26);

    // Live direction badges
    pill(ctx, c, 'Xylem: UP ONLY', rx + rw / 2, ry + 62, { bg: '#0284c7', ink: '#ffffff', size: 9.8 });
    const phlLabel = sink === 'shoot' ? 'Phloem: UP (Shoot)' : sink === 'root' ? 'Phloem: DOWN (Root)' : 'Phloem: TWO-WAY (Up + Down)';
    pill(ctx, c, phlLabel, rx + rw / 2, ry + 90, { bg: '#d97706', ink: '#ffffff', size: 9.8 });

    // Xylem card
    rr(ctx, rx + 12, ry + 112, rw - 24, 98, 10);
    ctx.fillStyle = alpha('#0ea5e9', 0.12);
    ctx.fill();
    ctx.strokeStyle = alpha('#0284c7', 0.4);
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.font = font(c, 800, 11);
    ctx.fillStyle = '#0369a1';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('Xylem Vessels', rx + 20, ry + 120);
    ctx.font = font(c, 600, 9.8);
    ctx.fillStyle = c.label;
    ctx.fillText('- Dead hollow lignified pipe', rx + 20, ry + 139);
    ctx.fillText('- Spiral wall thickening', rx + 20, ry + 155);
    ctx.fillText('- Water + minerals strictly UP', rx + 20, ry + 171);
    ctx.fillText('- Driven by transpiration pull', rx + 20, ry + 187);

    // Phloem card
    rr(ctx, rx + 12, ry + 220, rw - 24, 102, 10);
    ctx.fillStyle = alpha('#22c55e', 0.12);
    ctx.fill();
    ctx.strokeStyle = alpha('#16a34a', 0.45);
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.font = font(c, 800, 11);
    ctx.fillStyle = '#15803d';
    ctx.fillText('Phloem Sieve Tubes', rx + 20, ry + 228);
    ctx.font = font(c, 600, 9.8);
    ctx.fillStyle = c.label;
    ctx.fillText('- Living perforated sieve plates', rx + 20, ry + 247);
    ctx.fillText('- Nucleated companion cells', rx + 20, ry + 263);
    ctx.fillText('- Pumps sucrose UP & DOWN', rx + 20, ry + 279);
    ctx.fillText('- Feeds shoots & storage roots', rx + 20, ry + 295);

    // --- BOTTOM CONTROL TRAY: SWITCH SINK TOGGLE ---
    this._drawButton(ctx, c, 24, 446, 204, 38, 'Sink: Storage Root (Down)', sink === 'root', () => {
      s.phloemSink = 'root';
      this._triggerCelebration(pX, soilTop + 26);
      this._emitAction('basal-state');
    }, '#d97706');

    this._drawButton(ctx, c, 238, 446, 204, 38, 'Sink: Growing Shoot (Up)', sink === 'shoot', () => {
      s.phloemSink = 'shoot';
      this._triggerCelebration(shootX, shootY);
      this._emitAction('couple-or-perturb');
    }, '#16a34a');

    this._drawButton(ctx, c, 452, 446, 204, 38, 'Both Ways (Up & Down)', sink === 'both', () => {
      s.phloemSink = 'both';
      this._triggerCelebration(pX, tubeY + tubeH / 2);
      this._emitAction('steady-balance');
    }, '#7c3aed');
  }

  // =========================================================================
  // MODE 6: TENDON VS LIGAMENT MEDICAL-ATLAS JOINT ILLUSTRATION
  // =========================================================================
  _drawTendonLigament(ctx, c) {
    const s = this._s;
    const f = clamp(s.flexFrac, 0.1, 0.9);
    const hl = s.jointHighlight || 'both'; // 'both' | 'tendon' | 'ligament'

    drawBackdrop(ctx, c, 'plain');
    drawFloor(ctx, c, BENCH_Y, { seams: false });

    this._drawHeader(
      ctx, c,
      'Human Joint Anatomy: Tendon vs Ligament',
      'Flex the joint & highlight tissues: Tendon pulls Bone via Muscle; Ligament binds Bone to Bone!'
    );

    // --- LEFT WARM MEDICAL-ATLAS PARCHMENT CARD (x=18..444, y=64..398) ---
    const sx = 18, sy = 64, sw = 426, sh = 334;
    ctx.save();
    rr(ctx, sx, sy, sw, sh, 16);
    ctx.clip();

    // Warm medical-atlas parchment background
    const parchG = ctx.createRadialGradient(sx + sw * 0.45, sy + sh * 0.45, 24, sx + sw * 0.5, sy + sh * 0.5, sw * 0.72);
    parchG.addColorStop(0, '#fffdf7');
    parchG.addColorStop(0.68, '#f8f0df');
    parchG.addColorStop(1, '#ebdcb9');
    ctx.fillStyle = parchG;
    ctx.fillRect(sx, sy, sw, sh);

    // Subtle double-lined medical atlas plate inner border
    rr(ctx, sx + 8, sy + 8, sw - 16, sh - 16, 11);
    ctx.strokeStyle = alpha('#a89370', 0.45);
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Joint Hinge Geometry
    const J = { x: sx + 196, y: sy + 206 };
    const B1 = { x: sx + 94, y: sy + 72 }; // Upper bone (Humerus / Femur)
    const ang = 0.22 - f * 1.08;           // Lower bone pivots upward as f increases
    const bone2Len = 148;
    const B2 = { x: J.x + Math.cos(ang) * bone2Len, y: J.y + Math.sin(ang) * bone2Len };

    // Translucent Synovial Joint Capsule halo behind joint
    ctx.beginPath();
    ctx.arc(J.x, J.y, 34, 0, Math.PI * 2);
    ctx.fillStyle = alpha('#bae6fd', 0.28);
    ctx.fill();
    ctx.strokeStyle = alpha('#0284c7', 0.35);
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 4]);
    ctx.stroke();
    ctx.setLineDash([]);

    // Shaded Ivory Bones (Humerus/Femur & Radius/Tibia)
    const j1 = { x: J.x - 10, y: J.y - 10 };
    const j2 = { x: J.x + Math.cos(ang) * 14, y: J.y + Math.sin(ang) * 14 };
    drawAnatomicalBone(ctx, B1, j1, 12, 16, 18);
    drawAnatomicalBone(ctx, j2, B2, 11, 16, 14);

    // Glossy Blue-White Articular Cartilage Caps coating facing bone heads
    const bone1Ang = Math.atan2(j1.y - B1.y, j1.x - B1.x);
    drawJointCartilageCap(ctx, j1.x, j1.y, 17, bone1Ang - 0.85, bone1Ang + 0.85);
    drawJointCartilageCap(ctx, j2.x, j2.y, 15.5, ang + Math.PI - 0.85, ang + Math.PI + 0.85);

    // --- ELASTIC TEAL-GOLD LIGAMENT CROSS-BANDS (Bone -> Bone) ---
    ctx.save();
    ctx.globalAlpha = hl === 'tendon' ? 0.26 : 1;
    const ligTopA = { x: J.x - 28, y: J.y - 32 };
    const ligTopB = { x: J.x - 36, y: J.y - 8 };
    const ligBotA = { x: J.x + Math.cos(ang) * 34 - Math.sin(ang) * 14, y: J.y + Math.sin(ang) * 34 + Math.cos(ang) * 14 };
    const ligBotB = { x: J.x + Math.cos(ang) * 40 + Math.sin(ang) * 13, y: J.y + Math.sin(ang) * 40 - Math.cos(ang) * 13 };
    // Criss-crossing elastic bands stabilizing Bone -> Bone!
    drawElasticLigamentBand(ctx, ligTopA, { x: J.x - 2, y: J.y + 8 }, ligBotA, 6.2, hl === 'ligament');
    drawElasticLigamentBand(ctx, ligTopB, { x: J.x + 6, y: J.y + 20 }, ligBotB, 6.2, hl === 'ligament');
    ctx.restore();

    // --- STRIATED CORAL-RED SKELETAL MUSCLE BELLY + PEARLESCENT TENDON (Muscle -> Bone) ---
    const mOrigin = { x: sx + 124, y: sy + 88 };
    const tAttach = { x: lerp(J.x, B2.x, 0.42), y: lerp(J.y, B2.y, 0.42) };
    // Muscle shortens slightly & bulges visibly thicker as flexion increases!
    const mDistal = {
      x: lerp(mOrigin.x, tAttach.x, 0.64 - f * 0.08),
      y: lerp(mOrigin.y, tAttach.y, 0.64 - f * 0.08),
    };
    const muscleBulge = 18 + f * 12;

    // Pearlescent-white Tendon cord firmly anchoring Muscle -> Bone
    ctx.save();
    ctx.globalAlpha = hl === 'ligament' ? 0.28 : 1;
    drawPearlescentTendon(ctx, mDistal, tAttach, 7.2, hl === 'tendon');
    // Insertion anchor flare on bone
    ctx.beginPath();
    ctx.arc(tAttach.x, tAttach.y, 5.2, 0, Math.PI * 2);
    ctx.fillStyle = '#f8fafc';
    ctx.fill();
    ctx.strokeStyle = hl === 'tendon' ? '#b45309' : '#64748b';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Animated muscle-pull tension chevron along Tendon when flexing or highlighting Tendon
    if (f > 0.35 || hl === 'tendon') {
      const pullAng = Math.atan2(mDistal.y - tAttach.y, mDistal.x - tAttach.x);
      const px = lerp(tAttach.x, mDistal.x, 0.46) + Math.cos(pullAng + Math.PI / 2) * 14;
      const py = lerp(tAttach.y, mDistal.y, 0.46) + Math.sin(pullAng + Math.PI / 2) * 14;
      const qx = px + Math.cos(pullAng) * 26;
      const qy = py + Math.sin(pullAng) * 26;
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(qx, qy);
      ctx.moveTo(qx - Math.cos(pullAng - 0.5) * 8, qy - Math.sin(pullAng - 0.5) * 8);
      ctx.lineTo(qx, qy);
      ctx.lineTo(qx - Math.cos(pullAng + 0.5) * 8, qy - Math.sin(pullAng + 0.5) * 8);
      ctx.stroke();
    }
    ctx.restore();

    // Striated Coral-Red Muscle Belly (drawn over origin & proximal tendon)
    ctx.save();
    ctx.globalAlpha = hl === 'ligament' ? 0.45 : 1;
    drawStriatedMuscle(ctx, mOrigin, mDistal, muscleBulge);
    ctx.restore();

    // Subtle bone name annotations in muted atlas ink
    ctx.font = font(c, 800, 9.5);
    ctx.fillStyle = '#78716c';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText('Humerus', sx + 122, sy + 162);
    ctx.textAlign = 'left';
    ctx.fillText('Radius', Math.min(sx + sw - 54, B2.x - 16), Math.min(sy + sh - 52, B2.y + 24));

    // Clean non-overlapping Medical-Atlas Leader Callout Tags
    const mMid = { x: (mOrigin.x + mDistal.x) / 2, y: (mOrigin.y + mDistal.y) / 2 - muscleBulge * 0.4 };
    const tMid = { x: (mDistal.x + tAttach.x) / 2, y: (mDistal.y + tAttach.y) / 2 };
    const lMid = { x: J.x - 4, y: J.y + 12 };

    drawLeaderTag(ctx, c, sx + 92, sy + 32, mMid.x, mMid.y, 'Skeletal Muscle', { bg: '#be123c', size: 10 });
    drawLeaderTag(ctx, c, sx + 326, sy + 34, tMid.x, tMid.y, 'Tendon (Muscle->Bone)', {
      bg: hl === 'ligament' ? '#94a3b8' : '#d97706',
      size: 10,
    });
    drawLeaderTag(ctx, c, sx + 126, sy + sh - 24, lMid.x, lMid.y, 'Ligament (Bone->Bone)', {
      bg: hl === 'tendon' ? '#94a3b8' : '#0f766e',
      size: 10,
    });
    drawLeaderTag(ctx, c, sx + 344, sy + sh - 24, j1.x + 12, j1.y + 8, 'Cartilage Cap', {
      bg: '#0284c7',
      size: 9.8,
    });

    ctx.restore();

    // Crisp outer parchment border
    rr(ctx, sx, sy, sw, sh, 16);
    ctx.strokeStyle = '#a89370';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // --- RIGHT ANATOMICAL INSPECTOR CARD (x=454..664, y=64..398) ---
    const rx = 454, ry = 64, rw = 210, rh = 334;
    rr(ctx, rx, ry, rw, rh, 16);
    ctx.fillStyle = alpha(c.bgSurface, 0.97);
    ctx.fill();
    ctx.strokeStyle = hl === 'tendon' ? '#d97706' : hl === 'ligament' ? '#0f766e' : c.stroke;
    ctx.lineWidth = 2;
    ctx.stroke();

    rr(ctx, rx + 10, ry + 10, rw - 20, 32, 10);
    ctx.fillStyle = alpha(hl === 'tendon' ? '#f59e0b' : hl === 'ligament' ? '#14b8a6' : c.accent, 0.16);
    ctx.fill();
    ctx.font = font(c, 900, 12);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(f > 0.5 ? 'Joint Flexed (Pulling)' : 'Joint Extended', rx + rw / 2, ry + 26);

    // Live biomechanics meters
    drawMeterBar(ctx, c, rx + 16, ry + 68, rw - 32, 12, f, '#d97706', 'Tendon Pull Force', `${Math.round(f * 100)}%`);
    drawMeterBar(ctx, c, rx + 16, ry + 106, rw - 32, 12, 0.98, '#0f766e', 'Ligament Stability', '100% Safe');

    // Tendon info card
    rr(ctx, rx + 12, ry + 130, rw - 24, 90, 10);
    ctx.fillStyle = alpha('#f59e0b', hl === 'tendon' ? 0.2 : 0.1);
    ctx.fill();
    ctx.strokeStyle = hl === 'tendon' ? '#d97706' : alpha('#d97706', 0.35);
    ctx.lineWidth = hl === 'tendon' ? 2 : 1.2;
    ctx.stroke();
    ctx.font = font(c, 800, 11);
    ctx.fillStyle = '#b45309';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('Tendon (Muscle -> Bone)', rx + 20, ry + 138);
    ctx.font = font(c, 600, 9.8);
    ctx.fillStyle = c.label;
    ctx.fillText('- Tough pearlescent cord', rx + 20, ry + 157);
    ctx.fillText('- High strength, low stretch', rx + 20, ry + 173);
    ctx.fillText('- Transmits muscle pull', rx + 20, ry + 189);

    // Ligament info card
    rr(ctx, rx + 12, ry + 230, rw - 24, 92, 10);
    ctx.fillStyle = alpha('#14b8a6', hl === 'ligament' ? 0.2 : 0.1);
    ctx.fill();
    ctx.strokeStyle = hl === 'ligament' ? '#0f766e' : alpha('#0f766e', 0.35);
    ctx.lineWidth = hl === 'ligament' ? 2 : 1.2;
    ctx.stroke();
    ctx.font = font(c, 800, 11);
    ctx.fillStyle = '#0f766e';
    ctx.fillText('Ligament (Bone -> Bone)', rx + 20, ry + 238);
    ctx.font = font(c, 600, 9.8);
    ctx.fillStyle = c.label;
    ctx.fillText('- Elastic cross-bands', rx + 20, ry + 257);
    ctx.fillText('- Strong & flexible tissue', rx + 20, ry + 273);
    ctx.fillText('- Prevents bone dislocation', rx + 20, ry + 289);

    // --- BOTTOM CONTROL TRAY: FLEX SLIDER + HIGHLIGHT TENDON VS LIGAMENT ---
    this._drawSlider(
      ctx, c, 'jointFlex', 24, 466, 256, (f - 0.1) / 0.8,
      'Flex / Extend Joint',
      `${Math.round(f * 100)}% flexed`
    );
    this._drawButton(ctx, c, 300, 446, 86, 38, 'Both', hl === 'both', () => {
      s.jointHighlight = 'both';
      this._emitAction('basal-state');
    }, '#475569');
    this._drawButton(ctx, c, 396, 446, 125, 38, 'Tendon', hl === 'tendon', () => {
      s.jointHighlight = 'tendon';
      this._triggerCelebration(tMid.x, tMid.y);
      this._emitAction('couple-or-perturb');
    }, '#d97706');
    this._drawButton(ctx, c, 531, 446, 125, 38, 'Ligament', hl === 'ligament', () => {
      s.jointHighlight = 'ligament';
      this._triggerCelebration(lMid.x, lMid.y);
      this._emitAction('steady-balance');
    }, '#0f766e');
  }
}

export default PathwayMetabolismBench;
