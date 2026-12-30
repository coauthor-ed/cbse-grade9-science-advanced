/**
 * AtomNuclearBench.js — Illustrated interactive Atomic Structure, Bohr Shells & Isotopes Lab (SimScene + SimLook).
 *
 * Designed for W=680 x H=520 using CoAuthor's illustrated kit helpers (SimScene, SimLook):
 *   1. 'rutherford-collapse' -> Deep starry-physics chamber showing an orbiting electron around a glowing
 *                               nucleus (protons + neutrons with glossy highlights). Toggle between
 *                               "Classical Spiral (Rutherford Collapse)" (jagged EM wave ripples + inward
 *                               spiral) vs "Bohr Discrete Orbits (Stable)" (quantized K/L/M rings + zero
 *                               radiation + live Stability & Radiation meter card).
 *   2. 'octet-shell-cap'     -> Glowing Bohr shell builder (K=2, L=8, M=18, N=32) with interactive element
 *                               switcher (Li 3, O 8, Na 11, Cl 17, K 19), live 2n^2 capacity bars, and a
 *                               crisp "Outer Shell <= 8 (Octet Rule!)" callout explaining K = 2, 8, 8, 1.
 *   3. 'isotopes-valency'    -> Side-by-side glowing atom comparison of Chlorine-35 (17p, 18n) vs Chlorine-37
 *                               (17p, 20n) with interactive toggle to Carbon-12 vs Carbon-14, identical outer
 *                               valence shells, and a live tilting Mass Scale proving different mass but
 *                               IDENTICAL chemical valency.
 *
 * Control: `quantumAction` in ['ground-state', 'vary-frequency-vs-intensity', 'transition-or-decay'].
 */
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  W, H, rr, drawBackdrop, drawFloor, drawShadow, pill, alpha, darken, lighten, mix,
  clamp, clamp01, lerp, font, Burst, mulberry32,
} from 'simulations/base/kit/SimLook.js';
import { emitObservation } from 'simulations/base/SceneWorlds.js';

const BENCH_Y = 404;
const ACTIONS = ['ground-state', 'vary-frequency-vs-intensity', 'transition-or-decay'];

const ELEMENTS = [
  { sym: 'Li', name: 'Lithium',   Z: 3,  shells: [2, 1],       valency: 1, note: '1 outer electron -> easily loses 1e- (valency 1).' },
  { sym: 'O',  name: 'Oxygen',    Z: 8,  shells: [2, 6],       valency: 2, note: '6 outer electrons -> needs 2 more for octet (valency 2).' },
  { sym: 'Na', name: 'Sodium',    Z: 11, shells: [2, 8, 1],    valency: 1, note: 'K(2) & L(8) full -> 11th electron starts M shell.' },
  { sym: 'Cl', name: 'Chlorine',  Z: 17, shells: [2, 8, 7],    valency: 1, note: '7 outer electrons -> needs 1 more for octet (valency 1).' },
  { sym: 'K',  name: 'Potassium', Z: 19, shells: [2, 8, 8, 1], valency: 1, note: 'M holds 18 max, yet outer shell <= 8 -> 2, 8, 8, 1 (NOT 2, 8, 9)!' },
];

const ISOTOPE_PAIRS = {
  chlorine: {
    id: 'chlorine',
    label: 'Chlorine-35 vs Chlorine-37',
    sym: 'Cl',
    Z: 17,
    shells: [2, 8, 7],
    configText: '2, 8, 7',
    valenceCount: 7,
    valency: 1,
    left:  { name: 'Chlorine-35', mass: 35, p: 17, n: 18, badge: '17p, 18n' },
    right: { name: 'Chlorine-37', mass: 37, p: 17, n: 20, badge: '17p, 20n' },
    diffNote: '+2 extra neutrons -> heavier mass (37 u vs 35 u)',
  },
  carbon: {
    id: 'carbon',
    label: 'Carbon-12 vs Carbon-14',
    sym: 'C',
    Z: 6,
    shells: [2, 4],
    configText: '2, 4',
    valenceCount: 4,
    valency: 4,
    left:  { name: 'Carbon-12', mass: 12, p: 6, n: 6, badge: '6p, 6n' },
    right: { name: 'Carbon-14', mass: 14, p: 6, n: 8, badge: '6p, 8n' },
    diffNote: '+2 extra neutrons -> heavier mass (14 u vs 12 u)',
  },
};

const STARS = (() => {
  const rnd = mulberry32(4049);
  const out = [];
  for (let i = 0; i < 42; i++) {
    out.push({ x: rnd(), y: rnd(), r: 0.9 + rnd() * 1.6, ph: rnd() * Math.PI * 2 });
  }
  return out;
})();

// ---------------------------------------------------------------------------
// Vector Drawing Helpers (Kurzgesagt + Duolingo flat polish, zero tofu glyphs)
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

function drawCrossIcon(ctx, x, y, r, col) {
  ctx.save();
  ctx.strokeStyle = col;
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - r * 0.48, y - r * 0.48);
  ctx.lineTo(x + r * 0.48, y + r * 0.48);
  ctx.moveTo(x + r * 0.48, y - r * 0.48);
  ctx.lineTo(x - r * 0.48, y + r * 0.48);
  ctx.stroke();
  ctx.restore();
}

