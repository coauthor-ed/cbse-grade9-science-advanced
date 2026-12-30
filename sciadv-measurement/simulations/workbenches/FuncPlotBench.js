/**
 * FuncPlotBench.js — Illustrated interactive Kinematics & Motion Graphs Lab (SimScene + SimLook + SimVehicles).
 *
 * Designed for W=680 x H=520 using CoAuthor's real illustrated kit helpers:
 *   1. 'motion-graphs' (default for 'explore' & 'compare'):
 *      Top half: illustrated sunlit highway track with moving car (drawCar) leaving 1-second speed trail dots.
 *      Bottom half: synchronized side-by-side Position-Time (s-t) & Velocity-Time (v-t) graph cards with
 *      glowing slope triangle (v = Δs/Δt) and shaded area under v-t (s = area).
 *      Interactive Motion Type toggle (Uniform Speed | Accelerating | At Rest) + Time Slider & Play/Pause.
 *   2. 'speed-legs':
 *      Two-leg highway journey (Leg 1: 60 km at 30 km/h -> 2 h, Leg 2: 60 km at 60 km/h -> 1 h) with an
 *      animated car driving both legs, live clock & time-weighted distance bar, synchronized v-t blocks,
 *      and bold comparison card showing True Average Speed = 40 km/h vs Naive Midpoint Trap = 45 km/h.
 */
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  W, H, rr, drawBackdrop, drawFloor, drawShadow, pill, alpha, darken, lighten, mix,
  clamp, clamp01, lerp, font, inkOn, Burst,
} from 'simulations/base/kit/SimLook.js';
import { drawCar } from 'simulations/base/kit/SimVehicles.js';
import { emitObservation } from 'simulations/base/SceneWorlds.js';

const BENCH_Y = 404;
const PROBE_MODES = ['baseline-curve', 'secant-tangent', 'riemann-area'];

const PRESET_DATA = {
  explore: {
    label: 'explore',
    title: 'Motion Graphs Lab: Car Track, s-t Slope & v-t Area',
    controlId: 'curveProbe',
    params: { curveProbe: 'baseline-curve', scenarioMode: 'motion-graphs', motionType: 'uniform' },
    interactiveControls: ['curveProbe'],
    ariaLabel: { en: 'Interactive highway car and synchronized position-time and velocity-time graphs' },
  },
  compare: {
    label: 'compare',
    title: 'Motion Graphs Lab: Compare Slope & Area',
    controlId: 'curveProbe',
    params: { curveProbe: 'secant-tangent', scenarioMode: 'motion-graphs', motionType: 'accelerating' },
    interactiveControls: ['curveProbe'],
    ariaLabel: { en: 'Interactive motion graphs comparing slope of s-t and area under v-t' },
  },
  'motion-graphs': {
    label: 'motion-graphs',
    title: 'Motion Graphs: Position-Time Slope & Velocity-Time Area',
    controlId: 'curveProbe',
    params: { curveProbe: 'baseline-curve', scenarioMode: 'motion-graphs', motionType: 'uniform' },
    interactiveControls: ['curveProbe'],
    ariaLabel: { en: 'Sunlit highway track with moving car and synchronized s-t and v-t graphs' },
  },
  'speed-legs': {
    label: 'speed-legs',
    title: 'Two-Leg Highway Trip: True Average Speed vs Midpoint Trap',
    controlId: 'curveProbe',
    params: { curveProbe: 'riemann-area', scenarioMode: 'speed-legs' },
    interactiveControls: ['curveProbe'],
    ariaLabel: { en: 'Two-leg highway journey comparing 40 km/h true average speed against 45 km/h midpoint trap' },
  },
};

function motionStateAt(motionType, t) {
  const tc = clamp(t, 0, 10);
  if (motionType === 'rest') {
    return { s: 40, v: 0, a: 0 };
  }
  if (motionType === 'accelerating') {
    // a = 2 m/s^2, v(t) = 2t (0..20 m/s), s(t) = t^2 (0..100 m)
    return { s: tc * tc, v: 2 * tc, a: 2 };
  }
  // uniform: v = 10 m/s, s(t) = 10t (0..100 m)
  return { s: 10 * tc, v: 10, a: 0 };
}

