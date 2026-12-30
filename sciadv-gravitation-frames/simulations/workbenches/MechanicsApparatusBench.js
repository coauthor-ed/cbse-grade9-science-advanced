/**
 * MechanicsApparatusBench.js — Illustrated interactive Newtonian Mechanics, Work-Energy,
 * Gravitation & Simple Machines Lab (SimScene + SimLook + SimApparatus + SimVehicles + SimFigure + SimEnergy).
 *
 * Designed for W=680 x H=520 with BENCH_Y=404 and a dedicated bottom control tray:
 *   - 'mutual-gravity'         : Starry space with Earth + Apple/Moon, equal mutual F arrows & Drop acceleration test.
 *   - 'vacuum-drop'            : Tall glass Galileo Vacuum Tube on lab bench with iron ball & feather (Air vs Vacuum).
 *   - 'work-sign'              : Wooden crate on workshop floor with Positive, Negative (friction), and Zero (wall) work.
 *   - 'work-perpendicular'     : Student carrying a heavy box horizontally with 90 deg angle square & W = 0 J counter.
 *   - 'potential-path'         : Side-by-side vertical lift vs zig-zag stairs to height h proving U = mgh path independence.
 *   - 'spring-hooke'           : Hanging coiled steel spring with brass weights (1-5 kg) & live F = kx graph.
 *   - 'spring-energy'          : Coiled spring + F-x graph with highlighted U = 1/2 kx^2 shaded energy triangle.
 *   - 'wheel-axle'             : Steering wheel & inner axle drum lifting a load with live MA = R/r readout.
 *   - 'string-tension'         : Overhead pulley / hanging bob on massless string showing uniform tension T = mg.
 *   - 'pressure-block'         : Clay brick on deformable foam pad comparing Flat (low P) vs Upright (4x P).
 *   - 'single-body-motion'     : Frictionless hockey puck gliding at constant velocity with F_net = 0.
 *   - 'book-table'             : Hardcover book on wooden table with balanced N & mg (and 3rd-law pair isolator).
 *   - 'unequal-mass-collision' : Heavy truck vs light car head-on collision showing equal F_AB = -F_BA & unequal a = F/m.
 */
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  W, H, rr, drawBackdrop, drawFloor, drawShadow, pill, alpha, darken, lighten, mix,
  clamp, clamp01, lerp, font, inkOn, Burst, vectorArrow,
} from 'simulations/base/kit/SimLook.js';
import {
  drawForceArrow, drawSpaceBackdrop, drawEarthGlobe, drawMoon,
} from 'simulations/base/kit/SimForce.js';
import { drawSpring, drawCrate, drawStairs } from 'simulations/base/kit/SimApparatus.js';
import { drawTruck, drawCar } from 'simulations/base/kit/SimVehicles.js';
import { drawFigure, figureFor, walkPhase } from 'simulations/base/kit/SimFigure.js';
import { drawWorkCounter } from 'simulations/base/kit/SimEnergy.js';
import { emitObservation } from 'simulations/base/SceneWorlds.js';

const BENCH_Y = 404;
const MODES = ['at-rest', 'isolate-fbd', 'apply-impulse-or-torque'];

const PRESET_DATA = {
  explore: {
    label: 'explore',
    title: 'Mechanical Work Lab: Positive, Negative & Zero Work',
    controlId: 'experimentAction',
    params: { experimentAction: 'at-rest', scenarioMode: 'work-sign', workType: 'positive' },
    interactiveControls: ['experimentAction'],
  },
  compare: {
    label: 'compare',
    title: 'Mechanical Work Lab: Compare Push vs Friction vs Wall',
    controlId: 'experimentAction',
    params: { experimentAction: 'isolate-fbd', scenarioMode: 'work-sign', workType: 'negative' },
    interactiveControls: ['experimentAction'],
  },
  'work-sign': {
    label: 'work-sign',
    title: 'Mechanical Work Lab: W = F · s · cos(θ)',
    controlId: 'experimentAction',
    params: { experimentAction: 'at-rest', scenarioMode: 'work-sign', workType: 'positive' },
    interactiveControls: ['experimentAction'],
  },
  'work-perpendicular': {
    label: 'work-perpendicular',
    title: 'Perpendicular Force Lab: 90° Means Zero Work',
    controlId: 'experimentAction',
    params: { experimentAction: 'at-rest', scenarioMode: 'work-perpendicular' },
    interactiveControls: ['experimentAction'],
  },
  'potential-path': {
    label: 'potential-path',
    title: 'Potential Energy Lab: Straight Lift vs Stairs',
    controlId: 'experimentAction',
    params: { experimentAction: 'at-rest', scenarioMode: 'potential-path', heightM: 3 },
    interactiveControls: ['experimentAction'],
  },
  'mutual-gravity': {
    label: 'mutual-gravity',
    title: 'Mutual Gravity Lab: Equal Pull, Unequal Acceleration',
    controlId: 'experimentAction',
    params: { experimentAction: 'at-rest', scenarioMode: 'mutual-gravity', gravBody: 'apple' },
    interactiveControls: ['experimentAction'],
  },
  'vacuum-drop': {
    label: 'vacuum-drop',
    title: 'Galileo Vacuum Tube: Iron Ball vs Feather',
    controlId: 'experimentAction',
    params: { experimentAction: 'at-rest', scenarioMode: 'vacuum-drop', inVacuum: false },
    interactiveControls: ['experimentAction'],
  },
  'pressure-block': {
    label: 'pressure-block',
    title: 'Pressure Lab: Flat vs Upright Brick on Foam',
    controlId: 'experimentAction',
    params: { experimentAction: 'at-rest', scenarioMode: 'pressure-block', upright: false },
    interactiveControls: ['experimentAction'],
  },
  'wheel-axle': {
    label: 'wheel-axle',
    title: 'Wheel & Axle Lab: Mechanical Advantage MA = R / r',
    controlId: 'experimentAction',
    params: { experimentAction: 'at-rest', scenarioMode: 'wheel-axle', wheelR: 24, axleR: 6 },
    interactiveControls: ['experimentAction'],
  },
  'string-tension': {
    label: 'string-tension',
    title: 'String Tension Lab: Uniform Tension in a Massless String',
    controlId: 'experimentAction',
    params: { experimentAction: 'at-rest', scenarioMode: 'string-tension', bobMassKg: 2.0 },
    interactiveControls: ['experimentAction'],
  },
  'spring-hooke': {
    label: 'spring-hooke',
    title: "Hooke's Law Lab: F = k x on a Coiled Steel Spring",
    controlId: 'experimentAction',
    params: { experimentAction: 'at-rest', scenarioMode: 'spring-hooke', springMassKg: 3, springK: 100 },
    interactiveControls: ['experimentAction'],
  },
  'spring-energy': {
    label: 'spring-energy',
    title: 'Elastic Potential Energy Lab: Area U = ½ k x²',
    controlId: 'experimentAction',
    params: { experimentAction: 'at-rest', scenarioMode: 'spring-energy', springMassKg: 4, springK: 100 },
    interactiveControls: ['experimentAction'],
  },
  'single-body-motion': {
    label: 'single-body-motion',
    title: "Newton's 1st Law: Frictionless Hockey Puck (F_net = 0)",
    controlId: 'experimentAction',
    params: { experimentAction: 'at-rest', scenarioMode: 'single-body-motion' },
    interactiveControls: ['experimentAction'],
  },
  'book-table': {
    label: 'book-table',
    title: 'Book on a Table: Balanced Forces vs 3rd-Law Pairs',
    controlId: 'experimentAction',
    params: { experimentAction: 'at-rest', scenarioMode: 'book-table' },
    interactiveControls: ['experimentAction'],
  },
  'unequal-mass-collision': {
    label: 'unequal-mass-collision',
    title: 'Head-On Collision: Equal Force, Huge Acceleration on Light Car',
    controlId: 'experimentAction',
    params: { experimentAction: 'at-rest', scenarioMode: 'unequal-mass-collision' },
    interactiveControls: ['experimentAction'],
  },
};

/* ---------- Modular Illustrated Prop & UI Helpers ---------- */

function drawHeaderBar(ctx, c, title, subtitle, darkSpace = false) {
  ctx.save();
  rr(ctx, 16, 10, W - 32, 46, 12);
  ctx.fillStyle = darkSpace ? 'rgba(15, 23, 42, 0.84)' : alpha(c.bgSurface, 0.92);
  ctx.fill();
  ctx.strokeStyle = darkSpace ? 'rgba(148, 163, 184, 0.35)' : alpha(c.stroke, 0.55);
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.font = font(c, 900, 15, true);
  ctx.fillStyle = darkSpace ? '#f8fafc' : c.label;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(title, 28, 16);

  if (subtitle) {
    ctx.font = font(c, 600, 11.5);
    ctx.fillStyle = darkSpace ? '#cbd5e1' : c.labelMuted;
    ctx.fillText(subtitle, 28, 36);
  }
  ctx.restore();
}

function drawTrayBg(ctx, c, darkSpace = false) {
  ctx.save();
  rr(ctx, 14, BENCH_Y + 12, W - 28, H - BENCH_Y - 22, 14);
  ctx.fillStyle = darkSpace ? 'rgba(15, 23, 42, 0.88)' : alpha(c.bgSurface, 0.94);
  ctx.fill();
  ctx.strokeStyle = darkSpace ? 'rgba(148, 163, 184, 0.32)' : alpha(c.stroke, 0.55);
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.restore();
}

function drawMetricCard(ctx, c, x, y, w, h, label, value, accentCol, darkSpace = false) {
  ctx.save();
  rr(ctx, x, y, w, h, 11);
  ctx.fillStyle = darkSpace ? 'rgba(15, 23, 42, 0.82)' : alpha(c.bgSurface, 0.95);
  ctx.fill();
  ctx.strokeStyle = accentCol || c.stroke;
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.font = font(c, 700, 10.5);
  ctx.fillStyle = darkSpace ? '#cbd5e1' : c.labelMuted;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(label.toUpperCase(), x + 10, y + 7);

  ctx.font = font(c, 900, 14.5, true);
  ctx.fillStyle = accentCol || (darkSpace ? '#ffffff' : c.label);
  ctx.fillText(value, x + 10, y + 23);
  ctx.restore();
}