function drawStarryChamber(ctx, c, x, y, w, h, t) {
  ctx.save();
  rr(ctx, x, y, w, h, 14);
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, '#0b1026');
  grad.addColorStop(1, '#161b3a');
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.save();
  rr(ctx, x + 1, y + 1, w - 2, h - 2, 13);
  ctx.clip();

  // Subtle nebula glow
  const neb = ctx.createRadialGradient(x + w * 0.5, y + h * 0.5, 10, x + w * 0.5, y + h * 0.5, Math.max(w, h) * 0.6);
  neb.addColorStop(0, 'rgba(56, 189, 248, 0.14)');
  neb.addColorStop(0.55, 'rgba(99, 102, 241, 0.07)');
  neb.addColorStop(1, 'rgba(11, 16, 38, 0)');
  ctx.fillStyle = neb;
  ctx.fillRect(x, y, w, h);

  // Subtle physics grid lines
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.07)';
  ctx.lineWidth = 1;
  for (let gx = x + 32; gx < x + w; gx += 32) {
    ctx.beginPath();
    ctx.moveTo(gx, y);
    ctx.lineTo(gx, y + h);
    ctx.stroke();
  }
  for (let gy = y + 32; gy < y + h; gy += 32) {
    ctx.beginPath();
    ctx.moveTo(x, gy);
    ctx.lineTo(x + w, gy);
    ctx.stroke();
  }

  // Twinkling stars
  for (const st of STARS) {
    const sx = x + 10 + st.x * (w - 20);
    const sy = y + 10 + st.y * (h - 20);
    const tw = 0.42 + 0.58 * (0.5 + 0.5 * Math.sin(t * 2.4 + st.ph));
    ctx.beginPath();
    ctx.arc(sx, sy, st.r, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(226, 232, 240, ${(tw * 0.72).toFixed(3)})`;
    ctx.fill();
  }
  ctx.restore();

  rr(ctx, x, y, w, h, 14);
  ctx.strokeStyle = alpha(c.accent, 0.42);
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

function drawNucleusCluster(ctx, c, cx, cy, radius, { label = '', extraNeutrons = 0, pulse = 0 } = {}) {
  ctx.save();
  // Soft radial glow
  const glowR = radius * (2.2 + pulse * 0.25);
  const gr = ctx.createRadialGradient(cx, cy, radius * 0.2, cx, cy, glowR);
  gr.addColorStop(0, 'rgba(249, 115, 22, 0.55)');
  gr.addColorStop(0.55, 'rgba(244, 63, 94, 0.22)');
  gr.addColorStop(1, 'rgba(244, 63, 94, 0)');
  ctx.fillStyle = gr;
  ctx.beginPath();
  ctx.arc(cx, cy, glowR, 0, Math.PI * 2);
  ctx.fill();

  // Nucleon cluster (protons = coral-red, neutrons = cool slate-lavender)
  const nr = Math.max(4.5, radius * 0.42);
  const offsets = [
    [-0.46, -0.34, true],
    [0.44, -0.36, false],
    [-0.50, 0.34, false],
    [0.46, 0.36, true],
    [0.0, -0.56, false],
    [0.02, 0.54, false],
    [0.0, 0.0, true],
  ];
  if (extraNeutrons > 0) {
    offsets.push([-0.74, -0.02, false], [0.74, 0.04, false]);
  }

  for (const [ox, oy, isProton] of offsets) {
    const nx = cx + ox * radius;
    const ny = cy + oy * radius;
    const baseCol = isProton ? '#f43f5e' : '#94a3b8';
    const rimCol = isProton ? '#9f1239' : '#475569';
    ctx.beginPath();
    ctx.arc(nx, ny, nr, 0, Math.PI * 2);
    ctx.fillStyle = baseCol;
    ctx.fill();
    ctx.strokeStyle = rimCol;
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Glossy highlight dot
    ctx.beginPath();
    ctx.arc(nx - nr * 0.3, ny - nr * 0.3, nr * 0.28, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.fill();
  }

  if (label) {
    ctx.font = font(c, 900, Math.max(10, Math.round(radius * 0.62)));
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.78)';
    ctx.lineWidth = 3;
    ctx.strokeText(label, cx, cy + 0.5);
    ctx.fillText(label, cx, cy + 0.5);
  }
  ctx.restore();
}

function drawElectronOrb(ctx, x, y, r, col = '#38bdf8', glow = true) {
  ctx.save();
  if (glow) {
    const gr = ctx.createRadialGradient(x, y, 0, x, y, r * 2.5);
    gr.addColorStop(0, alpha(col, 0.65));
    gr.addColorStop(1, alpha(col, 0));
    ctx.fillStyle = gr;
    ctx.beginPath();
    ctx.arc(x, y, r * 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Glossy specular dot
  ctx.beginPath();
  ctx.arc(x - r * 0.3, y - r * 0.3, r * 0.3, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.restore();
}

function drawArrow(ctx, x1, y1, x2, y2, col, width = 2.6) {
  const dx = x2 - x1, dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (len < 4) return;
  const ang = Math.atan2(dy, dx);
  ctx.save();
  ctx.strokeStyle = col;
  ctx.fillStyle = col;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();

  const hs = 7.5;
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - hs * Math.cos(ang - 0.45), y2 - hs * Math.sin(ang - 0.45));
  ctx.lineTo(x2 - hs * Math.cos(ang + 0.45), y2 - hs * Math.sin(ang + 0.45));
  ctx.closePath();
  ctx.fill();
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
  ctx.fillStyle = darken(fillCol, 0.14);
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
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.strokeStyle = alpha('#ffffff', 0.45);
    ctx.lineWidth = 1.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x + h * 0.55, y + h * 0.32);
    ctx.lineTo(x + Math.max(h * 0.6, fw - h * 0.55), y + h * 0.32);
    ctx.stroke();
  }
  ctx.restore();
}

// ---------------------------------------------------------------------------
// Main SimScene Class
// ---------------------------------------------------------------------------

export class AtomNuclearBench extends SimScene {
  static WORKBENCH_PRESETS = {
    explore: { label: 'explore' },
    compare: { label: 'compare' },
    'rutherford-collapse': { label: 'rutherford-collapse' },
    'octet-shell-cap': { label: 'octet-shell-cap' },
    'isotopes-valency': { label: 'isotopes-valency' },
  };
  static WIDTH = W;
  static HEIGHT = H;
  static CONTINUOUS = false;
  static DRAGGABLE = true;
  static ARIA_LABEL = 'Interactive atomic structure workbench exploring Rutherford spiral collapse vs Bohr discrete orbits, the 2n^2 and octet shell rules, and isotope mass vs valency.';
  static CONTROLS = [
    {
      type: 'segmented',
      id: 'quantumAction',
      label: 'Model State',
      value: 'ground-state',
      options: [
        { value: 'ground-state', label: 'Baseline' },
        { value: 'vary-frequency-vs-intensity', label: 'Compare / Test' },
        { value: 'transition-or-decay', label: 'Quantum Rule' },
      ],
    },
  ];

  enter() {
    this._s = {
      scenarioMode: 'rutherford-collapse',
      quantumAction: 'ground-state',
      hideObsText: false,
      // Rutherford vs Bohr
      bohrMode: false, // false = Classical Spiral Collapse, true = Bohr Discrete Orbits
      spiralAge: 0,
      bohrShell: 1, // 0=K, 1=L, 2=M
      // Octet shell cap
      elementIdx: 4, // default Potassium K(19)
      // Isotopes
      isotopeKey: 'chlorine', // 'chlorine' | 'carbon'
      bondGlow: 0,
      // Animation
      t: 0,
      burst: null,
    };
    this._hitZones = [];
    this.animateFor(7000);
  }

  getControlValue(id) {
    if (id === 'quantumAction') return this._s?.quantumAction ?? 'ground-state';
    return undefined;
  }

  applyPreset(presetId, preset) {
    if (!this._s) this.enter();
    const p = preset && typeof preset.params === 'object' ? preset.params : (preset || {});
    const known = ['rutherford-collapse', 'octet-shell-cap', 'isotopes-valency'];
    let mode = p.scenarioMode;
    if (!known.includes(mode)) {
      if (known.includes(presetId)) mode = presetId;
      else mode = 'rutherford-collapse'; // default for explore & compare
    }

    this._s.scenarioMode = mode;
    this._s.quantumAction = ACTIONS.includes(p.quantumAction) ? p.quantumAction : 'ground-state';
    this._s.hideObsText = Boolean(p.hideObsText || p.hideSpoilers);
    this._s.burst = null;

    if (mode === 'rutherford-collapse') {
      this._s.bohrMode = this._s.quantumAction === 'transition-or-decay' || presetId === 'compare';
      this._s.spiralAge = 0;
      this._s.bohrShell = 1;
    } else if (mode === 'octet-shell-cap') {
      this._s.elementIdx = 4; // Potassium K(19)
    } else if (mode === 'isotopes-valency') {
      this._s.isotopeKey = 'chlorine';
      this._s.bondGlow = 0;
    }

    this.animateFor(8000);
  }

  onControlChange(id, value) {
    if (!this._s) this.enter();
    if (id !== 'quantumAction' || !ACTIONS.includes(value)) return;
    this._s.quantumAction = value;
    const mode = this._s.scenarioMode;

    if (mode === 'rutherford-collapse') {
      if (value === 'ground-state') {
        this._s.bohrMode = false;
        this._s.spiralAge = 0;
      } else if (value === 'vary-frequency-vs-intensity') {
        this._s.bohrMode = false;
        this._s.spiralAge = 2.2;
      } else {
        this._s.bohrMode = true;
        this._s.bohrShell = 1;
        this._triggerCelebration(220, 226);
      }
    } else if (mode === 'octet-shell-cap') {
      if (value === 'ground-state') this._s.elementIdx = 2; // Na
      else if (value === 'vary-frequency-vs-intensity') this._s.elementIdx = 3; // Cl
      else {
        this._s.elementIdx = 4; // K(19)
        this._triggerCelebration(208, 226);
      }
    } else if (mode === 'isotopes-valency') {
      if (value === 'ground-state') {
        this._s.isotopeKey = 'chlorine';
        this._s.bondGlow = 0;
      } else if (value === 'vary-frequency-vs-intensity') {
        this._s.isotopeKey = 'carbon';
        this._s.bondGlow = 0;
      } else {
        this._s.bondGlow = 1;
        this._triggerCelebration(340, 220);
      }
    }

    this.animateFor(8000);
    if (!this._applyingEpisodeState) {
      emitObservation(this, { control: id, value, source: 'learner' });
    }
  }

  _emitAction(value) {
    this._s.quantumAction = value;
    if (!this._applyingEpisodeState) {
      emitObservation(this, { control: 'quantumAction', value, source: 'learner' });
    }
  }

  _triggerCelebration(x, y) {
    try {
      this._s.burst = new Burst(x, y, { n: 16 });
    } catch {
      this._s.burst = null;
    }
  }

  update(dt) {
    if (!this._s) return;
    this._s.t += dt;
    if (this._s.scenarioMode === 'rutherford-collapse' && !this._s.bohrMode) {
      this._s.spiralAge = (this._s.spiralAge + dt) % 5.2;
    }
    if (this._s.bondGlow > 0) {
      this._s.bondGlow = Math.max(0, this._s.bondGlow - dt * 0.22);
    }
    if (this._s.burst) {
      this._s.burst.update(dt);
      if (this._s.burst.done) this._s.burst = null;
    }
  }

  busy() {
    if (!this._s) return false;
    return Boolean(this._s.burst || this._s.bondGlow > 0 || this._s.t < 8);
  }

  pointerDown(pt) {
    if (this._workbenchReadOnly || !this._s) return;
    for (const z of this._hitZones) {
      if (pt.x >= z.x && pt.x <= z.x + z.w && pt.y >= z.y && pt.y <= z.y + z.h) {
        if (z.kind === 'button') {
          z.onClick();
          this.animateFor(8000);
          this.requestUiUpdate?.();
          return;
        }
      }
    }
  }

  pointerMove() {}
  pointerUp() {}

  // -------------------------------------------------------------------------
  // Shared UI Chrome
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
    rr(ctx, x, y + 3.5, w, h, 10);
    ctx.fillStyle = active ? darken(col, 0.28) : darken(c.stroke, 0.16);
    ctx.fill();
    rr(ctx, x, y, w, h, 10);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.strokeStyle = active ? darken(col, 0.2) : c.stroke;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.font = font(c, 800, 12);
    ctx.fillStyle = active ? '#ffffff' : c.label;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x + w / 2, y + h / 2);
    ctx.restore();
  }

  draw(ctx, c) {
    if (!this._s) this.enter();
    this._hitZones = [];
    drawBackdrop(ctx, c, 'lab');
    drawFloor(ctx, c, BENCH_Y, { seams: true });

    const mode = this._s.scenarioMode;
    if (mode === 'octet-shell-cap') {
      this._drawOctetShellCap(ctx, c);
    } else if (mode === 'isotopes-valency') {
      this._drawIsotopesValency(ctx, c);
    } else {
      this._drawRutherfordCollapse(ctx, c);
    }

    if (this._s.burst) this._s.burst.draw(ctx, c);
  }

  // -------------------------------------------------------------------------
  // PRESET 1: Rutherford Classical Spiral vs Bohr Discrete Orbits
  // -------------------------------------------------------------------------

  _drawRutherfordCollapse(ctx, c) {
    const s = this._s;
    const bohr = s.bohrMode;

    this._drawHeader(
      ctx, c,
      'Rutherford Collapse vs Bohr Discrete Orbits',
      'Compare a radiating classical electron spiraling inward against Bohr\'s stable quantized shells.'
    );

    // Left Starry Physics Chamber
    const chX = 20, chY = 66, chW = 398, chH = 326;
    drawStarryChamber(ctx, c, chX, chY, chW, chH, s.t);

    const cx = chX + chW * 0.5;
    const cy = chY + chH * 0.52;
    const shellRadii = [56, 94, 130];
    const shellNames = ['K (n=1)', 'L (n=2)', 'M (n=3)'];

    // Draw quantized rings (bright in Bohr mode, faint ghost in Classical mode)
    for (let i = 0; i < 3; i++) {
      const r = shellRadii[i];
      const isSelected = bohr && i === s.bohrShell;
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      if (bohr) {
        ctx.strokeStyle = isSelected ? '#38bdf8' : 'rgba(56, 189, 248, 0.34)';
        ctx.lineWidth = isSelected ? 3.2 : 1.6;
        if (!isSelected) ctx.setLineDash([6, 6]);
      } else {
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
        ctx.lineWidth = 1.2;
        ctx.setLineDash([4, 6]);
      }
      ctx.stroke();

      if (bohr) {
        ctx.font = font(c, 800, 10.5);
        ctx.fillStyle = isSelected ? '#7dd3fc' : 'rgba(186, 230, 253, 0.65)';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.fillText(shellNames[i], cx, cy - r - 4);
      }
      ctx.restore();
    }

    let orbitFrac = 1;
    let ex, ey, eAng, eRad;

    if (!bohr) {
      // Classical Spiral (Rutherford Collapse)
      const u = clamp01(s.spiralAge / 4.2); // 0 -> 1 over 4.2s, then 1s flash/reset
      orbitFrac = 1 - u;
      const maxR = 128;
      const minR = 22;
      eRad = lerp(maxR, minR, Math.pow(u, 1.15));
      eAng = -Math.PI * 0.35 + u * Math.PI * 7.2;
      ex = cx + Math.cos(eAng) * eRad;
      ey = cy + Math.sin(eAng) * eRad;

      // Draw glowing spiral trail behind electron
      ctx.save();
      ctx.beginPath();
      const steps = 64;
      for (let i = 0; i <= steps; i++) {
        const uu = (i / steps) * u;
        const rrVal = lerp(maxR, minR, Math.pow(uu, 1.15));
        const aa = -Math.PI * 0.35 + uu * Math.PI * 7.2;
        const px = cx + Math.cos(aa) * rrVal;
        const py = cy + Math.sin(aa) * rrVal;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.strokeStyle = 'rgba(251, 113, 133, 0.65)';
      ctx.lineWidth = 2.6;
      ctx.setLineDash([5, 4]);
      ctx.stroke();
      ctx.restore();

      // Radiating jagged EM wave ripples outward from the accelerating electron
      if (u < 0.96) {
        for (let wIdx = 0; wIdx < 3; wIdx++) {
          const wPhase = (s.t * 1.4 + wIdx * 0.33) % 1;
          const baseDir = eAng + (wIdx - 1) * 0.65;
          const distStart = 12 + wPhase * 34;
          const waveLen = 36;
          ctx.save();
          ctx.strokeStyle = `rgba(251, 191, 36, ${((1 - wPhase) * 0.92).toFixed(3)})`;
          ctx.lineWidth = 2.2;
          ctx.lineCap = 'round';
          ctx.beginPath();
          const segs = 12;
          for (let k = 0; k <= segs; k++) {
            const frac = k / segs;
            const along = distStart + frac * waveLen;
            const perp = Math.sin(frac * Math.PI * 4) * 5.2;
            const wx = ex + Math.cos(baseDir) * along - Math.sin(baseDir) * perp;
            const wy = ey + Math.sin(baseDir) * along + Math.cos(baseDir) * perp;
            if (k === 0) ctx.moveTo(wx, wy);
            else ctx.lineTo(wx, wy);
          }
          ctx.stroke();
          ctx.restore();
        }
      }

      // Tangential velocity (cyan) and inward centripetal acceleration (coral) arrows
      if (u < 0.92) {
        const vx = -Math.sin(eAng) * 32;
        const vy = Math.cos(eAng) * 32;
        const ax = -Math.cos(eAng) * 28;
        const ay = -Math.sin(eAng) * 28;
        drawArrow(ctx, ex, ey, ex + vx, ey + vy, '#38bdf8', 2.4);
        drawArrow(ctx, ex, ey, ex + ax, ey + ay, '#fb7185', 2.4);
      }

      // Collapse impact flash when u >= 0.94
      if (u >= 0.94) {
        const flashR = 24 + ((s.spiralAge - 3.95) / 1.25) * 44;
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, Math.max(12, flashR), 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(251, 113, 133, 0.78)';
        ctx.lineWidth = 3.5;
        ctx.stroke();
        ctx.restore();
      }
    } else {
      // Bohr Discrete Orbits (Stable)
      eRad = shellRadii[s.bohrShell];
      eAng = s.t * (2.5 - s.bohrShell * 0.45);
      ex = cx + Math.cos(eAng) * eRad;
      ey = cy + Math.sin(eAng) * eRad;

      // Smooth non-radiating orbital glow trail
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, eRad, eAng - 0.85, eAng);
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.72)';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.restore();
    }

    // Glowing Nucleus
    drawNucleusCluster(ctx, c, cx, cy, 20, {
      label: '+',
      pulse: !bohr && s.spiralAge > 3.8 ? 1 : 0,
    });

    // Orbiting Electron
    drawElectronOrb(ctx, ex, ey, 7.2, bohr ? '#38bdf8' : '#fb7185', true);

    // Top-left status pill inside chamber
    pill(
      ctx, c,
      bohr ? 'Bohr Stationary Orbit: 0 Radiation' : 'EM Waves Radiating -> Spiral Collapse!',
      chX + chW / 2, chY + 22,
      { bg: bohr ? c.good : c.bad, ink: '#ffffff', size: 11.5 }
    );

    // Bottom legend inside chamber
    if (!bohr) {
      ctx.save();
      ctx.font = font(c, 700, 10.5);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillStyle = '#fde68a';
      ctx.fillText('Jagged gold waves = lost EM energy  |  Red arrow = inward acceleration', chX + chW / 2, chY + chH - 10);
      ctx.restore();
    } else {
      ctx.save();
      ctx.font = font(c, 700, 10.5);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillStyle = '#bae6fd';
      ctx.fillText(`Gliding cleanly on ${shellNames[s.bohrShell]} with constant energy`, chX + chW / 2, chY + chH - 10);
      ctx.restore();
    }

    // RIGHT PANEL: Live Stability & Radiation Meter Card
    const rx = 432, ry = 66, rw = 228, rh = 326;
    rr(ctx, rx, ry, rw, rh, 14);
    ctx.fillStyle = alpha(c.bgSurface, 0.96);
    ctx.fill();
    ctx.strokeStyle = bohr ? c.good : c.bad;
    ctx.lineWidth = 2.2;
    ctx.stroke();

    ctx.font = font(c, 900, 13.5);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('Stability & Radiation', rx + 14, ry + 14);

    pill(
      ctx, c,
      bohr ? 'STABLE ATOM' : 'UNSTABLE (~10^-8 s)',
      rx + rw / 2, ry + 54,
      { bg: bohr ? c.good : c.bad, ink: '#ffffff', size: 11.5 }
    );

    const radLevel = bohr ? 0.0 : clamp01(0.72 + Math.sin(s.t * 8) * 0.14);
    const stabLevel = bohr ? 1.0 : clamp01(orbitFrac * 0.78);
    const radiusNm = bohr ? [0.053, 0.212, 0.477][s.bohrShell] : (0.053 + orbitFrac * 0.32);

    drawMeterBar(ctx, c, rx + 14, ry + 104, rw - 28, 14, radLevel, bohr ? c.good : c.bad, 'EM Radiation Loss', bohr ? '0% (None)' : 'High!');
    drawMeterBar(ctx, c, rx + 14, ry + 152, rw - 28, 14, stabLevel, bohr ? c.good : c.warning, 'Atom Stability', bohr ? '100%' : `${Math.round(stabLevel * 100)}%`);
    drawMeterBar(ctx, c, rx + 14, ry + 200, rw - 28, 14, clamp01(radiusNm / 0.5), c.accent, 'Orbit Radius', `${radiusNm.toFixed(2)} nm`);

    // Discovery takeaway box
    rr(ctx, rx + 12, ry + 232, rw - 24, 82, 10);
    ctx.fillStyle = bohr ? alpha(c.good, 0.14) : alpha(c.bad, 0.12);
    ctx.fill();
    ctx.strokeStyle = bohr ? alpha(c.good, 0.5) : alpha(c.bad, 0.45);
    ctx.lineWidth = 1.5;
    ctx.stroke();

    if (bohr) drawCheckIcon(ctx, rx + 26, ry + 250, 7, c.good);
    else drawCrossIcon(ctx, rx + 26, ry + 250, 6.5, c.bad);

    ctx.font = font(c, 800, 11.5);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(bohr ? 'Bohr Postulate' : 'Rutherford Flaw', rx + 38, ry + 243);

    ctx.font = font(c, 600, 10.8);
    ctx.fillStyle = c.labelMuted;
    const lines = bohr
      ? ['Electrons occupy fixed', 'discrete shells (K, L, M)', 'without radiating energy.']
      : ['Circular motion accelerates', 'the electron -> radiates EM', 'waves -> spirals into core!'];
    lines.forEach((ln, idx) => ctx.fillText(ln, rx + 18, ry + 264 + idx * 15));

    // Dedicated bottom control tray (y = 446..492)
    this._drawButton(
      ctx, c, 24, 448, 224, 40,
      'Classical Spiral (Collapse)',
      !bohr,
      () => {
        s.bohrMode = false;
        s.spiralAge = 0;
        this._emitAction('ground-state');
      },
      c.bad
    );
    this._drawButton(
      ctx, c, 260, 448, 228, 40,
      'Bohr Discrete Orbits (Stable)',
      bohr,
      () => {
        s.bohrMode = true;
        this._triggerCelebration(cx, cy);
        this._emitAction('transition-or-decay');
      },
      c.good
    );
    this._drawButton(
      ctx, c, 500, 448, 156, 40,
      bohr ? `Shell: ${shellNames[s.bohrShell]}` : 'Replay Spiral',
      false,
      () => {
        if (bohr) {
          s.bohrShell = (s.bohrShell + 1) % 3;
          this._emitAction('transition-or-decay');
        } else {
          s.spiralAge = 0;
          this._emitAction('vary-frequency-vs-intensity');
        }
      },
      c.accent
    );
  }

  // -------------------------------------------------------------------------
  // PRESET 2: Octet Shell Cap (2n^2 & Potassium 2, 8, 8, 1)
  // -------------------------------------------------------------------------

  _drawOctetShellCap(ctx, c) {
    const s = this._s;
    const el = ELEMENTS[clamp(s.elementIdx, 0, ELEMENTS.length - 1)];
    const isPotassium = el.sym === 'K';

    this._drawHeader(
      ctx, c,
      `Bohr Shell Builder: ${el.name} (${el.sym}, Z = ${el.Z})`,
      'Shell capacity is 2n^2 (K=2, L=8, M=18), yet the outermost shell can hold AT MOST 8 electrons!'
    );

    // Left Starry Bohr Chamber
    const chX = 20, chY = 66, chW = 376, chH = 326;
    drawStarryChamber(ctx, c, chX, chY, chW, chH, s.t);

    const cx = chX + chW * 0.5;
    const cy = chY + chH * 0.53;
    const radii = [40, 72, 104, 134];
    const shellLabels = ['K', 'L', 'M', 'N'];
    const shellMax = [2, 8, 18, 32];
    const outerIdx = el.shells.length - 1;

    // Draw concentric shells
    for (let i = 0; i < 4; i++) {
      const r = radii[i];
      const count = el.shells[i] || 0;
      const isOuter = i === outerIdx;
      const isUsed = count > 0;
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.strokeStyle = isOuter
        ? '#fbbf24'
        : isUsed
          ? 'rgba(56, 189, 248, 0.58)'
          : 'rgba(148, 163, 184, 0.16)';
      ctx.lineWidth = isOuter ? 2.8 : isUsed ? 1.8 : 1.2;
      if (!isUsed) ctx.setLineDash([4, 6]);
      ctx.stroke();

      // Shell letter tag at top
      ctx.font = font(c, 800, 10.5);
      ctx.fillStyle = isOuter ? '#fde68a' : isUsed ? '#7dd3fc' : 'rgba(148, 163, 184, 0.45)';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText(shellLabels[i], cx, cy - r - 2);
      ctx.restore();
    }

    // Nucleus
    drawNucleusCluster(ctx, c, cx, cy, 17, { label: `${el.Z}+` });

    // Orbiting electrons per shell
    for (let i = 0; i < el.shells.length; i++) {
      const r = radii[i];
      const count = el.shells[i];
      const isOuter = i === outerIdx;
      const spin = s.t * (0.95 - i * 0.18) * (i % 2 === 0 ? 1 : -1);
      for (let k = 0; k < count; k++) {
        const ang = spin + (k / count) * Math.PI * 2 - Math.PI / 2;
        const ex = cx + Math.cos(ang) * r;
        const ey = cy + Math.sin(ang) * r;
        drawElectronOrb(ctx, ex, ey, isOuter ? 6.2 : 4.8, isOuter ? '#fbbf24' : '#38bdf8', isOuter);
      }
    }

    // Top pill inside chamber
    pill(
      ctx, c,
      `Config: ${el.shells.join(', ')}  |  Valence e- = ${el.shells[outerIdx]}`,
      chX + chW / 2, chY + 22,
      { bg: isPotassium ? c.warning : c.accent, ink: isPotassium ? '#1e293b' : '#ffffff', size: 11.5 }
    );

    // Potassium special note at bottom of chamber
    ctx.save();
    ctx.font = font(c, 700, 10.8);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillStyle = isPotassium ? '#fde68a' : '#bae6fd';
    ctx.fillText(
      isPotassium ? '19th e- jumps to N shell so M stays at 8 (NOT 2, 8, 9)!' : 'Gold dots = outermost valence electrons',
      chX + chW / 2, chY + chH - 10
    );
    ctx.restore();

    // RIGHT PANEL: 2n^2 Capacity Bars + Octet Rule Callout
    const rx = 410, ry = 66, rw = 250, rh = 326;
    rr(ctx, rx, ry, rw, rh, 14);
    ctx.fillStyle = alpha(c.bgSurface, 0.96);
    ctx.fill();
    ctx.strokeStyle = isPotassium ? c.warning : c.stroke;
    ctx.lineWidth = 2.2;
    ctx.stroke();

    ctx.font = font(c, 900, 13.5);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('2n^2 Shell Capacity', rx + 14, ry + 14);

    for (let i = 0; i < 4; i++) {
      const count = el.shells[i] || 0;
      const cap = shellMax[i];
      const isOuter = i === outerIdx;
      const barY = ry + 54 + i * 42;
      const col = isOuter ? c.warning : count > 0 ? c.accent : c.stroke;
      drawMeterBar(
        ctx, c, rx + 14, barY, rw - 28, 12,
        count / cap,
        col,
        `${shellLabels[i]} (n=${i + 1}, max ${cap})`,
        `${count} / ${cap}`
      );
    }

    // Crisp "Outer Shell <= 8 (Octet Rule!)" Callout Box
    const bx = rx + 12, by = ry + 214, bw = rw - 24, bh = 100;
    rr(ctx, bx, by, bw, bh, 11);
    ctx.fillStyle = isPotassium ? alpha(c.warning, 0.18) : alpha(c.good, 0.14);
    ctx.fill();
    ctx.strokeStyle = isPotassium ? c.warning : c.good;
    ctx.lineWidth = 2;
    ctx.stroke();

    drawCheckIcon(ctx, bx + 16, by + 18, 6.5, isPotassium ? darken(c.warning, 0.18) : c.good);
    ctx.font = font(c, 900, 12);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('Outer Shell <= 8 (Octet Rule!)', bx + 28, by + 11);

    ctx.font = font(c, 700, 10.8);
    ctx.fillStyle = c.labelMuted;
    if (isPotassium) {
      ctx.fillText('K (19): 2, 8, 8, 1  (VALID)', bx + 12, by + 35);
      ctx.fillStyle = c.bad;
      ctx.fillText('Not 2, 8, 9 -> M cannot be outer', bx + 12, by + 53);
      ctx.fillStyle = c.labelMuted;
      ctx.fillText('with 9 e-! 19th starts N shell.', bx + 12, by + 71);
    } else {
      ctx.fillText(`${el.name} (${el.sym}): ${el.shells.join(', ')}`, bx + 12, by + 35);
      ctx.fillText(`Outermost shell has ${el.shells[outerIdx]} e- (<= 8).`, bx + 12, by + 53);
      ctx.fillText(`Combining valency = ${el.valency}.`, bx + 12, by + 71);
    }

    // Dedicated bottom control tray: 5 Element Switcher Buttons
    const btnW = 118, gap = 10;
    const startX = (W - (5 * btnW + 4 * gap)) / 2;
    ELEMENTS.forEach((item, idx) => {
      const bxBtn = startX + idx * (btnW + gap);
      const active = idx === s.elementIdx;
      this._drawButton(
        ctx, c, bxBtn, 448, btnW, 40,
        `${item.sym} (${item.Z})`,
        active,
        () => {
          s.elementIdx = idx;
          if (item.sym === 'K') this._triggerCelebration(cx, cy);
          this._emitAction(item.sym === 'K' ? 'transition-or-decay' : 'vary-frequency-vs-intensity');
        },
        item.sym === 'K' ? c.warning : c.accent
      );
    });
  }

  // -------------------------------------------------------------------------
  // PRESET 3: Isotopes & Valency (Cl-35 vs Cl-37, C-12 vs C-14 + Mass Scale)
  // -------------------------------------------------------------------------

  _drawIsotopesValency(ctx, c) {
    const s = this._s;
    const pair = ISOTOPE_PAIRS[s.isotopeKey] || ISOTOPE_PAIRS.chlorine;

    this._drawHeader(
      ctx, c,
      `Isotopes & Valency: ${pair.label}`,
      'Extra neutrons tilt the Mass Scale heavier, while identical valence shells keep chemical valency the same!'
    );

    // Draw Left & Right Glowing Atom Comparison Chambers
    const cardW = 312, cardH = 216, topY = 66;
    const specs = [
      { x: 20,  iso: pair.left,  heavy: false },
      { x: 348, iso: pair.right, heavy: true },
    ];

    for (const sp of specs) {
      drawStarryChamber(ctx, c, sp.x, topY, cardW, cardH, s.t);
      const cx = sp.x + cardW * 0.5;
      const cy = topY + cardH * 0.54;

      // Shells
      const nShells = pair.shells.length;
      const radii = nShells === 3 ? [32, 54, 76] : [38, 68];
      for (let i = 0; i < nShells; i++) {
        const r = radii[i];
        const isOuter = i === nShells - 1;
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.strokeStyle = isOuter
          ? (s.bondGlow > 0.1 ? '#4ade80' : '#fbbf24')
          : 'rgba(56, 189, 248, 0.45)';
        ctx.lineWidth = isOuter ? (2.4 + s.bondGlow * 1.8) : 1.5;
        ctx.stroke();
        ctx.restore();

        const count = pair.shells[i];
        const spin = s.t * (0.9 - i * 0.2) * (i % 2 === 0 ? 1 : -1);
        for (let k = 0; k < count; k++) {
          const ang = spin + (k / count) * Math.PI * 2 - Math.PI / 2;
          const ex = cx + Math.cos(ang) * r;
          const ey = cy + Math.sin(ang) * r;
          drawElectronOrb(
            ctx, ex, ey,
            isOuter ? 5.2 : 4.0,
            isOuter ? (s.bondGlow > 0.1 ? '#4ade80' : '#fbbf24') : '#38bdf8',
            isOuter
          );
        }
      }

      // Nucleus (heavier isotope gets extra neutrons drawn)
      drawNucleusCluster(ctx, c, cx, cy, sp.heavy ? 16.5 : 14.5, {
        label: `${sp.iso.p}p`,
        extraNeutrons: sp.heavy ? 2 : 0,
      });

      // Top label pill
      pill(
        ctx, c,
        `${sp.iso.name}  (${sp.iso.badge})`,
        cx, topY + 20,
        { bg: sp.heavy ? c.warning : c.accent, ink: sp.heavy ? '#1e293b' : '#ffffff', size: 11 }
      );

      // Bottom valence pill inside chamber
      pill(
        ctx, c,
        `Shells: ${pair.configText}  |  Valency = ${pair.valency}`,
        cx, topY + cardH - 18,
        { bg: alpha(c.good, 0.92), ink: '#ffffff', size: 10.8 }
      );
    }

    // LIVE MASS SCALE CARD (y = 290..396)
    const sx = 20, sy = 290, sw = 640, sh = 104;
    rr(ctx, sx, sy, sw, sh, 14);
    ctx.fillStyle = alpha(c.bgSurface, 0.96);
    ctx.fill();
    ctx.strokeStyle = c.stroke;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Tilting balance scale on left-center of card (x = 40..360)
    const pivotX = 196, pivotY = sy + 64;
    const tiltRad = 0.13 + Math.sin(s.t * 2.2) * 0.015; // tilts down on right (heavier)
    const halfBeam = 112;

    // Fulcrum triangle
    drawShadow(ctx, c, pivotX, sy + 92, 46, 5);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(pivotX, pivotY - 4);
    ctx.lineTo(pivotX - 18, sy + 90);
    ctx.lineTo(pivotX + 18, sy + 90);
    ctx.closePath();
    ctx.fillStyle = '#64748b';
    ctx.fill();
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Tilted beam
    const lx = pivotX - Math.cos(tiltRad) * halfBeam;
    const ly = pivotY - Math.sin(tiltRad) * halfBeam;
    const rxPan = pivotX + Math.cos(tiltRad) * halfBeam;
    const ryPan = pivotY + Math.sin(tiltRad) * halfBeam;

    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(lx, ly);
    ctx.lineTo(rxPan, ryPan);
    ctx.stroke();

    // Pivot pin
    ctx.beginPath();
    ctx.arc(pivotX, pivotY, 5.5, 0, Math.PI * 2);
    ctx.fillStyle = '#fbbf24';
    ctx.fill();
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Left Pan (Lighter)
    rr(ctx, lx - 38, ly - 24, 76, 22, 8);
    ctx.fillStyle = c.accent;
    ctx.fill();
    ctx.strokeStyle = darken(c.accent, 0.24);
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.font = font(c, 900, 11.5);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${pair.left.mass} u`, lx, ly - 13);

    // Right Pan (Heavier - sits lower!)
    rr(ctx, rxPan - 38, ryPan - 24, 76, 22, 8);
    ctx.fillStyle = c.warning;
    ctx.fill();
    ctx.strokeStyle = darken(c.warning, 0.24);
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.font = font(c, 900, 11.5);
    ctx.fillStyle = '#1e293b';
    ctx.fillText(`${pair.right.mass} u (Heavier)`, rxPan, ryPan - 13);
    ctx.restore();

    // Right side of scale card: Discovery Verdict
    const vx = 368;
    rr(ctx, vx, sy + 12, 278, 80, 10);
    ctx.fillStyle = alpha(c.good, 0.13);
    ctx.fill();
    ctx.strokeStyle = alpha(c.good, 0.55);
    ctx.lineWidth = 1.6;
    ctx.stroke();

    drawCheckIcon(ctx, vx + 16, sy + 30, 6.5, c.good);
    ctx.font = font(c, 900, 12);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('Same Valency, Different Mass!', vx + 28, sy + 23);

    ctx.font = font(c, 600, 11);
    ctx.fillStyle = c.labelMuted;
    ctx.fillText(pair.diffNote, vx + 12, sy + 46);
    ctx.fillText(`Both have ${pair.Z}e- (${pair.configText}) -> valency ${pair.valency}.`, vx + 12, sy + 64);

    // Dedicated bottom control tray
    this._drawButton(
      ctx, c, 24, 448, 226, 40,
      'Chlorine-35 vs Chlorine-37',
      s.isotopeKey === 'chlorine',
      () => {
        s.isotopeKey = 'chlorine';
        this._emitAction('ground-state');
      },
      c.accent
    );
    this._drawButton(
      ctx, c, 262, 448, 214, 40,
      'Carbon-12 vs Carbon-14',
      s.isotopeKey === 'carbon',
      () => {
        s.isotopeKey = 'carbon';
        this._emitAction('vary-frequency-vs-intensity');
      },
      c.accent
    );
    this._drawButton(
      ctx, c, 488, 448, 168, 40,
      'Check Valency Match',
      s.bondGlow > 0.1,
      () => {
        s.bondGlow = 1.0;
        this._triggerCelebration(340, 210);
        this._emitAction('transition-or-decay');
      },
      c.good
    );
  }
}

export default AtomNuclearBench;