function drawSunlitSky(ctx, c, x, y, w, h, t) {
  ctx.save();
  rr(ctx, x, y, w, h, 14);
  ctx.clip();

  // Warm sky gradient
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, mix(c.accent, '#bae6fd', 0.72));
  grad.addColorStop(0.65, mix(c.bgSurface, '#fef3c7', 0.45));
  grad.addColorStop(1, mix(c.good, '#bbf7d0', 0.65));
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, w, h);

  // Soft sun with warm halo
  const sx = x + w - 48, sy = y + 26;
  ctx.beginPath();
  ctx.arc(sx, sy, 24, 0, Math.PI * 2);
  ctx.fillStyle = alpha('#fde047', 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(sx, sy, 14, 0, Math.PI * 2);
  ctx.fillStyle = '#facc15';
  ctx.fill();

  // Drifting flat-vector clouds
  const clouds = [
    { cx: x + 88 + Math.sin(t * 0.25) * 8, cy: y + 24, s: 1.0 },
    { cx: x + 286 + Math.cos(t * 0.2) * 10, cy: y + 18, s: 0.85 },
    { cx: x + 474 + Math.sin(t * 0.22 + 1.4) * 9, cy: y + 27, s: 0.92 },
  ];
  ctx.fillStyle = alpha('#ffffff', 0.86);
  for (const cl of clouds) {
    ctx.beginPath();
    ctx.arc(cl.cx, cl.cy, 12 * cl.s, 0, Math.PI * 2);
    ctx.arc(cl.cx + 13 * cl.s, cl.cy - 4 * cl.s, 14 * cl.s, 0, Math.PI * 2);
    ctx.arc(cl.cx + 27 * cl.s, cl.cy, 11 * cl.s, 0, Math.PI * 2);
    ctx.fill();
  }

  // Rolling distant hills
  const roadTop = y + h - 46;
  ctx.fillStyle = mix(c.good, '#86efac', 0.48);
  ctx.beginPath();
  ctx.moveTo(x, roadTop);
  ctx.quadraticCurveTo(x + w * 0.22, roadTop - 34, x + w * 0.48, roadTop - 8);
  ctx.quadraticCurveTo(x + w * 0.76, roadTop - 36, x + w, roadTop - 10);
  ctx.lineTo(x + w, roadTop + 8);
  ctx.lineTo(x, roadTop + 8);
  ctx.closePath();
  ctx.fill();

  // Sunlit asphalt highway
  ctx.fillStyle = '#475569';
  ctx.fillRect(x, roadTop, w, 46);
  // Warm shoulder curbs
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(x, roadTop, w, 4);
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(x, roadTop + 40, w, 6);

  // Dashed lane divider
  ctx.strokeStyle = alpha('#fef08a', 0.9);
  ctx.lineWidth = 2.5;
  ctx.setLineDash([16, 12]);
  ctx.beginPath();
  ctx.moveTo(x + 8, roadTop + 21);
  ctx.lineTo(x + w - 8, roadTop + 21);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.restore();

  // Crisp outer frame
  rr(ctx, x, y, w, h, 14);
  ctx.strokeStyle = c.stroke;
  ctx.lineWidth = 2;
  ctx.stroke();
}

export class FuncPlotBench extends SimScene {
  static WORKBENCH_PRESETS = PRESET_DATA;
  static EPISODE_STATES = PRESET_DATA;
  static WIDTH = W;
  static HEIGHT = H;
  static CONTINUOUS = false;
  static DRAGGABLE = true;
  static ARIA_LABEL = 'Interactive kinematics lab with sunlit highway car, synchronized position-time and velocity-time graphs, and two-leg average speed explorer.';
  static CONTROLS = [
    {
      type: 'segmented',
      id: 'curveProbe',
      label: 'Graph Focus',
      value: 'baseline-curve',
      options: [
        { value: 'baseline-curve', label: 'Motion Track' },
        { value: 'secant-tangent', label: 'Slope (s-t)' },
        { value: 'riemann-area', label: 'Area (v-t)' },
      ],
    },
  ];

  enter() {
    this._s = {
      scenarioMode: 'motion-graphs',
      curveProbe: 'baseline-curve',
      motionType: 'uniform', // 'uniform' | 'accelerating' | 'rest'
      tSim: 4.5,             // 0..10 s in motion-graphs
      playing: true,
      tripT: 1.6,            // 0..3 h in speed-legs
      tripPlaying: true,
      t: 0,
      scenarioTitle: null,
      burst: null,
      celebratedLegs: false,
    };
    this._hitZones = [];
    this._dragging = null;
    this._stRect = null;
    this._vtRect = null;
    this.animateFor(7000);
  }

  getControlValue(id) {
    if (id === 'curveProbe') return this._s?.curveProbe ?? 'baseline-curve';
    return undefined;
  }

  applyPreset(presetId, preset) {
    if (!this._s) this.enter();
    const id = presetId && PRESET_DATA[presetId] ? presetId : 'explore';
    const base = PRESET_DATA[id].params || {};
    const p = { ...base, ...(preset?.params || {}) };

    const mode = p.scenarioMode || p.viewMode || (id === 'speed-legs' ? 'speed-legs' : 'motion-graphs');
    this._s.scenarioMode = mode === 'speed-legs' ? 'speed-legs' : 'motion-graphs';

    const probe = p.revealAction || p.curveProbe || base.curveProbe || 'baseline-curve';
    this._s.curveProbe = PROBE_MODES.includes(String(probe)) ? String(probe) : 'baseline-curve';

    if (p.motionType === 'uniform' || p.motionType === 'accelerating' || p.motionType === 'rest') {
      this._s.motionType = p.motionType;
    } else if (id === 'compare') {
      this._s.motionType = 'accelerating';
    } else {
      this._s.motionType = 'uniform';
    }

    this._s.scenarioTitle = p.scenarioTitle ? String(p.scenarioTitle) : null;
    this._s.tSim = typeof p.tSim === 'number' ? clamp(p.tSim, 0, 10) : 4.0;
    this._s.playing = this._s.scenarioMode === 'motion-graphs';
    this._s.tripT = typeof p.tripT === 'number' ? clamp(p.tripT, 0, 3) : 0.4;
    this._s.tripPlaying = this._s.scenarioMode === 'speed-legs';
    this._s.burst = null;
    this._s.celebratedLegs = false;
    this._dragging = null;
    this.animateFor(8000);
    this.requestUiUpdate?.();
  }