function drawApple(ctx, cx, cy, r = 18) {
  ctx.save();
  ctx.translate(cx, cy);
  // Subtle glow
  ctx.beginPath();
  ctx.arc(0, 0, r + 5, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(239, 68, 68, 0.22)';
  ctx.fill();

  // Apple body (two plump lobes)
  ctx.beginPath();
  ctx.moveTo(0, -r * 0.72);
  ctx.bezierCurveTo(r * 0.55, -r * 1.15, r * 1.22, -r * 0.45, r * 0.95, r * 0.45);
  ctx.bezierCurveTo(r * 0.72, r * 1.05, r * 0.2, r * 1.02, 0, r * 0.82);
  ctx.bezierCurveTo(-r * 0.2, r * 1.02, -r * 0.72, r * 1.05, -r * 0.95, r * 0.45);
  ctx.bezierCurveTo(-r * 1.22, -r * 0.45, -r * 0.55, -r * 1.15, 0, -r * 0.72);
  ctx.closePath();
  ctx.fillStyle = '#ef4444';
  ctx.fill();
  ctx.strokeStyle = '#991b1b';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Gloss highlight
  ctx.beginPath();
  ctx.ellipse(-r * 0.36, -r * 0.24, r * 0.18, r * 0.34, -0.35, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.fill();

  // Stem
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, -r * 0.68);
  ctx.quadraticCurveTo(2, -r * 1.15, 5, -r * 1.25);
  ctx.stroke();

  // Green leaf
  ctx.beginPath();
  ctx.ellipse(r * 0.42, -r * 1.0, r * 0.38, r * 0.19, -0.45, 0, Math.PI * 2);
  ctx.fillStyle = '#22c55e';
  ctx.fill();
  ctx.strokeStyle = '#15803d';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.restore();
}

function drawIronBall(ctx, cx, cy, r = 15) {
  ctx.save();
  const grad = ctx.createRadialGradient(cx - r * 0.32, cy - r * 0.32, r * 0.15, cx, cy, r);
  grad.addColorStop(0, '#94a3b8');
  grad.addColorStop(0.55, '#475569');
  grad.addColorStop(1, '#1e293b');
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx - r * 0.32, cy - r * 0.32, r * 0.22, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.fill();
  ctx.restore();
}

function drawFeather(ctx, cx, cy, rot = 0) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);

  // Soft plume vane
  ctx.beginPath();
  ctx.moveTo(-22, 3);
  ctx.quadraticCurveTo(-8, -11, 20, -4);
  ctx.quadraticCurveTo(25, 0, 20, 4);
  ctx.quadraticCurveTo(-8, 11, -22, 3);
  ctx.closePath();
  ctx.fillStyle = '#fef3c7';
  ctx.fill();
  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Delicate barbs
  ctx.strokeStyle = 'rgba(217, 119, 6, 0.45)';
  ctx.lineWidth = 1;
  for (let bx = -12; bx <= 14; bx += 6) {
    ctx.beginPath();
    ctx.moveTo(bx, 0);
    ctx.lineTo(bx + 4, -6);
    ctx.moveTo(bx, 0);
    ctx.lineTo(bx + 4, 6);
    ctx.stroke();
  }

  // Central quill shaft
  ctx.strokeStyle = '#92400e';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-26, 4);
  ctx.quadraticCurveTo(-2, 0, 20, -1);
  ctx.stroke();
  ctx.restore();
}