  onControlChange(id, value) {
    if (!this._s) this.enter();
    if (id !== 'curveProbe' || !PROBE_MODES.includes(String(value))) return;
    this._s.curveProbe = String(value);
    if (this._s.scenarioMode === 'motion-graphs') {
      if (value === 'secant-tangent') {
        this._s.tSim = Math.max(4.0, this._s.tSim);
        this._fireBurst(180, 290, '#0ea5e9');
      } else if (value === 'riemann-area') {
        this._s.tSim = Math.max(5.0, this._s.tSim);
        this._fireBurst(500, 290, '#10b981');
      }
    }
    this.animateFor(7000);
    if (!this._applyingEpisodeState) {
      try {
        emitObservation(this, { control: 'curveProbe', value: String(value), source: 'learner' });
      } catch {}
    }
    this.requestUiUpdate?.();
  }

  _fireBurst(x, y, col) {
    try {
      const b = new Burst();
      b.ring(x, y, col, 52, 0.5, 4);
      b.twinkle(x, y, [col, '#f59e0b'], 6, 36);
      this._s.burst = b;
    } catch {
      this._s.burst = null;
    }
  }

  update(dt) {
    if (!this._s) return;
    this._s.t += dt;
    if (this._s.burst) {
      this._s.burst.update(dt);
      if (!this._s.burst.alive) this._s.burst = null;
    }
    if (this._dragging) return;

    if (this._s.scenarioMode === 'motion-graphs' && this._s.playing) {
      this._s.tSim += dt * 1.45;
      if (this._s.tSim > 10) this._s.tSim = 0;
    } else if (this._s.scenarioMode === 'speed-legs' && this._s.tripPlaying) {
      this._s.tripT += dt * 0.45;
      if (this._s.tripT >= 2.0 && !this._s.celebratedLegs) {
        this._s.celebratedLegs = true;
        this._fireBurst(340, 128, '#f59e0b');
      }
      if (this._s.tripT > 3.0) {
        this._s.tripT = 0;
        this._s.celebratedLegs = false;
      }
    }
  }

  busy() {
    if (!this._s) return false;
    return Boolean(
      this._dragging
      || this._s.burst
      || (this._s.scenarioMode === 'motion-graphs' && this._s.playing)
      || (this._s.scenarioMode === 'speed-legs' && this._s.tripPlaying)
    );
  }