function drawBrassWeights(ctx, c, cx, topY, countKg) {
  ctx.save();
  // Hook ring
  ctx.strokeStyle = '#92400e';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(cx, topY + 6, 6, Math.PI, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx, topY + 12);
  ctx.lineTo(cx, topY + 20);
  ctx.stroke();

  const slabH = 15;
  const w = 52;
  for (let i = 0; i < countKg; i++) {
    const sy = topY + 20 + i * (slabH + 2);
    rr(ctx, cx - w / 2, sy, w, slabH, 4);
    ctx.fillStyle = i % 2 === 0 ? '#f59e0b' : '#d97706';
    ctx.fill();
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Brass specular shine
    rr(ctx, cx - w / 2 + 5, sy + 3, 12, slabH - 6, 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.fill();
  }

  const totalH = 20 + countKg * (slabH + 2);
  pill(ctx, c, `${countKg} kg`, cx, topY + totalH + 14, {
    bg: '#f59e0b',
    ink: '#1e293b',
    size: 11.5,
  });
  ctx.restore();
}

function drawBrick(ctx, c, cx, bottomY, upright) {
  const bw = upright ? 54 : 156;
  const bh = upright ? 148 : 54;
  const x = cx - bw / 2;
  const y = bottomY - bh;
  ctx.save();
  // Main terracotta body
  rr(ctx, x, y, bw, bh, 6);
  ctx.fillStyle = '#c2410c';
  ctx.fill();
  ctx.strokeStyle = '#7c2d12';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Top highlight lip
  rr(ctx, x + 4, y + 4, bw - 8, 8, 3);
  ctx.fillStyle = 'rgba(254, 215, 170, 0.35)';
  ctx.fill();

  // Brick texture slots
  ctx.fillStyle = 'rgba(124, 45, 18, 0.35)';
  if (upright) {
    for (let k = 0; k < 3; k++) {
      rr(ctx, cx - 10, y + 26 + k * 38, 20, 22, 4);
      ctx.fill();
    }
  } else {
    for (let k = 0; k < 3; k++) {
      rr(ctx, x + 20 + k * 44, y + 18, 28, 18, 4);
      ctx.fill();
    }
  }

  ctx.font = font(c, 800, 12);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(upright ? '2 kg' : '2 kg Brick', cx, y + bh / 2);
  ctx.restore();
  return { x, y, w: bw, h: bh };
}

function drawBook(ctx, c, cx, bottomY, w = 144, h = 34) {
  const x = cx - w / 2;
  const y = bottomY - h;
  ctx.save();
  drawShadow(ctx, c, cx, bottomY + 2, w * 0.52, 5);
  // Bottom cover
  rr(ctx, x, bottomY - 7, w, 7, 3);
  ctx.fillStyle = '#1d4ed8';
  ctx.fill();
  // Pages block
  rr(ctx, x + 6, y + 7, w - 10, h - 14, 2);
  ctx.fillStyle = '#fef9c3';
  ctx.fill();
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(x + 8, y + h * 0.44);
  ctx.lineTo(x + w - 6, y + h * 0.44);
  ctx.moveTo(x + 8, y + h * 0.6);
  ctx.lineTo(x + w - 6, y + h * 0.6);
  ctx.stroke();
  // Top cover
  rr(ctx, x, y, w, 10, 4);
  ctx.fillStyle = '#2563eb';
  ctx.fill();
  ctx.strokeStyle = '#1e3a8a';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Spine
  rr(ctx, x, y, 16, h, 4);
  ctx.fillStyle = '#1e40af';
  ctx.fill();
  ctx.strokeStyle = '#1e3a8a';
  ctx.stroke();
  // Bookmark ribbon
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(cx + 28, bottomY - 4, 8, 12);
  // Title stripe
  ctx.font = font(c, 800, 10.5);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('PHYSICS', cx + 8, y + 5);
  ctx.restore();
}

function drawHockeyPuck(ctx, c, cx, bottomY, speed = 0) {
  ctx.save();
  drawShadow(ctx, c, cx, bottomY + 2, 34, 6);
  if (speed > 2) {
    ctx.strokeStyle = alpha(c.accent, 0.45);
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const sy = bottomY - 6 - i * 7;
      ctx.beginPath();
      ctx.moveTo(cx - 38, sy);
      ctx.lineTo(cx - 58 - i * 8, sy);
      ctx.stroke();
    }
  }
  // Cylinder side
  rr(ctx, cx - 32, bottomY - 18, 64, 18, 6);
  ctx.fillStyle = '#1e293b';
  ctx.fill();
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Top bevel ellipse
  ctx.beginPath();
  ctx.ellipse(cx, bottomY - 16, 32, 7, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#334155';
  ctx.fill();
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  // Accent stripe
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(cx - 18, bottomY - 10, 36, 3.5);
  ctx.restore();
}

function resolveMode(presetId, params) {
  if (params?.scenarioMode) return String(params.scenarioMode);
  if (params?.visualKind === 'book-table') return 'book-table';
  if (params?.visualKind === 'single-body-motion') return 'single-body-motion';
  if (params?.visualKind === 'truck-insect') return 'unequal-mass-collision';
  const direct = [
    'work-sign', 'work-perpendicular', 'potential-path', 'mutual-gravity',
    'vacuum-drop', 'pressure-block', 'wheel-axle', 'string-tension',
    'spring-hooke', 'spring-energy', 'single-body-motion', 'book-table',
    'unequal-mass-collision',
  ];
  if (direct.includes(presetId)) return presetId;
  return 'work-sign';
}

/* ---------- Main Scene Class ---------- */

export class MechanicsApparatusBench extends SimScene {
  static WORKBENCH_PRESETS = PRESET_DATA;
  static EPISODE_STATES = PRESET_DATA;
  static WIDTH = W;
  static HEIGHT = H;
  static CONTINUOUS = false;
  static DRAGGABLE = true;
  static ARIA_LABEL = 'Interactive Newtonian mechanics, work-energy, gravitation, and simple machines laboratory bench.';
  static CONTROLS = [
    {
      type: 'segmented',
      id: 'experimentAction',
      label: 'Lab Mode',
      value: 'at-rest',
      options: [
        { value: 'at-rest', label: 'Setup' },
        { value: 'isolate-fbd', label: 'Isolate FBD' },
        { value: 'apply-impulse-or-torque', label: 'Run Test' },
      ],
    },
  ];

  enter() {
    this._s = {
      presetId: 'explore',
      scenarioMode: 'work-sign',
      experimentAction: 'at-rest',
      t: 0,
      burst: null,
      // work-sign
      workType: 'positive', // 'positive' | 'negative' | 'zero'
      workForceN: 40,
      workProgress: 1,
      workPlaying: false,
      // work-perpendicular
      walkFrac: 0.35,
      walkPlaying: true,
      carryMassKg: 10,
      // potential-path
      heightM: 3,
      liftFrac: 0.7,
      liftPlaying: false,
      // mutual-gravity
      gravBody: 'apple', // 'apple' | 'moon'
      sepFrac: 0.55,
      gravDropping: false,
      gravDropT: 0,
      // vacuum-drop
      inVacuum: false,
      dropPlaying: false,
      dropT: 0,
      // pressure-block
      upright: false,
      brickMassKg: 2,
      // wheel-axle
      wheelR: 24,
      axleR: 6,
      effortN: 20,
      wheelAngle: 0,
      wheelTurning: false,
      // string-tension
      bobMassKg: 2.0,
      tensionIsolate: false,
      // spring-hooke & spring-energy
      springMassKg: 3,
      springK: 100,
      // single-body-motion
      puckX: 160,
      puckFriction: false,
      puckPushN: 0,
      puckVel: 115,
      // book-table
      bookShowPairs: false,
      // unequal-mass-collision
      massRatio: 8,
      collideT: 0,
      collidePlaying: false,
      collideIsolate: false,
      collideHitFired: false,
    };
    this._hitZones = [];
    this._dragging = null;
    this.animateFor(4000);
  }

  getControlValue(id) {
    if (id === 'experimentAction') return this._s?.experimentAction ?? 'at-rest';
    return undefined;
  }

  applyPreset(presetId, preset = null) {
    if (!this._s) this.enter();
    const id = presetId && PRESET_DATA[presetId] ? presetId : 'explore';
    const base = PRESET_DATA[id].params || {};
    const p = { ...base, ...(preset?.params || {}) };
    const mode = resolveMode(id, p);

    this._s.presetId = id;
    this._s.scenarioMode = mode;
    this._s.experimentAction = MODES.includes(String(p.experimentAction)) ? String(p.experimentAction) : 'at-rest';
    this._s.burst = null;

    if (mode === 'work-sign') {
      this._s.workType = p.workType || (p.workCase === 'slide-friction' ? 'negative' : p.workCase === 'hold-barbell' ? 'zero' : 'positive');
      this._s.workForceN = typeof p.forceN === 'number' ? clamp(p.forceN, 10, 80) : 40;
      this._s.workProgress = this._s.workType === 'zero' ? 0 : 0.75;
      this._s.workPlaying = false;
    } else if (mode === 'work-perpendicular') {
      this._s.walkFrac = typeof p.walkFrac === 'number' ? clamp01(p.walkFrac) : 0.35;
      this._s.walkPlaying = true;
    } else if (mode === 'potential-path') {
      this._s.heightM = typeof p.heightM === 'number' ? clamp(Math.round(p.heightM), 1, 5) : 3;
      this._s.liftFrac = 0.72;
      this._s.liftPlaying = false;
    } else if (mode === 'mutual-gravity') {
      this._s.gravBody = p.gravBody || (p.gravCase === 'earth-moon' ? 'moon' : 'apple');
      this._s.sepFrac = typeof p.sepFrac === 'number' ? clamp01(p.sepFrac) : 0.55;
      this._s.gravDropping = false;
      this._s.gravDropT = 0;
    } else if (mode === 'vacuum-drop') {
      this._s.inVacuum = Boolean(p.inVacuum);
      this._s.dropPlaying = false;
      this._s.dropT = 0;
    } else if (mode === 'pressure-block') {
      this._s.upright = Boolean(p.upright || (typeof p.blockArea === 'number' && p.blockArea <= 200));
      this._s.brickMassKg = 2;
    } else if (mode === 'wheel-axle') {
      this._s.wheelR = typeof p.wheelR === 'number' ? clamp(p.wheelR, 12, 36) : 24;
      this._s.axleR = typeof p.axleR === 'number' ? clamp(p.axleR, 4, 8) : 6;
      this._s.wheelAngle = 0;
      this._s.wheelTurning = false;
    } else if (mode === 'string-tension') {
      this._s.bobMassKg = typeof p.bobMassKg === 'number' ? clamp(p.bobMassKg, 0.5, 5) : 2.0;
      this._s.tensionIsolate = this._s.experimentAction === 'isolate-fbd';
    } else if (mode === 'spring-hooke' || mode === 'spring-energy') {
      this._s.springMassKg = typeof p.springMassKg === 'number' ? clamp(Math.round(p.springMassKg), 1, 5) : (mode === 'spring-energy' ? 4 : 3);
      this._s.springK = typeof p.springK === 'number' ? clamp(p.springK, 50, 150) : 100;
    } else if (mode === 'single-body-motion') {
      this._s.puckX = 160;
      this._s.puckFriction = false;
      this._s.puckPushN = 0;
      this._s.puckVel = 115;
    } else if (mode === 'book-table') {
      this._s.bookShowPairs = this._s.experimentAction === 'isolate-fbd';
    } else if (mode === 'unequal-mass-collision') {
      this._s.massRatio = typeof p.m1 === 'number' ? clamp(Math.round(p.m1), 2, 10) : 8;
      this._s.collideT = 0;
      this._s.collidePlaying = false;
      this._s.collideIsolate = this._s.experimentAction === 'isolate-fbd';
      this._s.collideHitFired = false;
    }

    this.animateFor(6000);
    this.requestUiUpdate?.();
  }

  onControlChange(id, value) {
    if (!this._s) this.enter();
    if (id !== 'experimentAction' || !MODES.includes(String(value))) return;
    const v = String(value);
    this._s.experimentAction = v;
    const mode = this._s.scenarioMode;

    if (mode === 'work-sign') {
      if (v === 'at-rest') { this._s.workType = 'positive'; this._s.workProgress = 0.7; this._s.workPlaying = false; }
      else if (v === 'isolate-fbd') { this._s.workType = 'negative'; this._s.workProgress = 0.75; this._s.workPlaying = false; }
      else { this._s.workProgress = 0; this._s.workPlaying = true; }
    } else if (mode === 'work-perpendicular') {
      this._s.walkPlaying = v !== 'at-rest';
    } else if (mode === 'potential-path') {
      if (v === 'apply-impulse-or-torque') { this._s.liftFrac = 0; this._s.liftPlaying = true; }
      else if (v === 'at-rest') { this._s.liftFrac = 0.25; this._s.liftPlaying = false; }
      else { this._s.liftFrac = 1; this._s.liftPlaying = false; }
    } else if (mode === 'mutual-gravity') {
      if (v === 'apply-impulse-or-torque') { this._s.gravDropT = 0; this._s.gravDropping = true; }
      else { this._s.gravDropping = false; this._s.gravDropT = 0; }
    } else if (mode === 'vacuum-drop') {
      if (v === 'isolate-fbd') this._s.inVacuum = true;
      if (v === 'apply-impulse-or-torque') { this._s.dropT = 0; this._s.dropPlaying = true; }
      else if (v === 'at-rest') { this._s.dropT = 0; this._s.dropPlaying = false; }
    } else if (mode === 'pressure-block') {
      this._s.upright = v !== 'at-rest';
    } else if (mode === 'wheel-axle') {
      this._s.wheelTurning = v === 'apply-impulse-or-torque';
    } else if (mode === 'string-tension') {
      this._s.tensionIsolate = v !== 'at-rest';
    } else if (mode === 'book-table') {
      this._s.bookShowPairs = v !== 'at-rest';
    } else if (mode === 'unequal-mass-collision') {
      this._s.collideIsolate = v === 'isolate-fbd';
      if (v === 'apply-impulse-or-torque') {
        this._s.collideT = 0;
        this._s.collidePlaying = true;
        this._s.collideHitFired = false;
      } else {
        this._s.collidePlaying = false;
      }
    }

    this.animateFor(7000);
    if (!this._applyingEpisodeState) {
      try { emitObservation(this, { control: 'experimentAction', value: v, source: 'learner' }); } catch (_) {}
    }
    this.requestUiUpdate?.();
  }

  _triggerBurst(x, y) {
    try { this._s.burst = new Burst(x, y, { n: 16 }); } catch (_) { this._s.burst = null; }
  }

  _emitLearner(val = 'isolate-fbd') {
    try { emitObservation(this, { control: 'experimentAction', value: val, source: 'learner' }); } catch (_) {}
  }

  update(dt) {
    if (!this._s) return;
    const s = this._s;
    s.t += dt;
    if (s.burst) {
      s.burst.update(dt);
      if (s.burst.done) s.burst = null;
    }

    if (s.scenarioMode === 'work-sign' && s.workPlaying) {
      if (s.workType === 'zero') {
        s.workProgress = 0;
        s.workPlaying = false;
      } else {
        s.workProgress = Math.min(1, s.workProgress + dt * 0.72);
        if (s.workProgress >= 1) s.workPlaying = false;
      }
    } else if (s.scenarioMode === 'work-perpendicular' && s.walkPlaying) {
      s.walkFrac = (s.walkFrac + dt * 0.16) % 1;
    } else if (s.scenarioMode === 'potential-path' && s.liftPlaying) {
      s.liftFrac = Math.min(1, s.liftFrac + dt * 0.52);
      if (s.liftFrac >= 1) {
        s.liftPlaying = false;
        this._triggerBurst(340, 120);
      }
    } else if (s.scenarioMode === 'mutual-gravity' && s.gravDropping) {
      s.gravDropT = Math.min(1, s.gravDropT + dt * 0.65);
      if (s.gravDropT >= 1) {
        s.gravDropping = false;
        this._triggerBurst(250, 224);
      }
    } else if (s.scenarioMode === 'vacuum-drop' && s.dropPlaying) {
      s.dropT = Math.min(1, s.dropT + dt * 0.42);
      if (s.dropT >= 1) {
        s.dropPlaying = false;
        if (s.inVacuum) this._triggerBurst(244, BENCH_Y - 24);
      }
    } else if (s.scenarioMode === 'wheel-axle' && s.wheelTurning) {
      s.wheelAngle += dt * 1.65;
      if (s.wheelAngle > Math.PI * 2) {
        s.wheelAngle = 0;
        s.wheelTurning = false;
      }
    } else if (s.scenarioMode === 'single-body-motion') {
      const fNet = s.puckPushN - (s.puckFriction ? 18 : 0);
      s.puckVel = clamp(s.puckVel + fNet * dt * 2.2, 0, 220);
      if (!s.puckFriction && s.puckPushN === 0 && s.puckVel < 80) s.puckVel = 115;
      s.puckX += s.puckVel * dt;
      if (s.puckX > W - 70) s.puckX = 70;
    } else if (s.scenarioMode === 'unequal-mass-collision' && s.collidePlaying) {
      s.collideT = Math.min(1, s.collideT + dt * 0.58);
      if (s.collideT >= 0.46 && !s.collideHitFired) {
        s.collideHitFired = true;
        this._triggerBurst(340, BENCH_Y - 58);
      }
      if (s.collideT >= 1) s.collidePlaying = false;
    }
  }

  busy() {
    if (!this._s) return false;
    const s = this._s;
    return Boolean(
      s.burst
      || s.workPlaying
      || (s.scenarioMode === 'work-perpendicular' && s.walkPlaying)
      || s.liftPlaying
      || s.gravDropping
      || s.dropPlaying
      || s.wheelTurning
      || s.scenarioMode === 'single-body-motion'
      || s.collidePlaying
      || s.t < 2.5
    );
  }

  pointerDown(pt) {
    if (this._workbenchReadOnly || !this._s) return;
    for (const z of this._hitZones) {
      if (pt.x >= z.x && pt.x <= z.x + z.w && pt.y >= z.y && pt.y <= z.y + z.h) {
        if (z.kind === 'slider') {
          this._dragging = z;
          this._applySlider(z, pt.x);
          this.animateFor(5000);
          return;
        }
        if (z.kind === 'button') {
          z.onClick();
          this.animateFor(7000);
          this.requestUiUpdate?.();
          return;
        }
      }
    }
  }

  pointerMove(pt) {
    if (!this._dragging || this._workbenchReadOnly) return;
    this._applySlider(this._dragging, pt.x);
    this.animateFor(4000);
  }

  pointerUp() {
    this._dragging = null;
  }

  _applySlider(z, px) {
    const u = clamp01((px - z.x) / Math.max(1, z.w));
    const s = this._s;
    if (z.id === 'sepFrac') {
      s.sepFrac = Number(lerp(0.15, 0.95, u).toFixed(2));
      s.gravDropping = false;
      s.gravDropT = 0;
    } else if (z.id === 'workForce') {
      s.workForceN = Math.round(lerp(10, 80, u) / 5) * 5;
    } else if (z.id === 'walkFrac') {
      s.walkPlaying = false;
      s.walkFrac = Number(u.toFixed(2));
    } else if (z.id === 'heightM') {
      s.heightM = Math.round(lerp(1, 5, u));
    } else if (z.id === 'springMass') {
      s.springMassKg = Math.round(lerp(1, 5, u));
    } else if (z.id === 'wheelR') {
      s.wheelR = Math.round(lerp(12, 36, u) / 2) * 2;
    } else if (z.id === 'bobMass') {
      s.bobMassKg = Math.round(lerp(0.5, 5.0, u) * 2) / 2;
    } else if (z.id === 'brickMass') {
      s.brickMassKg = Math.round(lerp(1, 5, u));
    } else if (z.id === 'puckPush') {
      s.puckPushN = Math.round(lerp(0, 30, u) / 5) * 5;
    } else if (z.id === 'massRatio') {
      s.massRatio = Math.round(lerp(2, 10, u));
    }
    this._emitLearner('isolate-fbd');
  }

  _drawButton(ctx, c, x, y, w, h, label, active, onClick, darkSpace = false) {
    if (this._workbenchReadOnly) return;
    this._hitZones.push({ kind: 'button', x, y, w, h, onClick });
    const bg = active ? c.accent : (darkSpace ? '#1e293b' : c.bgSurface);
    ctx.save();
    rr(ctx, x, y + 3, w, h, 10);
    ctx.fillStyle = active ? darken(c.accent, 0.28) : (darkSpace ? '#0f172a' : darken(c.stroke, 0.14));
    ctx.fill();
    rr(ctx, x, y, w, h, 10);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.strokeStyle = active ? darken(c.accent, 0.2) : (darkSpace ? '#475569' : c.stroke);
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.font = font(c, 800, 12);
    ctx.fillStyle = active ? '#ffffff' : (darkSpace ? '#f1f5f9' : c.label);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x + w / 2, y + h / 2);
    ctx.restore();
  }

  _drawSlider(ctx, c, id, x, y, w, u, label, valueText, darkSpace = false) {
    if (this._workbenchReadOnly) return;
    this._hitZones.push({ kind: 'slider', id, x, y: y - 14, w, h: 38 });
    ctx.save();
    ctx.font = font(c, 800, 11.5);
    ctx.fillStyle = darkSpace ? '#e2e8f0' : c.label;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'bottom';
    ctx.fillText(label, x, y - 7);
    ctx.textAlign = 'right';
    ctx.fillStyle = darkSpace ? '#38bdf8' : darken(c.accent, 0.12);
    ctx.fillText(valueText, x + w, y - 7);

    rr(ctx, x, y, w, 10, 5);
    ctx.fillStyle = darkSpace ? 'rgba(148, 163, 184, 0.35)' : alpha(c.stroke, 0.45);
    ctx.fill();
    rr(ctx, x, y, Math.max(10, w * u), 10, 5);
    ctx.fillStyle = c.accent;
    ctx.fill();

    const kx = x + w * u;
    ctx.beginPath();
    ctx.arc(kx, y + 5, 10, 0, Math.PI * 2);
    ctx.fillStyle = darkSpace ? '#0f172a' : c.bgSurface;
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
    switch (mode) {
      case 'mutual-gravity': this._drawMutualGravity(ctx, c); break;
      case 'vacuum-drop': this._drawVacuumDrop(ctx, c); break;
      case 'work-perpendicular': this._drawWorkPerpendicular(ctx, c); break;
      case 'potential-path': this._drawPotentialPath(ctx, c); break;
      case 'spring-hooke': this._drawSpringLab(ctx, c, false); break;
      case 'spring-energy': this._drawSpringLab(ctx, c, true); break;
      case 'wheel-axle': this._drawWheelAxle(ctx, c); break;
      case 'string-tension': this._drawStringTension(ctx, c); break;
      case 'pressure-block': this._drawPressureBlock(ctx, c); break;
      case 'single-body-motion': this._drawSingleBodyMotion(ctx, c); break;
      case 'book-table': this._drawBookTable(ctx, c); break;
      case 'unequal-mass-collision': this._drawUnequalCollision(ctx, c); break;
      case 'work-sign':
      default:
        this._drawWorkSign(ctx, c);
        break;
    }
    if (this._s.burst) this._s.burst.draw(ctx, c);
  }

  /* ==================== 1. MUTUAL GRAVITY ==================== */
  _drawMutualGravity(ctx, c) {
    const s = this._s;
    drawSpaceBackdrop(ctx, c, { x: 0, y: 0, w: W, h: H });
    drawHeaderBar(
      ctx, c,
      'Mutual Gravity: Equal Pull, Unequal Acceleration',
      'Earth and the Apple/Moon pull each other with equal force F — tiny mass gets huge a = F/m!',
      true
    );

    const isApple = s.gravBody === 'apple';
    const earthBaseX = 165;
    const cy = 224;
    const earthR = 68;

    const dropEase = s.gravDropT * s.gravDropT;
    const startObjX = lerp(340, 560, s.sepFrac);
    const targetObjX = earthBaseX + earthR + (isApple ? 24 : 34);
    const objX = lerp(startObjX, targetObjX, dropEase);
    const earthX = earthBaseX + dropEase * (isApple ? 0.5 : 4.5);

    // Distance factor for inverse-square force
    const rScale = lerp(0.7, 1.5, s.sepFrac);
    const baseF = isApple ? 2.0 : 1.98;
    const forceVal = baseF / (rScale * rScale);
    const forceLabel = isApple ? `F = ${forceVal.toFixed(2)} N` : `F = ${forceVal.toFixed(2)} x 10^20 N`;

    // Soft atmosphere halo + Earth
    ctx.save();
    const halo = ctx.createRadialGradient(earthX, cy, earthR * 0.85, earthX, cy, earthR + 22);
    halo.addColorStop(0, 'rgba(56, 189, 248, 0.36)');
    halo.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.beginPath();
    ctx.arc(earthX, cy, earthR + 22, 0, Math.PI * 2);
    ctx.fillStyle = halo;
    ctx.fill();
    ctx.restore();

    drawEarthGlobe(ctx, c, { cx: earthX, cy, r: earthR });
    pill(ctx, c, 'Earth (M = 6 x 10^24 kg)', earthX, cy + earthR + 24, {
      bg: '#1e3a8a', ink: '#ffffff', size: 11,
    });

    // Apple or Moon
    if (isApple) {
      drawApple(ctx, objX, cy, 18);
      pill(ctx, c, 'Apple (m = 0.2 kg)', objX, cy + 38, { bg: '#991b1b', ink: '#ffffff', size: 11 });
    } else {
      drawMoon(ctx, c, { cx: objX, cy, r: 26 });
      pill(ctx, c, 'Moon (m = 7.3 x 10^22 kg)', objX, cy + 46, { bg: '#334155', ink: '#ffffff', size: 11 });
    }

    // Equal & opposite Newton's 3rd-Law force arrows
    const arrowLen = clamp(42 + (1 / (rScale * rScale)) * 38, 38, 106);
    const eStart = earthX + earthR + 10;
    const oStart = objX - (isApple ? 24 : 32);
    if (oStart - eStart > 20) {
      const lenFit = Math.min(arrowLen, (oStart - eStart) * 0.44);
      drawForceArrow(ctx, c, {
        x: eStart, y: cy - 12, x2: eStart + lenFit, y2: cy - 12,
        col: '#38bdf8', label: forceLabel,
      });
      drawForceArrow(ctx, c, {
        x: oStart, y: cy + 16, x2: oStart - lenFit, y2: cy + 16,
        col: '#fb923c', label: forceLabel,
      });
    }

    // Live acceleration comparison cards
    const aObjText = isApple ? `${(forceVal / 0.2).toFixed(1)} m/s²` : '0.0027 m/s²';
    const aEarthText = isApple ? '3.3 x 10^-25 m/s²' : '3.3 x 10^-5 m/s²';
    drawMetricCard(ctx, c, 24, 332, 304, 58, 'Earth Acceleration (a = F / M_Earth)', `${aEarthText} (barely budges!)`, '#38bdf8', true);
    drawMetricCard(ctx, c, 352, 332, 304, 58, `${isApple ? 'Apple' : 'Moon'} Acceleration (a = F / m)`, `${aObjText} (${isApple ? 'zooms toward Earth!' : 'curves in orbit!'})`, '#fb923c', true);

    // Bottom tray
    drawTrayBg(ctx, c, true);
    this._drawSlider(ctx, c, 'sepFrac', 30, 468, 224, (s.sepFrac - 0.15) / 0.8, 'Separation r', `${rScale.toFixed(2)} r0`, true);
    this._drawButton(ctx, c, 272, 446, 134, 38, isApple ? 'Switch to Moon' : 'Switch to Apple', false, () => {
      s.gravBody = isApple ? 'moon' : 'apple';
      s.gravDropping = false;
      s.gravDropT = 0;
      this._emitLearner('isolate-fbd');
    }, true);
    this._drawButton(ctx, c, 418, 446, 236, 38, s.gravDropping ? 'Dropping...' : 'Drop & Compare Acceleration', s.gravDropping, () => {
      s.gravDropT = 0;
      s.gravDropping = true;
      this._emitLearner('apply-impulse-or-torque');
    }, true);
  }

  /* ==================== 2. VACUUM DROP ==================== */
  _drawVacuumDrop(ctx, c) {
    const s = this._s;
    drawBackdrop(ctx, c, 'lab');
    drawFloor(ctx, c, BENCH_Y, { seams: true });
    drawHeaderBar(
      ctx, c,
      'Galileo Vacuum Tube: Iron Ball vs Feather',
      'Pump out the air to remove drag — both objects accelerate together at g = 9.8 m/s²!'
    );

    const tx = 138, ty = 86, tw = 196, th = BENCH_Y - ty - 10;
    const topY = ty + 34;
    const botY = ty + th - 26;
    const span = botY - topY;

    // Glass tube interior
    ctx.save();
    drawShadow(ctx, c, tx + tw / 2, BENCH_Y + 2, tw * 0.56, 6);
    rr(ctx, tx, ty, tw, th, 16);
    ctx.fillStyle = s.inVacuum ? 'rgba(15, 23, 42, 0.08)' : 'rgba(56, 189, 248, 0.14)';
    ctx.fill();
    ctx.strokeStyle = darken(c.stroke, 0.25);
    ctx.lineWidth = 3;
    ctx.stroke();

    // Brass top & bottom end-caps
    rr(ctx, tx - 8, ty - 6, tw + 16, 18, 6);
    ctx.fillStyle = '#d97706';
    ctx.fill();
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 2;
    ctx.stroke();

    rr(ctx, tx - 10, BENCH_Y - 18, tw + 20, 18, 6);
    ctx.fillStyle = '#b45309';
    ctx.fill();
    ctx.strokeStyle = '#78350f';
    ctx.stroke();

    // Air molecules floating if Air Filled
    if (!s.inVacuum) {
      ctx.fillStyle = 'rgba(14, 165, 233, 0.35)';
      for (let i = 0; i < 14; i++) {
        const ax = tx + 18 + ((i * 41 + Math.sin(s.t * 1.7 + i) * 10) % (tw - 36));
        const ay = ty + 34 + ((i * 53 + Math.cos(s.t * 1.4 + i) * 8) % (th - 60));
        ctx.beginPath();
        ctx.arc(ax, ay, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Height ticks on glass
    ctx.strokeStyle = alpha(c.labelMuted, 0.45);
    ctx.lineWidth = 1.3;
    for (let k = 0; k <= 4; k++) {
      const gy = topY + (k / 4) * span;
      ctx.beginPath();
      ctx.moveTo(tx + 6, gy);
      ctx.lineTo(tx + 16, gy);
      ctx.stroke();
    }

    // Glass reflection highlight
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(tx + tw - 14, ty + 24);
    ctx.lineTo(tx + tw - 14, ty + th - 26);
    ctx.stroke();
    ctx.restore();

    // Positions
    const ballFrac = clamp01(s.dropT * s.dropT * 1.35);
    const featherFrac = s.inVacuum ? ballFrac : clamp01(s.dropT * 0.48);
    const ballY = topY + ballFrac * span;
    const featherY = topY + featherFrac * span;
    const flutterX = (!s.inVacuum && s.dropPlaying && featherFrac < 0.99) ? Math.sin(s.t * 7.5) * 14 : 0;
    const flutterRot = (!s.inVacuum && s.dropPlaying && featherFrac < 0.99) ? Math.sin(s.t * 7.5) * 0.35 : 0;

    drawIronBall(ctx, tx + 62, ballY, 15);
    drawFeather(ctx, tx + 136 + flutterX, featherY, flutterRot);

    // Right info & gauge panel
    const px = 368, py = 86, pw = 292, ph = 296;
    rr(ctx, px, py, pw, ph, 14);
    ctx.fillStyle = alpha(c.bgSurface, 0.95);
    ctx.fill();
    ctx.strokeStyle = s.inVacuum ? c.good : c.accent;
    ctx.lineWidth = 2.2;
    ctx.stroke();

    pill(ctx, c, s.inVacuum ? 'VACUUM (0 Pa · No Drag)' : 'AIR FILLED (101 kPa)', px + pw / 2, py + 28, {
      bg: s.inVacuum ? c.good : c.accent,
      ink: '#ffffff',
      size: 12,
    });

    const tSec = (s.dropT * 0.9).toFixed(2);
    const vBall = (9.8 * Math.min(0.78, s.dropT * 0.9)).toFixed(1);
    const vFeather = s.inVacuum ? vBall : Math.min(1.8, s.dropT * 3.0).toFixed(1);

    drawMetricCard(ctx, c, px + 16, py + 58, pw - 32, 58, 'Iron Ball (m = 0.5 kg)', `a = 9.8 m/s²  ·  v = ${vBall} m/s`, c.accent);
    drawMetricCard(ctx, c, px + 16, py + 128, pw - 32, 58, 'Feather (m = 0.002 kg)', s.inVacuum ? `a = 9.8 m/s²  ·  v = ${vFeather} m/s` : `Drag slows fall  ·  v = ${vFeather} m/s`, s.inVacuum ? c.good : c.warning);

    ctx.save();
    ctx.font = font(c, 700, 12);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(`Elapsed Time: ${tSec} s`, px + 18, py + 204);
    ctx.font = font(c, 600, 11.5);
    ctx.fillStyle = c.labelMuted;
    ctx.fillText(s.inVacuum ? 'In vacuum, mass cancels out:' : 'In air, upward drag balances', px + 18, py + 228);
    ctx.fillText(s.inVacuum ? 'a = mg / m = g = 9.8 m/s² for both!' : 'the light feather very quickly.', px + 18, py + 246);
    ctx.restore();

    // Bottom tray
    drawTrayBg(ctx, c);
    this._drawButton(ctx, c, 28, 446, 178, 38, 'Air Filled', !s.inVacuum, () => {
      s.inVacuum = false;
      s.dropT = 0;
      s.dropPlaying = false;
      this._emitLearner('at-rest');
    });
    this._drawButton(ctx, c, 220, 446, 186, 38, 'Vacuum Tube', s.inVacuum, () => {
      s.inVacuum = true;
      s.dropT = 0;
      s.dropPlaying = false;
      this._emitLearner('isolate-fbd');
    });
    this._drawButton(ctx, c, 422, 446, 228, 38, s.dropPlaying ? 'Falling...' : 'Drop Both', s.dropPlaying, () => {
      s.dropT = 0;
      s.dropPlaying = true;
      this._emitLearner('apply-impulse-or-torque');
    });
  }

  /* ==================== 3. WORK SIGN (DEFAULT FOR EXPLORE/COMPARE) ==================== */
  _drawWorkSign(ctx, c) {
    const s = this._s;
    drawBackdrop(ctx, c, 'lab');
    drawFloor(ctx, c, BENCH_Y, { seams: true });
    drawHeaderBar(
      ctx, c,
      'Mechanical Work Lab: W = F · s · cos(θ)',
      'Compare positive push work, negative friction work, and zero work against a locked wall.'
    );

    const isPos = s.workType === 'positive';
    const isNeg = s.workType === 'negative';
    const isZero = s.workType === 'zero';

    const startX = 160;
    const dispM = isZero ? 0 : Number((s.workProgress * 4.0).toFixed(1));
    const crateX = startX + (isZero ? 0 : s.workProgress * 230);
    const crateW = 86, crateH = 66;
    const F = s.workForceN;
    const theta = isPos ? 0 : isNeg ? 180 : 0;
    const workJ = isZero ? 0 : Math.round(F * dispM * Math.cos((theta * Math.PI) / 180));

    // Rough friction strip for negative work
    if (isNeg) {
      rr(ctx, 110, BENCH_Y - 7, 420, 9, 4);
      ctx.fillStyle = alpha(c.bad, 0.28);
      ctx.fill();
    }

    // Brick wall for zero work
    if (isZero) {
      const wx = crateX + crateW / 2 + 4;
      rr(ctx, wx, BENCH_Y - 170, 56, 170, 6);
      ctx.fillStyle = '#b45309';
      ctx.fill();
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.lineWidth = 1.5;
      for (let ry = BENCH_Y - 146; ry < BENCH_Y; ry += 24) {
        ctx.beginPath();
        ctx.moveTo(wx, ry);
        ctx.lineTo(wx + 56, ry);
        ctx.stroke();
      }
      pill(ctx, c, 'Locked Wall (s = 0)', wx + 28, BENCH_Y - 186, { bg: c.raised, ink: c.label, size: 11 });
    }

    drawCrate(ctx, c, { x: crateX, y: BENCH_Y, w: crateW, h: crateH, tone: 2 });

    // Force arrow
    const arrowLen = 46 + F * 0.95;
    if (isPos || isZero) {
      drawForceArrow(ctx, c, {
        x: crateX - crateW / 2 - arrowLen - 6, y: BENCH_Y - crateH / 2,
        x2: crateX - crateW / 2 - 6, y2: BENCH_Y - crateH / 2,
        col: isPos ? c.good : c.warning,
        label: `Push F = ${F} N`,
      });
    } else {
      drawForceArrow(ctx, c, {
        x: crateX - crateW / 2 - 6, y: BENCH_Y - crateH / 2,
        x2: crateX - crateW / 2 - arrowLen - 6, y2: BENCH_Y - crateH / 2,
        col: c.bad,
        label: `Friction f = ${F} N`,
      });
    }

    // Displacement arrow
    if (!isZero && dispM > 0.1) {
      vectorArrow(ctx, c, startX, BENCH_Y - crateH - 42, {
        angle: 0, length: Math.max(36, crateX - startX), col: c.accent, width: 5, head: 14,
      });
      pill(ctx, c, `Displacement s = ${dispM.toFixed(1)} m ->`, (startX + crateX) / 2, BENCH_Y - crateH - 66, {
        bg: c.accent, ink: '#ffffff', size: 11.5,
      });
    } else if (isZero) {
      pill(ctx, c, 'No displacement: s = 0 m', crateX, BENCH_Y - crateH - 36, {
        bg: c.warning, ink: inkOn(c, c.warning), size: 12,
      });
    }

    // Live Work Counter & Formula Card
    const tone = workJ > 0 ? 'good' : workJ < 0 ? 'bad' : 'warning';
    drawWorkCounter(ctx, c, {
      x: 548, y: 108,
      text: `W = ${workJ > 0 ? '+' : ''}${workJ} J`,
      size: 21,
      tone,
    });
    drawMetricCard(
      ctx, c, 426, 146, 232, 62,
      `Formula (θ = ${theta}° · cos θ = ${isNeg ? '-1' : '1'})`,
      `W = ${F} x ${dispM.toFixed(1)} x ${isNeg ? '(-1)' : '1'} = ${workJ} J`,
      workJ > 0 ? c.good : workJ < 0 ? c.bad : c.warning
    );

    // Bottom tray
    drawTrayBg(ctx, c);
    this._drawButton(ctx, c, 24, 434, 144, 34, 'Positive (+Fs)', isPos, () => {
      s.workType = 'positive'; s.workProgress = 0; s.workPlaying = true;
      this._emitLearner('at-rest');
    });
    this._drawButton(ctx, c, 176, 434, 152, 34, 'Negative (-Fs)', isNeg, () => {
      s.workType = 'negative'; s.workProgress = 0; s.workPlaying = true;
      this._emitLearner('isolate-fbd');
    });
    this._drawButton(ctx, c, 336, 434, 134, 34, 'Zero (Wall)', isZero, () => {
      s.workType = 'zero'; s.workProgress = 0; s.workPlaying = false;
      this._emitLearner('apply-impulse-or-torque');
    });
    this._drawSlider(ctx, c, 'workForce', 484, 460, 170, (F - 10) / 70, 'Force F', `${F} N`);
  }

  /* ==================== 4. WORK PERPENDICULAR ==================== */
  _drawWorkPerpendicular(ctx, c) {
    const s = this._s;
    drawBackdrop(ctx, c, 'lab');
    drawFloor(ctx, c, BENCH_Y, { seams: true });
    drawHeaderBar(
      ctx, c,
      'Perpendicular Force: Why Carrying Level Does Zero Work',
      'Upward lifting force F is at 90° to horizontal displacement s — so W = F · s · cos(90°) = 0 J!'
    );

    const startX = 128;
    const walkX = startX + s.walkFrac * 340;
    const distM = Number((s.walkFrac * 6.0).toFixed(1));
    const liftF = s.carryMassKg * 10;

    // Illustrated walking student
    const ph = walkPhase(walkX - startX, 150, 'walk');
    const fg = figureFor(this, {
      role: 'student',
      x: walkX,
      y: BENCH_Y,
      height: 150,
      facing: 1,
      pose: { name: 'walk', phase: ph },
    });
    drawFigure(ctx, c, fg, fg.look);

    // Carried heavy box in front of chest
    const boxX = walkX + 36;
    const boxY = BENCH_Y - 78;
    drawCrate(ctx, c, { x: boxX, y: boxY + 22, w: 54, h: 42, held: true, tone: 2 });

    // Upward force arrow F
    drawForceArrow(ctx, c, {
      x: boxX, y: boxY - 22, x2: boxX, y2: boxY - 94,
      col: c.accent, label: `F = ${liftF} N up`,
    });

    // Horizontal displacement arrow s
    const sLen = Math.max(58, walkX - startX + 34);
    vectorArrow(ctx, c, startX, boxY, { angle: 0, length: sLen, col: c.good, width: 5, head: 14 });
    pill(ctx, c, `s = ${distM.toFixed(1)} m horizontal`, startX + sLen * 0.45, boxY + 26, {
      bg: c.good, ink: '#ffffff', size: 11.5,
    });

    // Glowing 90 deg right-angle square at (boxX, boxY - 22)
    ctx.save();
    const sq = 18;
    ctx.fillStyle = alpha(c.warning, 0.35);
    ctx.fillRect(boxX, boxY - 22 - sq, sq, sq);
    ctx.strokeStyle = c.warning;
    ctx.lineWidth = 2.6;
    ctx.strokeRect(boxX, boxY - 22 - sq, sq, sq);
    pill(ctx, c, '90°', boxX + 32, boxY - 34, { bg: c.warning, ink: inkOn(c, c.warning), size: 12 });
    ctx.restore();

    // Live W = 0 J counter
    drawWorkCounter(ctx, c, { x: 562, y: 106, text: 'W = 0 J', size: 22, tone: 'warning' });
    drawMetricCard(ctx, c, 444, 146, 214, 58, 'cos(90°) = 0', `W = ${liftF} x ${distM.toFixed(1)} x 0 = 0 J`, c.accent);

    // Bottom tray
    drawTrayBg(ctx, c);
    this._drawSlider(ctx, c, 'walkFrac', 30, 466, 390, s.walkFrac, 'Horizontal Walk Position s', `${distM.toFixed(1)} m`);
    this._drawButton(ctx, c, 448, 446, 206, 38, s.walkPlaying ? 'Pause Walking' : 'Walk Across Room', s.walkPlaying, () => {
      s.walkPlaying = !s.walkPlaying;
      this._emitLearner('apply-impulse-or-torque');
    });
  }

  /* ==================== 5. POTENTIAL PATH ==================== */
  _drawPotentialPath(ctx, c) {
    const s = this._s;
    drawBackdrop(ctx, c, 'lab');
    drawFloor(ctx, c, BENCH_Y, { seams: true });
    drawHeaderBar(
      ctx, c,
      'Gravitational Potential Energy: Path Independent!',
      'Straight vertical lift vs zig-zag stairs to the same height h give the exact same U = mgh.'
    );

    const hM = s.heightM;
    const mKg = 10;
    const g = 10;
    const maxLiftPx = 42 + hM * 36;
    const targetY = BENCH_Y - maxLiftPx;
    const curLiftPx = s.liftFrac * maxLiftPx;
    const curH = Number((s.liftFrac * hM).toFixed(2));
    const curU = Math.round(mKg * g * curH);

    // Horizontal target height line
    ctx.save();
    ctx.setLineDash([7, 6]);
    ctx.strokeStyle = c.warning;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(46, targetY);
    ctx.lineTo(W - 46, targetY);
    ctx.stroke();
    ctx.setLineDash([]);
    pill(ctx, c, `Target Height h = ${hM} m`, W / 2, targetY - 14, {
      bg: c.warning, ink: inkOn(c, c.warning), size: 11.5,
    });
    ctx.restore();

    // LEFT: Straight Vertical Lift
    const lx = 152;
    ctx.save();
    ctx.strokeStyle = darken(c.stroke, 0.35);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(lx, 74);
    ctx.lineTo(lx, BENCH_Y - curLiftPx - 44);
    ctx.stroke();
    // Overhead pulley wheel
    ctx.beginPath();
    ctx.arc(lx, 78, 12, 0, Math.PI * 2);
    ctx.fillStyle = c.raised;
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    drawCrate(ctx, c, { x: lx, y: BENCH_Y - curLiftPx, w: 62, h: 46, held: true, tone: 1 });
    pill(ctx, c, 'Path A: Straight Lift', lx, 384, { bg: c.accent, ink: '#ffffff', size: 11 });

    // RIGHT: Zig-Zag Stairs
    const stairsX = 330;
    const steps = 5;
    const stepRise = maxLiftPx / steps;
    const stepRun = 42;
    drawStairs(ctx, c, { x: stairsX, y: BENCH_Y, n: steps, rise: stepRise, run: stepRun, dir: 1 });
    const stairCrateX = stairsX + 20 + s.liftFrac * (steps * stepRun - 16);
    const stairCrateY = BENCH_Y - curLiftPx;
    drawCrate(ctx, c, { x: stairCrateX, y: stairCrateY, w: 58, h: 44, held: true, tone: 2 });
    pill(ctx, c, 'Path B: Stairs', stairsX + 112, 384, { bg: c.good, ink: '#ffffff', size: 11 });

    // Live U = mgh gauge card
    drawMetricCard(ctx, c, 24, 72, 232, 58, `Path A & B (m = ${mKg} kg, g = 10)`, `U = mgh = ${curU} J (Identical!)`, c.good);

    // Bottom tray
    drawTrayBg(ctx, c);
    this._drawSlider(ctx, c, 'heightM', 30, 468, 360, (hM - 1) / 4, 'Target Height h', `${hM} m (max U = ${mKg * g * hM} J)`);
    this._drawButton(ctx, c, 418, 446, 236, 38, s.liftPlaying ? 'Lifting Both...' : 'Lift Both Crates', s.liftPlaying, () => {
      s.liftFrac = 0;
      s.liftPlaying = true;
      this._emitLearner('apply-impulse-or-torque');
    });
  }

  /* ==================== 6. SPRING HOOKE & SPRING ENERGY ==================== */
  _drawSpringLab(ctx, c, highlightEnergy) {
    const s = this._s;
    drawBackdrop(ctx, c, 'lab');
    drawFloor(ctx, c, BENCH_Y, { seams: true });
    drawHeaderBar(
      ctx, c,
      highlightEnergy ? 'Spring Potential Energy: U = ½ k x²' : "Hooke's Law Lab: F = k x",
      highlightEnergy
        ? 'The shaded triangular area under the F-x graph equals the elastic energy stored in the spring.'
        : 'Hang brass weights from the steel coil spring — extension x grows linearly with load force F!'
    );

    const mKg = s.springMassKg;
    const F = mKg * 10; // N (using g = 10 m/s^2 for crisp numbers)
    const k = s.springK; // N/m
    const xM = F / k; // metres
    const U = 0.5 * k * xM * xM; // Joules

    // Wooden overhead beam & stand on left
    const sx = 128;
    const beamY = 82;
    ctx.save();
    // Stand pillar
    rr(ctx, 42, beamY, 16, BENCH_Y - beamY, 4);
    ctx.fillStyle = '#92400e';
    ctx.fill();
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 2;
    ctx.stroke();
    // Top wooden beam
    rr(ctx, 36, beamY - 8, 152, 20, 5);
    ctx.fillStyle = '#b45309';
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Vertical centimetre ruler next to spring
    const rulerX = 198;
    const restLen = 78;
    const extPx = clamp(xM * 210, 12, 138);
    const springEndY = beamY + 12 + restLen + extPx;
    ctx.save();
    rr(ctx, rulerX, beamY + 12 + restLen, 26, 165, 4);
    ctx.fillStyle = '#fef3c7';
    ctx.fill();
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.font = font(c, 700, 9.5);
    ctx.fillStyle = '#78350f';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    for (let cm = 0; cm <= 60; cm += 10) {
      const ry = beamY + 12 + restLen + (cm / 100) * 210;
      if (ry > BENCH_Y - 16) break;
      ctx.beginPath();
      ctx.moveTo(rulerX, ry);
      ctx.lineTo(rulerX + 10, ry);
      ctx.stroke();
      ctx.fillText(`${cm}`, rulerX + 12, ry);
    }
    // Pointer arrow from spring bottom to ruler
    ctx.strokeStyle = c.bad;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(sx + 18, springEndY);
    ctx.lineTo(rulerX - 2, springEndY);
    ctx.stroke();
    ctx.restore();

    // Real SimApparatus drawSpring
    drawSpring(ctx, c, {
      x1: sx, y1: beamY + 12, x2: sx, y2: springEndY,
      coils: 10, r: 15, wire: 3.4, rest: restLen,
    });
    drawBrassWeights(ctx, c, sx, springEndY, mKg);

    // RIGHT: Live F = kx Graph with shaded U = 1/2 kx^2 triangle
    const gx = 276, gy = 72, gw = 384, gh = 312;
    rr(ctx, gx, gy, gw, gh, 14);
    ctx.fillStyle = alpha(c.bgSurface, 0.96);
    ctx.fill();
    ctx.strokeStyle = highlightEnergy ? c.good : c.accent;
    ctx.lineWidth = 2.2;
    ctx.stroke();

    const px = gx + 54, py = gy + 36, pw = gw - 78, ph = gh - 114;
    const maxX = 1.0; // m
    const maxF = 60; // N
    const mapX = (xv) => px + clamp01(xv / maxX) * pw;
    const mapY = (fv) => py + ph - clamp01(fv / maxF) * ph;

    // Grid lines
    ctx.strokeStyle = alpha(c.stroke, 0.45);
    ctx.lineWidth = 1;
    for (const fv of [20, 40, 60]) {
      const ty = mapY(fv);
      ctx.beginPath(); ctx.moveTo(px, ty); ctx.lineTo(px + pw, ty); ctx.stroke();
      ctx.font = font(c, 700, 10.5);
      ctx.fillStyle = c.labelMuted;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${fv} N`, px - 8, ty);
    }

    // Shaded elastic potential energy triangle U = 1/2 F x
    ctx.beginPath();
    ctx.moveTo(mapX(0), mapY(0));
    ctx.lineTo(mapX(xM), mapY(F));
    ctx.lineTo(mapX(xM), mapY(0));
    ctx.closePath();
    ctx.fillStyle = alpha(highlightEnergy ? c.good : c.accent, highlightEnergy ? 0.34 : 0.2);
    ctx.fill();

    // Axes
    ctx.strokeStyle = c.label;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px, py + ph);
    ctx.lineTo(px + pw, py + ph);
    ctx.stroke();

    // Full Hooke's Law line
    const lineEndX = Math.min(maxX, maxF / k);
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(mapX(0), mapY(0));
    ctx.lineTo(mapX(lineEndX), mapY(k * lineEndX));
    ctx.stroke();

    // Current point
    const cx = mapX(xM), cy = mapY(F);
    ctx.beginPath();
    ctx.arc(cx, cy, 7.5, 0, Math.PI * 2);
    ctx.fillStyle = highlightEnergy ? c.good : c.accent;
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    pill(ctx, c, `Area U = ½kx² = ${U.toFixed(1)} J`, gx + gw / 2, gy + gh - 26, {
      bg: highlightEnergy ? c.good : alpha(c.accent, 0.2),
      ink: highlightEnergy ? '#ffffff' : c.label,
      size: 12,
    });
    ctx.font = font(c, 700, 11);
    ctx.fillStyle = c.labelMuted;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(`Extension x = ${(xM * 100).toFixed(0)} cm  |  F = ${F} N  |  k = ${k} N/m`, gx + gw / 2, py + ph + 14);

    // Bottom tray
    drawTrayBg(ctx, c);
    this._drawSlider(ctx, c, 'springMass', 30, 468, 350, (mKg - 1) / 4, 'Hanging Brass Mass', `${mKg} kg (F = ${F} N)`);
    this._drawButton(ctx, c, 404, 446, 118, 38, 'Soft (50 N/m)', k === 50, () => {
      s.springK = 50; this._emitLearner('isolate-fbd');
    });
    this._drawButton(ctx, c, 534, 446, 120, 38, 'Stiff (100 N/m)', k === 100, () => {
      s.springK = 100; this._emitLearner('isolate-fbd');
    });
  }

  /* ==================== 7A. WHEEL & AXLE ==================== */
  _drawWheelAxle(ctx, c) {
    const s = this._s;
    drawBackdrop(ctx, c, 'lab');
    drawFloor(ctx, c, BENCH_Y, { seams: true });
    drawHeaderBar(
      ctx, c,
      'Wheel & Axle: Force Multiplication (MA = R / r)',
      'A gentle push on the wide outer steering wheel rim lifts a heavy load wound on the narrow axle!'
    );

    const cx = 210, cy = 228;
    const wheelPx = 42 + s.wheelR * 2.1;
    const axlePx = 16 + s.axleR * 1.6;
    const ma = s.wheelR / s.axleR;
    const loadN = Math.round(s.effortN * ma);

    // Support bracket
    ctx.save();
    rr(ctx, cx - 12, cy, 24, BENCH_Y - cy, 4);
    ctx.fillStyle = '#64748b';
    ctx.fill();

    // Outer steering wheel
    ctx.translate(cx, cy);
    ctx.rotate(s.wheelAngle);
    ctx.beginPath();
    ctx.arc(0, 0, wheelPx, 0, Math.PI * 2);
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 12;
    ctx.stroke();
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 6;
    ctx.stroke();

    // Spokes
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 5;
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * (wheelPx - 6), Math.sin(a) * (wheelPx - 6));
      ctx.stroke();
    }

    // Inner axle drum
    ctx.beginPath();
    ctx.arc(0, 0, axlePx, 0, Math.PI * 2);
    ctx.fillStyle = '#f59e0b';
    ctx.fill();
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();

    // Hanging load rope from inner axle
    const liftOffset = (s.wheelAngle / (Math.PI * 2)) * 54;
    const ropeX = cx + axlePx;
    const loadY = BENCH_Y - 22 - liftOffset;
    ctx.save();
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(ropeX, cy);
    ctx.lineTo(ropeX, loadY - 38);
    ctx.stroke();
    ctx.restore();
    drawCrate(ctx, c, { x: ropeX, y: loadY, w: 56, h: 42, held: true, tone: 2 });

    // Effort force arrow at top of wheel
    drawForceArrow(ctx, c, {
      x: cx, y: cy - wheelPx - 6, x2: cx + 76, y2: cy - wheelPx - 6,
      col: c.good, label: `Effort ${s.effortN} N`,
    });

    // Right readout panel
    drawMetricCard(ctx, c, 392, 92, 260, 66, 'Mechanical Advantage (MA = R / r)', `MA = ${s.wheelR} / ${s.axleR} = ${ma.toFixed(1)}x`, c.accent);
    drawMetricCard(ctx, c, 392, 174, 260, 66, 'Output Load Force (F_out = MA x F_in)', `F_out = ${loadN} N`, c.good);
    drawMetricCard(ctx, c, 392, 256, 260, 66, 'Equal Torque Balance', `${s.effortN} N x ${s.wheelR} cm = ${loadN} N x ${s.axleR} cm`, c.warning);

    // Bottom tray
    drawTrayBg(ctx, c);
    this._drawSlider(ctx, c, 'wheelR', 30, 468, 360, (s.wheelR - 12) / 24, 'Wheel Radius R (axle r = 6 cm)', `R = ${s.wheelR} cm (MA = ${ma.toFixed(1)}x)`);
    this._drawButton(ctx, c, 418, 446, 236, 38, s.wheelTurning ? 'Turning Wheel...' : 'Turn Steering Wheel', s.wheelTurning, () => {
      s.wheelAngle = 0;
      s.wheelTurning = true;
      this._emitLearner('apply-impulse-or-torque');
    });
  }

  /* ==================== 7B. STRING TENSION ==================== */
  _drawStringTension(ctx, c) {
    const s = this._s;
    drawBackdrop(ctx, c, 'lab');
    drawFloor(ctx, c, BENCH_Y, { seams: true });
    drawHeaderBar(
      ctx, c,
      'String Tension Lab: Uniform Tension in a Massless String',
      'Every point along a light taut string carries the exact same tension T = mg!'
    );

    const mKg = s.bobMassKg;
    const T = Number((mKg * 10).toFixed(1));
    const px = 210, topY = 92, bobY = 304;

    // Overhead beam & pulley
    ctx.save();
    rr(ctx, 118, topY - 12, 184, 16, 5);
    ctx.fillStyle = '#92400e';
    ctx.fill();
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Taut string
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(px, topY + 4);
    ctx.lineTo(px, bobY - 22);
    ctx.stroke();

    // Two inline tension spring-scale rings showing T = T everywhere
    for (const [ry, lbl] of [[148, `T_top = ${T} N`], [218, `T_mid = ${T} N`]]) {
      rr(ctx, px - 12, ry - 14, 24, 28, 6);
      ctx.fillStyle = c.bgSurface;
      ctx.fill();
      ctx.strokeStyle = c.accent;
      ctx.lineWidth = 2.2;
      ctx.stroke();
      pill(ctx, c, lbl, px + 76, ry, { bg: c.accent, ink: '#ffffff', size: 11.5 });
    }
    ctx.restore();

    // Hanging bob
    drawIronBall(ctx, px, bobY, 22 + mKg * 2.2);
    pill(ctx, c, `m = ${mKg.toFixed(1)} kg`, px, bobY + 40, { bg: c.raised, ink: c.label, size: 11.5 });

    // Isolated FBD arrows on bob
    if (s.tensionIsolate) {
      drawForceArrow(ctx, c, {
        x: px - 32, y: bobY - 10, x2: px - 32, y2: bobY - 82,
        col: c.good, label: `T = ${T} N up`,
      });
      drawForceArrow(ctx, c, {
        x: px - 32, y: bobY + 10, x2: px - 32, y2: bobY + 82,
        col: c.bad, label: `mg = ${T} N down`,
      });
    }

    // Info cards on right
    drawMetricCard(ctx, c, 386, 108, 268, 66, 'Uniform String Tension', `T_top = T_mid = T_bot = ${T} N`, c.accent);
    drawMetricCard(ctx, c, 386, 192, 268, 66, 'Force Balance on Hanging Bob', `T - mg = ${T} - ${T} = 0 N (At Rest)`, c.good);

    // Bottom tray
    drawTrayBg(ctx, c);
    this._drawSlider(ctx, c, 'bobMass', 30, 468, 360, (mKg - 0.5) / 4.5, 'Hanging Bob Mass m', `${mKg.toFixed(1)} kg (T = ${T} N)`);
    this._drawButton(ctx, c, 418, 446, 236, 38, s.tensionIsolate ? 'Hide Bob FBD' : 'Isolate Cut FBD', s.tensionIsolate, () => {
      s.tensionIsolate = !s.tensionIsolate;
      this._emitLearner(s.tensionIsolate ? 'isolate-fbd' : 'at-rest');
    });
  }

  /* ==================== 7C. PRESSURE BLOCK ==================== */
  _drawPressureBlock(ctx, c) {
    const s = this._s;
    drawBackdrop(ctx, c, 'lab');
    drawFloor(ctx, c, BENCH_Y, { seams: true });
    drawHeaderBar(
      ctx, c,
      'Thrust vs Pressure: Brick Standing Upright vs Lying Flat',
      'Same weight F = mg, but 4x smaller contact area A produces 4x greater pressure P = F / A!'
    );

    const F = s.brickMassKg * 10; // N
    const areaCm2 = s.upright ? 100 : 400;
    const areaM2 = areaCm2 / 10000;
    const pressPa = Math.round(F / areaM2);
    const dentPx = s.upright ? 24 + s.brickMassKg * 3.5 : 6 + s.brickMassKg * 1.2;

    const bx = 216;
    const foamTop = BENCH_Y - 58;

    // Deformable yellow foam pad
    ctx.save();
    const padX = bx - 120, padW = 240;
    const brickHalf = s.upright ? 29 : 80;
    ctx.beginPath();
    ctx.moveTo(padX, BENCH_Y);
    ctx.lineTo(padX, foamTop);
    ctx.lineTo(bx - brickHalf - 10, foamTop);
    ctx.quadraticCurveTo(bx - brickHalf, foamTop + dentPx, bx - brickHalf + 4, foamTop + dentPx);
    ctx.lineTo(bx + brickHalf - 4, foamTop + dentPx);
    ctx.quadraticCurveTo(bx + brickHalf, foamTop + dentPx, bx + brickHalf + 10, foamTop);
    ctx.lineTo(padX + padW, foamTop);
    ctx.lineTo(padX + padW, BENCH_Y);
    ctx.closePath();
    ctx.fillStyle = '#fde047';
    ctx.fill();
    ctx.strokeStyle = '#ca8a04';
    ctx.lineWidth = 2.4;
    ctx.stroke();
    ctx.restore();

    // Brick sitting in foam dent
    drawBrick(ctx, c, bx, foamTop + dentPx, s.upright);

    // Downward thrust arrow
    drawForceArrow(ctx, c, {
      x: bx, y: foamTop + dentPx - (s.upright ? 196 : 108),
      x2: bx, y2: foamTop + dentPx - (s.upright ? 152 : 60),
      col: c.accent, label: `Thrust F = ${F} N`,
    });

    // Right readout cards
    drawMetricCard(ctx, c, 396, 96, 260, 62, 'Contact Area A', `${areaCm2} cm² (${areaM2.toFixed(2)} m²)`, c.accent);
    drawMetricCard(ctx, c, 396, 174, 260, 62, 'Pressure (P = F / A)', `${pressPa} Pa (${s.upright ? '4x Higher!' : 'Low Pressure'})`, s.upright ? c.bad : c.good);
    drawMetricCard(ctx, c, 396, 252, 260, 62, 'Foam Indentation Depth', s.upright ? 'Deep sink (concentrated force)' : 'Shallow dent (spread out)', s.upright ? c.warning : c.accent);

    // Bottom tray
    drawTrayBg(ctx, c);
    this._drawButton(ctx, c, 28, 446, 178, 38, 'Flat (400 cm²)', !s.upright, () => {
      s.upright = false; this._emitLearner('at-rest');
    });
    this._drawButton(ctx, c, 218, 446, 186, 38, 'Upright (100 cm²)', s.upright, () => {
      s.upright = true; this._emitLearner('apply-impulse-or-torque');
    });
    this._drawSlider(ctx, c, 'brickMass', 424, 468, 224, (s.brickMassKg - 1) / 4, 'Brick Weight', `${F} N (${s.brickMassKg} kg)`);
  }

  /* ==================== 8A. SINGLE BODY MOTION ==================== */
  _drawSingleBodyMotion(ctx, c) {
    const s = this._s;
    drawBackdrop(ctx, c, 'lab');
    drawFloor(ctx, c, BENCH_Y, { seams: true });
    drawHeaderBar(
      ctx, c,
      "Newton's 1st Law: Frictionless Hockey Puck",
      'With zero net force (F_net = 0), a gliding puck keeps moving at constant velocity forever!'
    );

    // Ice rink surface strip
    ctx.save();
    rr(ctx, 24, BENCH_Y - 12, W - 48, 14, 6);
    ctx.fillStyle = s.puckFriction ? '#cbd5e1' : '#bae6fd';
    ctx.fill();
    ctx.strokeStyle = s.puckFriction ? '#64748b' : '#38bdf8';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();

    const px = s.puckX;
    const fFric = s.puckFriction ? 18 : 0;
    const fNet = s.puckPushN - fFric;
    drawHockeyPuck(ctx, c, px, BENCH_Y - 10, s.puckVel);

    // Velocity arrow above puck
    if (s.puckVel > 2) {
      vectorArrow(ctx, c, px - 20, BENCH_Y - 64, {
        angle: 0, length: clamp(s.puckVel * 0.55, 28, 120), col: c.accent, width: 4.5, head: 13,
      });
      pill(ctx, c, `v = ${(s.puckVel / 20).toFixed(1)} m/s`, px + 26, BENCH_Y - 88, {
        bg: c.accent, ink: '#ffffff', size: 11.5,
      });
    }

    // Force arrows if non-zero
    if (s.puckPushN > 0) {
      drawForceArrow(ctx, c, {
        x: px + 34, y: BENCH_Y - 22, x2: px + 34 + s.puckPushN * 2.5, y2: BENCH_Y - 22,
        col: c.good, label: `Push ${s.puckPushN} N`,
      });
    }
    if (fFric > 0) {
      drawForceArrow(ctx, c, {
        x: px - 34, y: BENCH_Y - 22, x2: px - 34 - fFric * 2.5, y2: BENCH_Y - 22,
        col: c.bad, label: `Friction ${fFric} N`,
      });
    }

    drawMetricCard(ctx, c, 28, 76, 298, 62, 'Net Horizontal Force (F_net)', `F_net = ${fNet} N (${fNet === 0 ? 'Balanced!' : 'Unbalanced'})`, fNet === 0 ? c.good : c.warning);
    drawMetricCard(ctx, c, 354, 76, 298, 62, 'Motion State', fNet === 0 ? 'Constant Velocity (No push needed!)' : fNet > 0 ? 'Accelerating forward' : 'Slowing down to a stop', c.accent);

    // Bottom tray
    drawTrayBg(ctx, c);
    this._drawButton(ctx, c, 28, 446, 206, 38, 'Frictionless Ice (F_net = 0)', !s.puckFriction, () => {
      s.puckFriction = false; s.puckPushN = 0; s.puckVel = 115;
      this._emitLearner('at-rest');
    });
    this._drawButton(ctx, c, 248, 446, 152, 38, 'Rough Floor', s.puckFriction, () => {
      s.puckFriction = true;
      this._emitLearner('isolate-fbd');
    });
    this._drawSlider(ctx, c, 'puckPush', 420, 468, 228, s.puckPushN / 30, 'Extra Push Force', `${s.puckPushN} N`);
  }

  /* ==================== 8B. BOOK ON TABLE ==================== */
  _drawBookTable(ctx, c) {
    const s = this._s;
    drawBackdrop(ctx, c, 'lab');
    drawFloor(ctx, c, BENCH_Y, { seams: true });
    drawHeaderBar(
      ctx, c,
      'Book Resting on a Table: Balanced Forces vs 3rd-Law Pairs',
      'N and mg both act on the SAME book (equilibrium) — they are NOT an action-reaction pair!'
    );

    const tx = 240;
    const tableTopY = 264;

    // Warm wooden table
    ctx.save();
    rr(ctx, tx - 146, tableTopY, 292, 18, 5);
    ctx.fillStyle = '#b45309';
    ctx.fill();
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 2.2;
    ctx.stroke();
    // Table legs
    for (const lx of [tx - 122, tx + 106]) {
      rr(ctx, lx, tableTopY + 18, 16, BENCH_Y - tableTopY - 18, 3);
      ctx.fillStyle = '#92400e';
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();

    drawBook(ctx, c, tx, tableTopY, 146, 36);

    // Balanced forces on Book: N (up) and mg (down)
    drawForceArrow(ctx, c, {
      x: tx, y: tableTopY - 38, x2: tx, y2: tableTopY - 118,
      col: c.good, label: 'Normal N = 15 N (Table on Book)',
    });
    drawForceArrow(ctx, c, {
      x: tx, y: tableTopY - 6, x2: tx, y2: tableTopY + 74,
      col: c.bad, label: 'Weight mg = 15 N (Earth on Book)',
    });

    if (s.bookShowPairs) {
      // Show true reaction on table (Book pushes down on Table)
      drawForceArrow(ctx, c, {
        x: tx - 92, y: tableTopY + 18, x2: tx - 92, y2: tableTopY + 86,
        col: c.warning, label: 'Reaction: Book on Table (15 N)',
      });
    }

    // Right explanation cards
    drawMetricCard(ctx, c, 412, 92, 246, 74, 'On the Book Alone', 'N = mg = 15 N  ->  F_net = 0', c.good);
    drawMetricCard(
      ctx, c, 412, 182, 246, 94,
      s.bookShowPairs ? 'True 3rd-Law Pairs (2 Bodies)' : 'Common Misconception',
      s.bookShowPairs ? 'Table <-> Book  &  Earth <-> Book' : 'N & mg act on ONE body (not a pair!)',
      s.bookShowPairs ? c.accent : c.warning
    );

    // Bottom tray
    drawTrayBg(ctx, c);
    this._drawButton(ctx, c, 86, 446, 236, 38, 'Book FBD (N & mg)', !s.bookShowPairs, () => {
      s.bookShowPairs = false; this._emitLearner('at-rest');
    });
    this._drawButton(ctx, c, 358, 446, 236, 38, 'Show True 3rd-Law Pairs', s.bookShowPairs, () => {
      s.bookShowPairs = true; this._emitLearner('isolate-fbd');
    });
  }

  /* ==================== 8C. UNEQUAL MASS COLLISION ==================== */
  _drawUnequalCollision(ctx, c) {
    const s = this._s;
    drawBackdrop(ctx, c, 'lab');
    drawFloor(ctx, c, BENCH_Y, { seams: true });
    drawHeaderBar(
      ctx, c,
      'Head-On Collision: Heavy Truck vs Light Car',
      'Impact forces are strictly equal (F_AB = -F_BA) — the lighter car suffers a huge acceleration!'
    );

    // Road strip
    rr(ctx, 20, BENCH_Y - 14, W - 40, 14, 4);
    ctx.fillStyle = '#334155';
    ctx.fill();

    const ratio = s.massRatio;
    const F = 24000; // N impact force
    const mCar = 1000;
    const mTruck = mCar * ratio;
    const aTruck = F / mTruck;
    const aCar = F / mCar;

    // Position choreography: approach (0..0.46), recoil (0.46..1)
    let truckX = 188, carX = 492;
    if (s.collideT > 0 && s.collideT <= 0.46) {
      const u = s.collideT / 0.46;
      truckX = lerp(188, 266, u);
      carX = lerp(492, 408, u);
    } else if (s.collideT > 0.46) {
      const u = (s.collideT - 0.46) / 0.54;
      truckX = lerp(266, 250, u); // heavy truck barely recoils
      carX = lerp(408, 408 + clamp(ratio * 18, 45, 165), u); // light car rebounds far
    }

    drawTruck(ctx, c, { x: truckX, y: BENCH_Y - 12, length: 152, facing: 1, tone: 1, loadTone: 2 });
    drawCar(ctx, c, { x: carX, y: BENCH_Y - 12, length: 96, facing: -1, tone: 3 });

    pill(ctx, c, `Truck (${ratio}m)`, truckX, BENCH_Y - 108, { bg: c.accent, ink: '#ffffff', size: 11 });
    pill(ctx, c, 'Car (1m)', carX, BENCH_Y - 82, { bg: c.bad, ink: '#ffffff', size: 11 });

    // Show equal & opposite impact forces at impact or when isolated
    if (s.collideIsolate || s.collideT >= 0.35) {
      drawForceArrow(ctx, c, {
        x: truckX + 46, y: BENCH_Y - 62, x2: truckX - 38, y2: BENCH_Y - 62,
        col: c.warning, label: 'F_AB = 24 kN',
      });
      drawForceArrow(ctx, c, {
        x: carX - 36, y: BENCH_Y - 62, x2: carX + 48, y2: BENCH_Y - 62,
        col: c.warning, label: 'F_BA = 24 kN',
      });
    }

    drawMetricCard(ctx, c, 28, 74, 298, 60, `Heavy Truck (${ratio}x mass)`, `F = 24 kN  ·  a = ${aTruck.toFixed(1)} m/s² (small)`, c.accent);
    drawMetricCard(ctx, c, 354, 74, 298, 60, 'Light Car (1x mass)', `F = 24 kN  ·  a = ${aCar.toFixed(1)} m/s² (${ratio}x larger!)`, c.bad);

    // Bottom tray
    drawTrayBg(ctx, c);
    this._drawSlider(ctx, c, 'massRatio', 28, 468, 224, (ratio - 2) / 8, 'Truck/Car Mass Ratio', `${ratio} : 1`);
    this._drawButton(ctx, c, 272, 446, 174, 38, s.collideIsolate ? 'Hide Impact F' : 'Isolate Impact F', s.collideIsolate, () => {
      s.collideIsolate = !s.collideIsolate;
      this._emitLearner('isolate-fbd');
    });
    this._drawButton(ctx, c, 460, 446, 194, 38, s.collidePlaying ? 'Colliding...' : 'Collide & Compare', s.collidePlaying, () => {
      s.collideT = 0;
      s.collidePlaying = true;
      s.collideHitFired = false;
      this._emitLearner('apply-impulse-or-torque');
    });
  }
}

export default MechanicsApparatusBench;