  pointerDown(pt) {
    if (this._workbenchReadOnly || !this._s) return;
    for (let i = this._hitZones.length - 1; i >= 0; i--) {
      const z = this._hitZones[i];
      if (pt.x >= z.x && pt.x <= z.x + z.w && pt.y >= z.y && pt.y <= z.y + z.h) {
        if (z.kind === 'slider') {
          this._dragging = z;
          this._applySlider(z, pt.x);
          this.animateFor(8000);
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
    // Allow scrubbing time directly on s-t or v-t graph plots
    if (this._s.scenarioMode === 'motion-graphs') {
      for (const rect of [this._stRect, this._vtRect]) {
        if (rect && pt.x >= rect.x && pt.x <= rect.x + rect.w && pt.y >= rect.y && pt.y <= rect.y + rect.h) {
          this._dragging = { kind: 'plotScrub', x: rect.x, w: rect.w };
          this._s.playing = false;
          this._s.tSim = clamp01((pt.x - rect.x) / rect.w) * 10;
          this.animateFor(8000);
          return;
        }
      }
    }
  }

  pointerMove(pt) {
    if (!this._dragging || this._workbenchReadOnly || !this._s) return;
    if (this._dragging.kind === 'slider') {
      this._applySlider(this._dragging, pt.x);
    } else if (this._dragging.kind === 'plotScrub') {
      this._s.tSim = clamp01((pt.x - this._dragging.x) / Math.max(1, this._dragging.w)) * 10;
    }
    this.animateFor(5000);
  }

  pointerUp() {
    this._dragging = null;
  }

  _applySlider(z, px) {
    const u = clamp01((px - z.x) / Math.max(1, z.w));
    if (z.id === 'timeSim') {
      this._s.playing = false;
      this._s.tSim = Math.round(u * 100) / 10;
      try {
        emitObservation(this, { control: 'curveProbe', value: this._s.curveProbe, source: 'learner' });
      } catch {}
    } else if (z.id === 'tripTime') {
      this._s.tripPlaying = false;
      this._s.tripT = Math.round(u * 30) / 10;
      try {
        emitObservation(this, { control: 'curveProbe', value: 'riemann-area', source: 'learner' });
      } catch {}
    }
  }

  _drawButton(ctx, c, x, y, w, h, label, active, onClick, tone = null) {
    if (this._workbenchReadOnly) return;
    this._hitZones.push({ kind: 'button', x, y, w, h, onClick });
    const accentCol = tone || c.accent;
    const bg = active ? accentCol : c.bgSurface;
    ctx.save();
    rr(ctx, x, y + 3, w, h, 10);
    ctx.fillStyle = active ? darken(accentCol, 0.28) : darken(c.stroke, 0.14);
    ctx.fill();
    rr(ctx, x, y, w, h, 10);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.strokeStyle = active ? darken(accentCol, 0.2) : c.stroke;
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
    this._hitZones.push({ kind: 'slider', id, x, y: y - 14, w, h: 36 });
    ctx.save();
    ctx.font = font(c, 800, 11.5);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'bottom';
    ctx.fillText(label, x, y - 6);
    ctx.textAlign = 'right';
    ctx.fillStyle = darken(c.accent, 0.12);
    ctx.fillText(valueText, x + w, y - 6);

    rr(ctx, x, y, w, 10, 5);
    ctx.fillStyle = alpha(c.stroke, 0.45);
    ctx.fill();
    rr(ctx, x, y, Math.max(10, w * u), 10, 5);
    ctx.fillStyle = c.accent;
    ctx.fill();

    const kx = x + w * u;
    ctx.beginPath();
    ctx.arc(kx, y + 5, 10, 0, Math.PI * 2);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
  }

  _drawHeader(ctx, c, title, subtitle) {
    drawBackdrop(ctx, c, 'lab');
    drawFloor(ctx, c, BENCH_Y, { seams: true });

    ctx.save();
    rr(ctx, 16, 10, W - 32, 46, 12);
    ctx.fillStyle = alpha(c.bgSurface, 0.94);
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.55);
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.font = font(c, 900, 15.5, true);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(title, 28, 16);
    ctx.font = font(c, 600, 11.5);
    ctx.fillStyle = c.labelMuted;
    ctx.fillText(subtitle, 28, 36);
    ctx.restore();
  }

  draw(ctx, c) {
    if (!this._s) this.enter();
    this._hitZones = [];
    this._stRect = null;
    this._vtRect = null;

    if (this._s.scenarioMode === 'speed-legs') {
      this._drawSpeedLegs(ctx, c);
    } else {
      this._drawMotionGraphs(ctx, c);
    }

    if (this._s.burst) this._s.burst.draw(ctx);
  }

  _drawMotionGraphs(ctx, c) {
    const s = this._s;
    const { motionType, tSim, curveProbe } = s;
    const cur = motionStateAt(motionType, tSim);
    const slopeFocus = curveProbe === 'secant-tangent';
    const areaFocus = curveProbe === 'riemann-area';

    this._drawHeader(
      ctx, c,
      s.scenarioTitle || 'Motion Graphs: Highway Car, s-t Slope & v-t Area',
      'Slope of s-t equals velocity (v = Δs/Δt)  |  Shaded area under v-t equals distance (s = area)'
    );

    // TOP HALF: Illustrated Sunlit Highway Track (x=18..662, y=64..186)
    const tx = 18, ty = 64, tw = W - 36, th = 122;
    drawSunlitSky(ctx, c, tx, ty, tw, th, s.t);

    const trackX0 = tx + 44, trackX1 = tx + tw - 44;
    const mapTrackX = (distM) => lerp(trackX0, trackX1, clamp01(distM / 100));
    const carY = ty + th - 14;

    // Distance marker posts along road shoulder
    ctx.save();
    for (let dm = 0; dm <= 100; dm += 20) {
      const mx = mapTrackX(dm);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(mx - 1.5, ty + th - 58, 3, 14);
      ctx.font = font(c, 800, 10);
      ctx.fillStyle = '#f8fafc';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(`${dm}m`, mx, ty + th - 12);
    }

    // 1-second speed trail dots behind the car
    const maxSec = Math.floor(tSim);
    for (let sec = 0; sec <= maxSec; sec++) {
      const st = motionStateAt(motionType, sec);
      const dx = mapTrackX(st.s);
      const dy = carY - 14;
      ctx.beginPath();
      ctx.arc(dx, dy, 5, 0, Math.PI * 2);
      ctx.fillStyle = alpha('#f59e0b', 0.92);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
    ctx.restore();

    // Moving illustrated car
    const carX = mapTrackX(cur.s);
    drawCar(ctx, c, {
      x: carX,
      y: carY,
      length: 66,
      roll: cur.s * 0.45,
      tone: 1,
    });

    // Live floating telemetry pill above the car
    const pillX = clamp(carX, tx + 96, tx + tw - 96);
    pill(ctx, c, `t=${tSim.toFixed(1)}s  s=${Math.round(cur.s)}m  v=${cur.v.toFixed(0)}m/s`, pillX, ty + 24, {
      bg: alpha(c.bgSurface, 0.95),
      ink: c.label,
      size: 11.5,
      variant: 'outline',
      tone: c.accent,
    });

    // Motion mode badge top-left of highway
    const modeLabel = motionType === 'uniform'
      ? 'Uniform Speed (10 m/s)'
      : motionType === 'accelerating'
        ? 'Accelerating (+2 m/s^2)'
        : 'At Rest (0 m/s)';
    pill(ctx, c, modeLabel, tx + 104, ty + 24, {
      bg: motionType === 'rest' ? c.warning : c.accent,
      ink: motionType === 'rest' ? inkOn(c, c.warning) : '#ffffff',
      size: 11,
    });

    // BOTTOM HALF: Synchronized Side-by-Side s-t and v-t Graph Cards (y=194..394)
    this._drawStCard(ctx, c, 18, 194, 316, 198, motionType, tSim, cur, slopeFocus);
    this._drawVtCard(ctx, c, 346, 194, 316, 198, motionType, tSim, cur, areaFocus);

    // DEDICATED BOTTOM CONTROL TRAY (below BENCH_Y=404)
    // Row 1 (y=414..446): Motion Type toggle buttons
    const btnY = 414, btnH = 32;
    this._drawButton(ctx, c, 24, btnY, 198, btnH, 'Uniform Speed', motionType === 'uniform', () => {
      s.motionType = 'uniform';
      s.tSim = 4.0;
      s.playing = true;
      this._fireBurst(176, 290, c.accent);
      try { emitObservation(this, { control: 'curveProbe', value: s.curveProbe, source: 'learner' }); } catch {}
    });
    this._drawButton(ctx, c, 241, btnY, 198, btnH, 'Accelerating', motionType === 'accelerating', () => {
      s.motionType = 'accelerating';
      s.tSim = 4.0;
      s.playing = true;
      this._fireBurst(504, 290, c.good);
      try { emitObservation(this, { control: 'curveProbe', value: s.curveProbe, source: 'learner' }); } catch {}
    });
    this._drawButton(ctx, c, 458, btnY, 198, btnH, 'At Rest', motionType === 'rest', () => {
      s.motionType = 'rest';
      s.tSim = 4.0;
      s.playing = false;
      this._fireBurst(176, 290, c.warning);
      try { emitObservation(this, { control: 'curveProbe', value: s.curveProbe, source: 'learner' }); } catch {}
    });

    // Row 2 (y=462..502): Time Slider + Play/Pause button
    this._drawSlider(ctx, c, 'timeSim', 28, 480, 448, tSim / 10, 'Time t (drag or click graphs to scrub)', `${tSim.toFixed(1)} s`);
    this._drawButton(
      ctx, c, 498, 460, 158, 36,
      s.playing ? 'Pause Car' : 'Play Car',
      s.playing,
      () => {
        if (!s.playing && s.tSim >= 9.8) s.tSim = 0;
        s.playing = !s.playing;
      },
      s.playing ? c.good : c.accent
    );
  }

  _drawStCard(ctx, c, x, y, w, h, motionType, tSim, cur, highlight) {
    ctx.save();
    rr(ctx, x, y, w, h, 14);
    ctx.fillStyle = alpha(c.bgSurface, 0.97);
    ctx.fill();
    ctx.strokeStyle = highlight ? c.accent : c.stroke;
    ctx.lineWidth = highlight ? 2.8 : 2;
    ctx.stroke();

    ctx.font = font(c, 900, 12.5);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('Position-Time (s-t)', x + 14, y + 10);

    pill(ctx, c, `Slope = ${cur.v.toFixed(0)} m/s`, x + w - 12, y + 18, {
      align: 'right',
      bg: highlight ? c.accent : alpha(c.accent, 0.16),
      ink: highlight ? '#ffffff' : c.label,
      size: 10.5,
    });

    const px = x + 44, py = y + 38, pw = w - 60, ph = h - 70;
    this._stRect = { x: px, y: py, w: pw, h: ph };
    const mx = (tv) => px + (tv / 10) * pw;
    const my = (sv) => py + ph - (sv / 100) * ph;

    // Gridlines
    ctx.strokeStyle = alpha(c.stroke, 0.42);
    ctx.lineWidth = 1;
    for (const sv of [0, 50, 100]) {
      const gy = my(sv);
      ctx.beginPath(); ctx.moveTo(px, gy); ctx.lineTo(px + pw, gy); ctx.stroke();
      ctx.font = font(c, 700, 9.5);
      ctx.fillStyle = c.labelMuted;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${sv}`, px - 6, gy);
    }
    for (const tv of [0, 5, 10]) {
      const gx = mx(tv);
      ctx.beginPath(); ctx.moveTo(gx, py); ctx.lineTo(gx, py + ph); ctx.stroke();
      ctx.font = font(c, 700, 9.5);
      ctx.fillStyle = c.labelMuted;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(`${tv}s`, gx, py + ph + 4);
    }

    // Axes
    ctx.strokeStyle = c.label;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px, py + ph);
    ctx.lineTo(px + pw, py + ph);
    ctx.stroke();

    // Glowing slope triangle (v = Δs / Δt)
    if (motionType !== 'rest') {
      const t1 = motionType === 'uniform' ? 2 : clamp(tSim - 1.5, 1, 6.5);
      const t2 = t1 + 3;
      const s1 = motionStateAt(motionType, t1).s;
      const s2 = motionStateAt(motionType, t2).s;
      const x1 = mx(t1), y1 = my(s1), x2 = mx(t2), y2 = my(s2);

      ctx.fillStyle = alpha(c.warning, highlight ? 0.34 : 0.2);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y1);
      ctx.lineTo(x2, y2);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = c.warning;
      ctx.lineWidth = highlight ? 2.4 : 1.8;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.font = font(c, 800, 10);
      ctx.fillStyle = darken(c.warning, 0.25);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(`Δt=${(t2 - t1).toFixed(0)}s`, (x1 + x2) / 2, y1 + 3);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(`Δs=${Math.round(s2 - s1)}m`, x2 + 4, (y1 + y2) / 2);
    }

    // Full faint curve
    ctx.strokeStyle = alpha(c.accent, 0.35);
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    for (let i = 0; i <= 50; i++) {
      const tv = (i / 50) * 10;
      const sv = motionStateAt(motionType, tv).s;
      if (i === 0) ctx.moveTo(mx(tv), my(sv));
      else ctx.lineTo(mx(tv), my(sv));
    }
    ctx.stroke();

    // Active traced curve up to tSim
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 4;
    ctx.beginPath();
    const steps = Math.max(2, Math.round(tSim * 6));
    for (let i = 0; i <= steps; i++) {
      const tv = (i / steps) * tSim;
      const sv = motionStateAt(motionType, tv).s;
      if (i === 0) ctx.moveTo(mx(tv), my(sv));
      else ctx.lineTo(mx(tv), my(sv));
    }
    ctx.stroke();

    // Vertical time cursor & live dot
    const cx = mx(tSim), cy = my(cur.s);
    ctx.strokeStyle = alpha(c.accent, 0.45);
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 3]);
    ctx.beginPath(); ctx.moveTo(cx, py); ctx.lineTo(cx, py + ph); ctx.stroke();
    ctx.setLineDash([]);

    ctx.beginPath();
    ctx.arc(cx, cy, 6.5, 0, Math.PI * 2);
    ctx.fillStyle = c.accent;
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    ctx.font = font(c, 700, 10);
    ctx.fillStyle = c.labelMuted;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(motionType === 'rest' ? 'Flat line -> Slope = 0 (At Rest)' : 'v = Δs / Δt (slope of s-t)', x + w / 2, y + h - 4);
    ctx.restore();
  }

  _drawVtCard(ctx, c, x, y, w, h, motionType, tSim, cur, highlight) {
    ctx.save();
    rr(ctx, x, y, w, h, 14);
    ctx.fillStyle = alpha(c.bgSurface, 0.97);
    ctx.fill();
    ctx.strokeStyle = highlight ? c.good : c.stroke;
    ctx.lineWidth = highlight ? 2.8 : 2;
    ctx.stroke();

    ctx.font = font(c, 900, 12.5);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('Velocity-Time (v-t)', x + 14, y + 10);

    const distMoved = motionType === 'rest' ? 0 : cur.s;
    pill(ctx, c, `Area = ${Math.round(distMoved)} m`, x + w - 12, y + 18, {
      align: 'right',
      bg: highlight ? c.good : alpha(c.good, 0.18),
      ink: highlight ? '#ffffff' : c.label,
      size: 10.5,
    });

    const px = x + 44, py = y + 38, pw = w - 60, ph = h - 70;
    this._vtRect = { x: px, y: py, w: pw, h: ph };
    const mx = (tv) => px + (tv / 10) * pw;
    const my = (vv) => py + ph - (vv / 20) * ph;

    // Gridlines
    ctx.strokeStyle = alpha(c.stroke, 0.42);
    ctx.lineWidth = 1;
    for (const vv of [0, 10, 20]) {
      const gy = my(vv);
      ctx.beginPath(); ctx.moveTo(px, gy); ctx.lineTo(px + pw, gy); ctx.stroke();
      ctx.font = font(c, 700, 9.5);
      ctx.fillStyle = c.labelMuted;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${vv}`, px - 6, gy);
    }
    for (const tv of [0, 5, 10]) {
      const gx = mx(tv);
      ctx.beginPath(); ctx.moveTo(gx, py); ctx.lineTo(gx, py + ph); ctx.stroke();
      ctx.font = font(c, 700, 9.5);
      ctx.fillStyle = c.labelMuted;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(`${tv}s`, gx, py + ph + 4);
    }

    // Shaded area under v-t from 0 to tSim
    if (tSim > 0.05 && motionType !== 'rest') {
      const v0 = motionStateAt(motionType, 0).v;
      ctx.beginPath();
      ctx.moveTo(mx(0), my(0));
      ctx.lineTo(mx(0), my(v0));
      ctx.lineTo(mx(tSim), my(cur.v));
      ctx.lineTo(mx(tSim), my(0));
      ctx.closePath();
      ctx.fillStyle = alpha(c.good, highlight ? 0.34 : 0.22);
      ctx.fill();
    }

    // Axes
    ctx.strokeStyle = c.label;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px, py + ph);
    ctx.lineTo(px + pw, py + ph);
    ctx.stroke();

    // Full faint v-t line
    const vStart = motionStateAt(motionType, 0).v;
    const vEnd = motionStateAt(motionType, 10).v;
    ctx.strokeStyle = alpha(c.good, 0.35);
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(mx(0), my(vStart));
    ctx.lineTo(mx(10), my(vEnd));
    ctx.stroke();

    // Active traced v-t line up to tSim
    ctx.strokeStyle = c.good;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(mx(0), my(vStart));
    ctx.lineTo(mx(tSim), my(cur.v));
    ctx.stroke();

    // Vertical cursor & live dot
    const cx = mx(tSim), cy = my(cur.v);
    ctx.strokeStyle = alpha(c.good, 0.45);
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 3]);
    ctx.beginPath(); ctx.moveTo(cx, py); ctx.lineTo(cx, py + ph); ctx.stroke();
    ctx.setLineDash([]);

    ctx.beginPath();
    ctx.arc(cx, cy, 6.5, 0, Math.PI * 2);
    ctx.fillStyle = c.good;
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    ctx.font = font(c, 700, 10);
    ctx.fillStyle = c.labelMuted;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(
      motionType === 'rest'
        ? 'Zero velocity -> Area = 0 m'
        : 'Shaded area under v-t = distance s',
      x + w / 2,
      y + h - 4
    );
    ctx.restore();
  }

  _drawSpeedLegs(ctx, c) {
    const s = this._s;
    const tH = clamp(s.tripT, 0, 3);
    // Leg 1: 0..2 h at 30 km/h -> 0..60 km; Leg 2: 2..3 h at 60 km/h -> 60..120 km
    const inLeg1 = tH <= 2.0;
    const distKm = inLeg1 ? tH * 30 : 60 + (tH - 2.0) * 60;
    const curSpeed = inLeg1 ? 30 : 60;

    this._drawHeader(
      ctx, c,
      s.scenarioTitle || 'Two-Leg Highway Journey: Average Speed vs Midpoint Trap',
      'Equal 60 km legs, UNEQUAL times (2 h slow vs 1 h fast) -> True average speed is 40 km/h, not 45 km/h!'
    );

    // TOP HALF: Illustrated Two-Leg Sunlit Highway Track (x=18..662, y=64..186)
    const tx = 18, ty = 64, tw = W - 36, th = 122;
    drawSunlitSky(ctx, c, tx, ty, tw, th, s.t);

    const x0 = tx + 44, x1 = tx + tw - 44, xMid = (x0 + x1) / 2;
    const mapX = (km) => lerp(x0, x1, clamp01(km / 120));
    const carY = ty + th - 14;

    // Leg 1 and Leg 2 overhead highway sign badges
    pill(ctx, c, 'Leg 1: 60 km @ 30 km/h (2 h)', (x0 + xMid) / 2, ty + 24, {
      bg: inLeg1 ? c.accent : alpha(c.bgSurface, 0.92),
      ink: inLeg1 ? '#ffffff' : c.label,
      size: 11,
    });
    pill(ctx, c, 'Leg 2: 60 km @ 60 km/h (1 h)', (xMid + x1) / 2, ty + 24, {
      bg: !inLeg1 ? c.warning : alpha(c.bgSurface, 0.92),
      ink: !inLeg1 ? inkOn(c, c.warning) : c.label,
      size: 11,
    });

    // Midpoint milestone post at 60 km
    ctx.save();
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(xMid - 2, ty + th - 64, 4, 22);
    rr(ctx, xMid - 24, ty + th - 76, 48, 16, 4);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.strokeStyle = c.stroke;
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.font = font(c, 800, 9.5);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('60 km', xMid, ty + th - 68);

    // Start & Finish labels
    ctx.font = font(c, 800, 10);
    ctx.fillStyle = '#f8fafc';
    ctx.fillText('0 km', x0, ty + th - 6);
    ctx.fillText('60 km', xMid, ty + th - 6);
    ctx.fillText('120 km', x1, ty + th - 6);
    ctx.restore();

    // Animated car driving both legs
    const carX = mapX(distKm);
    drawCar(ctx, c, {
      x: carX,
      y: carY,
      length: 66,
      roll: distKm * 0.55,
      tone: inLeg1 ? 1 : 2,
    });

    // Live clock & distance bar right under the road (y=194..228)
    const barX = 18, barY = 194, barW = W - 36, barH = 34;
    ctx.save();
    rr(ctx, barX, barY, barW, barH, 10);
    ctx.fillStyle = alpha(c.bgSurface, 0.96);
    ctx.fill();
    ctx.strokeStyle = c.stroke;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Split time bar inside: 2/3 width = Leg 1 (2 h), 1/3 width = Leg 2 (1 h)
    const tbX = barX + 148, tbY = barY + 8, tbW = barW - 300, tbH = 18;
    const splitW = tbW * (2 / 3);
    rr(ctx, tbX, tbY, splitW - 2, tbH, 6);
    ctx.fillStyle = alpha(c.accent, 0.25);
    ctx.fill();
    rr(ctx, tbX + splitW + 2, tbY, tbW - splitW - 2, tbH, 6);
    ctx.fillStyle = alpha(c.warning, 0.25);
    ctx.fill();

    // Filled progress
    const fillW = tbW * (tH / 3);
    if (fillW > 2) {
      rr(ctx, tbX, tbY, Math.min(fillW, splitW - 2), tbH, 6);
      ctx.fillStyle = c.accent;
      ctx.fill();
      if (fillW > splitW + 2) {
        rr(ctx, tbX + splitW + 2, tbY, fillW - splitW - 2, tbH, 6);
        ctx.fillStyle = c.warning;
        ctx.fill();
      }
    }

    ctx.font = font(c, 800, 11.5);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`Clock: ${tH.toFixed(1)} / 3.0 h`, barX + 12, barY + barH / 2);
    ctx.textAlign = 'right';
    ctx.fillText(`Dist: ${Math.round(distKm)} / 120 km`, barX + barW - 12, barY + barH / 2);

    ctx.font = font(c, 800, 9.5);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.fillText('2 h @ 30 km/h (2x time!)', tbX + splitW / 2, tbY + tbH / 2);
    ctx.fillStyle = c.label;
    ctx.fillText('1 h @ 60', tbX + splitW + (tbW - splitW) / 2, tbY + tbH / 2);
    ctx.restore();

    // BOTTOM LEFT: Speed-Time Area Blocks (x=18..356, y=236..394)
    const gx = 18, gy = 236, gw = 338, gh = 158;
    ctx.save();
    rr(ctx, gx, gy, gw, gh, 14);
    ctx.fillStyle = alpha(c.bgSurface, 0.97);
    ctx.fill();
    ctx.strokeStyle = c.stroke;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.font = font(c, 900, 12);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('Speed-Time Blocks (Area = 60 km each)', gx + 14, gy + 10);

    const px = gx + 46, py = gy + 34, pw = gw - 62, ph = gh - 58;
    const mx = (thv) => px + (thv / 3) * pw;
    const my = (v) => py + ph - (v / 70) * ph;

    // Leg 1 block (0..2 h, 30 km/h)
    ctx.fillStyle = alpha(c.accent, 0.28);
    ctx.fillRect(mx(0), my(30), mx(2) - mx(0), my(0) - my(30));
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 2.4;
    ctx.strokeRect(mx(0), my(30), mx(2) - mx(0), my(0) - my(30));

    // Leg 2 block (2..3 h, 60 km/h)
    ctx.fillStyle = alpha(c.warning, 0.28);
    ctx.fillRect(mx(2), my(60), mx(3) - mx(2), my(0) - my(60));
    ctx.strokeStyle = c.warning;
    ctx.lineWidth = 2.4;
    ctx.strokeRect(mx(2), my(60), mx(3) - mx(2), my(0) - my(60));

    // Naive midpoint line (45 km/h) vs True Avg line (40 km/h)
    ctx.setLineDash([5, 4]);
    ctx.strokeStyle = c.bad;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(mx(0), my(45)); ctx.lineTo(mx(3), my(45)); ctx.stroke();

    ctx.strokeStyle = c.good;
    ctx.lineWidth = 2.8;
    ctx.beginPath(); ctx.moveTo(mx(0), my(40)); ctx.lineTo(mx(3), my(40)); ctx.stroke();
    ctx.setLineDash([]);

    // Current time cursor
    const cx = mx(tH);
    ctx.strokeStyle = c.label;
    ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(cx, py); ctx.lineTo(cx, py + ph); ctx.stroke();

    // Axes & labels
    ctx.strokeStyle = c.label;
    ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px, py + ph); ctx.lineTo(px + pw, py + ph); ctx.stroke();

    ctx.font = font(c, 700, 9.5);
    ctx.fillStyle = c.labelMuted;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (const v of [0, 30, 40, 60]) {
      ctx.fillText(`${v}`, px - 6, my(v));
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    for (const tv of [0, 1, 2, 3]) {
      ctx.fillText(`${tv}h`, mx(tv), py + ph + 4);
    }

    ctx.font = font(c, 800, 10.5);
    ctx.fillStyle = darken(c.accent, 0.2);
    ctx.textBaseline = 'middle';
    ctx.fillText('60 km', mx(1), my(15));
    ctx.fillStyle = darken(c.warning, 0.3);
    ctx.fillText('60 km', mx(2.5), my(30));
    ctx.restore();

    // BOTTOM RIGHT: Bold Comparison Card (x=366..662, y=236..394)
    const rx = 366, ry = 236, rw = 296, rh = 158;
    ctx.save();
    rr(ctx, rx, ry, rw, rh, 14);
    ctx.fillStyle = alpha(c.bgSurface, 0.98);
    ctx.fill();
    ctx.strokeStyle = c.good;
    ctx.lineWidth = 2.4;
    ctx.stroke();

    // True Average Speed box (green)
    rr(ctx, rx + 12, ry + 12, rw - 24, 62, 10);
    ctx.fillStyle = alpha(c.good, 0.16);
    ctx.fill();
    ctx.strokeStyle = c.good;
    ctx.lineWidth = 1.8;
    ctx.stroke();

    ctx.font = font(c, 800, 11);
    ctx.fillStyle = darken(c.good, 0.25);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('TRUE AVERAGE SPEED (Total d / Total t)', rx + 22, ry + 19);
    ctx.font = font(c, 900, 17, true);
    ctx.fillStyle = c.good;
    ctx.fillText('120 km / 3 h = 40 km/h', rx + 22, ry + 40);

    // Naive Midpoint Trap box (red/bad)
    rr(ctx, rx + 12, ry + 82, rw - 24, 42, 10);
    ctx.fillStyle = alpha(c.bad, 0.12);
    ctx.fill();
    ctx.strokeStyle = alpha(c.bad, 0.65);
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.font = font(c, 800, 11);
    ctx.fillStyle = c.bad;
    ctx.fillText('TRAP: Naive midpoint (30 + 60) / 2 = 45 km/h', rx + 22, ry + 90);
    ctx.font = font(c, 600, 10);
    ctx.fillStyle = c.labelMuted;
    ctx.fillText('Wrong! Only works if BOTH legs took equal time.', rx + 22, ry + 106);

    ctx.font = font(c, 800, 10.5);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'center';
    ctx.fillText('Car spends 2x more time at 30 km/h (2 h vs 1 h)!', rx + rw / 2, ry + 135);
    ctx.restore();

    // DEDICATED BOTTOM CONTROL TRAY (below BENCH_Y=404)
    this._drawSlider(ctx, c, 'tripTime', 28, 466, 368, tH / 3, 'Journey Time (drag to scrub car)', `${tH.toFixed(1)} h (${curSpeed} km/h)`);
    this._drawButton(
      ctx, c, 416, 446, 124, 38,
      s.tripPlaying ? 'Pause' : 'Drive',
      s.tripPlaying,
      () => {
        if (!s.tripPlaying && s.tripT >= 2.95) s.tripT = 0;
        s.tripPlaying = !s.tripPlaying;
      },
      s.tripPlaying ? c.good : c.accent
    );
    this._drawButton(
      ctx, c, 550, 446, 106, 38,
      'Restart',
      false,
      () => {
        s.tripT = 0;
        s.tripPlaying = true;
        s.celebratedLegs = false;
      }
    );
  }
}

export default FuncPlotBench;
