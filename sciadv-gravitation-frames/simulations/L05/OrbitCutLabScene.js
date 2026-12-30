// OrbitCutLabScene.js - Compact 680x340 companion lab scene for L05 socratic episode
// (Why the Moon doesn't fall). Deep-space starfield, Sun-Earth and Earth-Moon orbits,
// gravity cut test, 90-degree tangent vs radial outward ray, and constant-speed strobe dots.
import { SimScene } from 'simulations/base/kit/SimScene.js';
import { alpha, clamp01, font } from 'simulations/base/kit/SimLook.js';
import { dur, reducedMotion } from 'simulations/base/kit/SimAnim.js';
import {
  orbitPoint, tangentFlyOff, drawRightAngle,
  drawSpaceBackdrop, drawSun, drawEarthGlobe, drawMoon,
} from '../shared/FramesSpace.js';
import { drawArrow, drawBadgePill, placeArrowLabels, arrowCol } from '../shared/FramesArrows.js';

const W = 680;
const H = 340;
const FRAME = { x: 8, y: 8, w: W - 16, h: H - 16 };
const TAU = Math.PI * 2;

const CX = 248;
const CY = 192;
const R0 = 86;
const CUT_ANG = 0.55;
const PRE_ARC = 0.95;
const PRE_DUR = 0.68;
const FLY_DUR = 0.94;
const TOTAL_DUR = PRE_DUR + FLY_DUR;
const FLY_SPEED = 120;

const one = (idx) => [{ idx, dwellMs: null }];

const OBS_COMMON = {
  'Gravity on': 'While gravity stays on, inward pull bends the orbit into a closed circle at 90 deg to motion.',
  'Cut gravity': 'The moment gravity switches off, Earth flies straight along the tangent — 90 deg from the outward radial line.',
  'Strobe dots': 'Equal-time snapshots after the cut stay evenly spaced along the straight tangent at constant speed.',
};

export class OrbitCutLabScene extends SimScene {
  static WIDTH = W;
  static HEIGHT = H;
  static CONTINUOUS = false;
  static CONTROLS_IN_SIGHT = true;
  static SETTING = 'none';
  static IRIS = false;
  static BEAT_STEP_MAP = [one(0), one(1), one(2), one(3)];
  static ARIA_LABEL = 'Deep-space orbital view showing Earth circling the Sun, cutting gravity to watch straight tangential motion at 90 degrees to the outward line, and equal-time strobe dots proving constant speed.';
  static CONTROLS = [
    {
      id: 'test',
      type: 'segmented',
      label: 'Test',
      options: ['Gravity on', 'Cut gravity', 'Strobe dots'],
      value: 'Gravity on',
    },
  ];

  static EPISODE_STATES = {
    'setup-orbit': {
      beat: 0,
      params: { test: 'Gravity on' },
      interactiveControls: [],
      ariaLabel: { en: 'Earth circles the Sun along a round path with gravitational pull switched on.' },
    },
    'observe-cut-lab': {
      beat: 1,
      params: { test: 'Gravity on' },
      interactiveControls: ['test'],
      ariaLabel: { en: 'Earth orbits the Sun. Choose Cut gravity or tap Earth to switch off the Sun pull and watch where Earth goes.' },
      observations: { test: { ...OBS_COMMON } },
    },
    'summary-cut': {
      beat: 1,
      params: { test: 'Cut gravity' },
      interactiveControls: [],
      ariaLabel: { en: 'After gravity switches off, Earth travels straight along the tangent at constant velocity.' },
    },
    'summary-orbit-on': {
      beat: 0,
      params: { test: 'Gravity on' },
      interactiveControls: [],
      ariaLabel: { en: 'With gravity on, Earth moves sideways along the tangent while the Sun continuously pulls it inward at 90 degrees.' },
    },
    'coach-outward-lab': {
      beat: 1,
      params: { test: 'Gravity on' },
      interactiveControls: ['test'],
      ariaLabel: { en: 'Compare the outward radial line with Earth path when gravity cuts off. Choose Cut gravity to test.' },
      observations: {
        test: {
          ...OBS_COMMON,
          'Cut gravity': 'Nothing pushes Earth along the outward radial line; Earth flies sideways along the tangent at 90 degrees.',
        },
      },
    },
    'coach-curve-lab': {
      beat: 1,
      params: { test: 'Gravity on' },
      interactiveControls: ['test'],
      ariaLabel: { en: 'Compare the dashed circle with the path after cutting gravity. Choose Cut gravity to see if any curve remains.' },
      observations: {
        test: {
          ...OBS_COMMON,
          'Cut gravity': 'The moment the inward pull ends, bending stops right away and Earth follows a ruler-straight tangent line.',
        },
      },
    },
    'coach-inertia-lab': {
      beat: 2,
      params: { test: 'Cut gravity' },
      interactiveControls: ['test'],
      ariaLabel: { en: 'Test whether Earth slows down after gravity stops. Choose Strobe dots to compare equal-time spacing.' },
      observations: {
        test: {
          ...OBS_COMMON,
          'Strobe dots': 'Every second covers the same distance along the tangent — without friction or backward pull, speed stays steady.',
        },
      },
    },
    'setup-moon-transfer': {
      beat: 3,
      params: { test: 'Gravity on' },
      interactiveControls: [],
      ariaLabel: { en: 'The Moon orbits Earth counterclockwise; right now it sits directly east of Earth and is heading north.' },
    },
    'coach-moon-lab': {
      beat: 3,
      params: { test: 'Gravity on' },
      interactiveControls: ['test'],
      ariaLabel: { en: 'Test what happens to the Moon when Earth gravity switches off east of Earth. Choose Cut gravity.' },
      observations: {
        test: {
          'Gravity on': 'East of Earth, the Moon heads north while Earth pulls it straight west.',
          'Cut gravity': 'With Earth gravity off, the Moon keeps flying straight north along the tangent, at 90 degrees to east.',
          'Strobe dots': 'Equal-time snapshots show the Moon flying straight north at constant speed with zero slowing.',
        },
      },
    },
  };

  constructor(container, config) {
    super(container, config);
    this._test = 'Gravity on';
    this._stateId = 'setup-orbit';
    this._animT = TOTAL_DUR;
    this._orbitT = 0;
  }

  _scheduleOrbit(continuousOrbit) {
    if (reducedMotion() || dur(TOTAL_DUR) <= 0) return;
    this.animateFor?.(continuousOrbit ? 22000 : Math.round((TOTAL_DUR + 0.3) * 1000));
  }

  enter(stage) {
    this._stateId = stage === 0
      ? 'setup-orbit'
      : stage === 2
        ? 'coach-inertia-lab'
        : stage === 3
          ? 'setup-moon-transfer'
          : 'observe-cut-lab';
    if (stage === 2) this._test = 'Strobe dots';
    else if (stage === 1 && !this._episodeInteractiveControls) this._test = 'Cut gravity';
    else this._test = 'Gravity on';
    const calm = reducedMotion() || dur(TOTAL_DUR) <= 0;
    this._animT = calm ? TOTAL_DUR : 0;
    this._orbitT = 0;
    this._scheduleOrbit(this._test === 'Gravity on');
  }

  applyEpisodeStateCustom(stateId) {
    this._stateId = stateId;
    const calm = reducedMotion() || dur(TOTAL_DUR) <= 0;
    const settled = stateId.startsWith('summary-') || calm;
    this._animT = settled ? TOTAL_DUR : 0;
    this._orbitT = 0;
    this._scheduleOrbit(this._test === 'Gravity on' && !settled);
  }

  getControlValue(id) {
    return id === 'test' ? this._test : super.getControlValue(id);
  }

  onControlChange(id, v) {
    if (id !== 'test' || !this._guard('test')) return;
    this._test = String(v);
    const calm = reducedMotion() || dur(TOTAL_DUR) <= 0;
    this._animT = calm ? TOTAL_DUR : 0;
    this._orbitT = 0;
    this._scheduleOrbit(this._test === 'Gravity on');
    this.requestUiUpdate?.();
  }

  pointerDown(p) {
    if (!p || !this._guard('test')) return false;
    if (p.x < 10 || p.x > W - 10 || p.y < 10 || p.y > H - 10) return false;
    const next = this._stateId === 'coach-inertia-lab'
      ? (this._test === 'Strobe dots' ? 'Cut gravity' : 'Strobe dots')
      : (this._test === 'Cut gravity' ? 'Gravity on' : 'Cut gravity');
    this._test = next;
    const calm = reducedMotion() || dur(TOTAL_DUR) <= 0;
    this._animT = calm ? TOTAL_DUR : 0;
    this._orbitT = 0;
    this.recordObservation('test', next);
    this._scheduleOrbit(this._test === 'Gravity on');
    this.requestUiUpdate?.();
    return true;
  }

  update(d) {
    if (this._animT < TOTAL_DUR) {
      this._animT = Math.min(TOTAL_DUR, this._animT + d);
    }
    if (!reducedMotion() && dur(TOTAL_DUR) > 0 && this._test === 'Gravity on') {
      this._orbitT += d;
    }
  }

  busy() {
    return this._animT < TOTAL_DUR;
  }

  draw(ctx, c) {
    const isMoonScene = this.stage === 3 || this._stateId === 'setup-moon-transfer' || this._stateId === 'coach-moon-lab';
    drawSpaceBackdrop(ctx, c, { x: 0, y: 0, w: W, h: H, stars: 52, seed: isMoonScene ? 77 : 42 });

    if (isMoonScene) {
      this._drawMoonScene(ctx, c);
      return;
    }

    const isSetup = this._stateId === 'setup-orbit' && this._test === 'Gravity on';
    const isOrbitSummary = this._stateId === 'summary-orbit-on' && this._test === 'Gravity on';
    const cx = isSetup || isOrbitSummary ? 340 : CX;
    const cy = isSetup || isOrbitSummary ? 182 : CY;
    const r0 = isSetup || isOrbitSummary ? 88 : R0;

    // Dashed circular orbit track
    ctx.save();
    ctx.setLineDash([7, 6]);
    ctx.strokeStyle = alpha(c.glass, 0.55);
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(cx, cy, r0, 0, TAU);
    ctx.stroke();
    ctx.restore();

    drawSun(ctx, c, { cx, cy, r: 24, rays: 10 });
    const sunRect = drawBadgePill(ctx, c, 'Sun', cx, cy + 44, { bg: c.bgSurface, rim: c.gold, size: 19, frame: FRAME });

    const calm = reducedMotion() || dur(TOTAL_DUR) <= 0;
    if (isSetup) {
      const ang = calm ? -0.9 : (-0.35 - this._orbitT * 0.65);
      // Subtle trailing orbital wake showing counterclockwise motion
      ctx.save();
      ctx.strokeStyle = alpha(c.s1, 0.5);
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(cx, cy, r0, ang, ang + 0.55);
      ctx.stroke();
      ctx.restore();
      const ep = orbitPoint(cx, cy, r0, ang);
      drawEarthGlobe(ctx, c, { cx: ep.x, cy: ep.y, r: 14 });
      const lx = ep.x + Math.cos(ang) * 48;
      const ly = ep.y + Math.sin(ang) * 34;
      const topRect = drawBadgePill(ctx, c, "Sun's pull: ON", W / 2, 26, { bg: c.bgSurface, rim: c.stroke, size: 20, frame: FRAME });
      drawBadgePill(ctx, c, 'Earth', lx, ly, {
        bg: c.bgSurface, rim: c.s1, size: 19, frame: FRAME, avoid: [sunRect, topRect].filter(Boolean),
      });
      return;
    }

    const isStrobe = this._test === 'Strobe dots';
    const isCut = this._test === 'Cut gravity' || isStrobe;

    if (!isCut) {
      const ang = calm || isOrbitSummary ? CUT_ANG : (CUT_ANG + 0.95 - this._orbitT * 0.65);
      ctx.save();
      ctx.strokeStyle = alpha(c.s1, 0.45);
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(cx, cy, r0, ang, ang + 0.5);
      ctx.stroke();
      ctx.restore();
      const ep = orbitPoint(cx, cy, r0, ang);
      const inX = -Math.cos(ang), inY = -Math.sin(ang);
      const vx = Math.sin(ang), vy = -Math.cos(ang);

      drawEarthGlobe(ctx, c, { cx: ep.x, cy: ep.y, r: 14 });
      drawRightAngle(ctx, c, ep.x, ep.y, { x: inX, y: inY }, { x: vx, y: vy }, c.gold, 12);
      const pa = drawArrow(ctx, c, {
        x: ep.x + inX * 16, y: ep.y + inY * 16,
        angle: Math.atan2(inY, inX), length: 46, kind: 'gravity', width: 9, dot: false,
      });
      const va = drawArrow(ctx, c, {
        x: ep.x + vx * 16, y: ep.y + vy * 16,
        angle: Math.atan2(vy, vx), length: 50, kind: 'velocity', width: 9, dot: false,
      });

      const avoid = [
        { x0: 140, y0: 4, w: 400, h: 46 },
        { x0: cx - 36, y0: cy - 36, w: 72, h: 106 },
        { x0: ep.x - 20, y0: ep.y - 20, w: 40, h: 40 },
        { x0: Math.min(ep.x + inX * 16, pa.tip.x) - 8, y0: Math.min(ep.y + inY * 16, pa.tip.y) - 8, w: Math.abs(pa.tip.x - (ep.x + inX * 16)) + 16, h: Math.abs(pa.tip.y - (ep.y + inY * 16)) + 16 },
        { x0: Math.min(ep.x + vx * 16, va.tip.x) - 8, y0: Math.min(ep.y + vy * 16, va.tip.y) - 8, w: Math.abs(va.tip.x - (ep.x + vx * 16)) + 16, h: Math.abs(va.tip.y - (ep.y + vy * 16)) + 16 },
      ];
      const placed = placeArrowLabels(ctx, c, [
        {
          text: 'Inward pull',
          bg: c.bgSurface,
          size: 18,
          anchors: [
            [ep.x + 12, ep.y + 38],
            [cx - 88, cy - 10],
            [ep.x - 90, ep.y + 30],
          ],
        },
        {
          text: 'Velocity',
          bg: c.bgSurface,
          size: 18,
          anchors: [
            [va.tip.x + 48, va.tip.y - 4],
            [va.tip.x + 10, va.tip.y - 26],
            [ep.x + 68, ep.y - 24],
          ],
        },
      ], { frame: FRAME, gap: 10, pad: 4, avoid });
      for (let i = 0; i < placed.length; i++) {
        const b = placed[i];
        const rim = i === 0 ? arrowCol(c, 'gravity') : arrowCol(c, 'velocity');
        drawBadgePill(ctx, c, b.text, b.cx, b.cy, { bg: b.bg, rim, size: 18, frame: FRAME });
      }
      drawBadgePill(ctx, c, "Sun's pull: ON (90 deg)", W / 2, 26, { bg: c.bgSurface, rim: c.s3, size: 20, frame: FRAME });
      if (this._guard('test')) {
        drawBadgePill(ctx, c, 'Tap Earth to test', W / 2, H - 18, { bg: c.bgSurface, rim: c.accent, size: 16, frame: FRAME });
      }
      return;
    }

    const t = this._animT;
    const preCut = !isStrobe && t < PRE_DUR;
    const cutPt = orbitPoint(cx, cy, r0, CUT_ANG);
    const rx = Math.cos(CUT_ANG), ry = Math.sin(CUT_ANG);
    const tx = Math.sin(CUT_ANG), ty = -Math.cos(CUT_ANG);

    if (preCut) {
      const pu = clamp01(t / PRE_DUR);
      const ang = CUT_ANG + (1 - pu) * PRE_ARC;
      const ep = orbitPoint(cx, cy, r0, ang);
      const inX = -Math.cos(ang), inY = -Math.sin(ang);
      const vx = Math.sin(ang), vy = -Math.cos(ang);
      const gravFade = clamp01((PRE_DUR - t) / 0.12);
      const bannerFade = clamp01((PRE_DUR - t) / 0.1);
      drawEarthGlobe(ctx, c, { cx: ep.x, cy: ep.y, r: 14 });
      if (gravFade > 0.02) {
        drawArrow(ctx, c, {
          x: ep.x + inX * 16, y: ep.y + inY * 16,
          angle: Math.atan2(inY, inX), length: 42, kind: 'gravity', width: 9, dot: false, alpha: gravFade,
        });
      }
      drawArrow(ctx, c, {
        x: ep.x + vx * 16, y: ep.y + vy * 16,
        angle: Math.atan2(vy, vx), length: 50, kind: 'velocity', width: 9, dot: false,
      });
      drawBadgePill(ctx, c, 'Orbiting before cut...', W / 2, 26, {
        bg: c.bgSurface, rim: c.stroke, size: 20, alpha: bannerFade, frame: FRAME,
      });
      return;
    }

    const strobeU = calm ? 1 : clamp01(t / (FLY_DUR * 1.15));
    const dtCut = isStrobe ? FLY_DUR * strobeU : Math.max(0, t - PRE_DUR);
    const fly = tangentFlyOff(cx, cy, r0, CUT_ANG, FLY_SPEED, dtCut, true);
    const cutEase = isStrobe ? 1 : clamp01(dtCut / 0.25);

    ctx.save();
    ctx.setLineDash([8, 6]);
    ctx.strokeStyle = alpha(c.bad, 0.78 * cutEase);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cutPt.x, cutPt.y);
    ctx.lineTo(cutPt.x + rx * 116 * cutEase, cutPt.y + ry * 116 * cutEase);
    ctx.stroke();
    ctx.restore();
    const outRect = drawBadgePill(ctx, c, 'Outward line', cutPt.x + rx * 116 + 48, cutPt.y + ry * 116 - 4, {
      bg: c.bgSurface, rim: c.bad, size: 18, alpha: 0.92 * cutEase, frame: FRAME,
    });

    ctx.save();
    ctx.strokeStyle = arrowCol(c, 'velocity');
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cutPt.x, cutPt.y);
    ctx.lineTo(fly.x, fly.y);
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.globalAlpha *= cutEase;
    drawRightAngle(ctx, c, cutPt.x, cutPt.y, { x: rx, y: ry }, { x: tx, y: ty }, c.gold, 15);
    ctx.restore();
    const degRect = drawBadgePill(ctx, c, '90 deg', cutPt.x + 50, cutPt.y + 4, {
      bg: c.bgSurface, rim: c.gold, size: 17, alpha: cutEase, frame: FRAME,
    });

    if (isStrobe) {
      for (let i = 0; i <= 3; i++) {
        const markT = (FLY_DUR * i) / 3;
        if (dtCut + 0.001 < markT) continue;
        const pop = calm ? 1 : clamp01((dtCut - markT) / 0.14);
        const sPos = tangentFlyOff(cx, cy, r0, CUT_ANG, FLY_SPEED, markT, true);
        if (pop < 0.99) {
          ctx.save();
          ctx.strokeStyle = alpha(c.gold, (1 - pop) * 0.85);
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(sPos.x, sPos.y, 11 + pop * 12, 0, TAU);
          ctx.stroke();
          ctx.restore();
        }
        ctx.save();
        ctx.globalAlpha *= (i === 3 ? 1 : 0.56) * pop;
        drawEarthGlobe(ctx, c, { cx: sPos.x, cy: sPos.y, r: 10 });
        ctx.restore();
        if (i < 3) {
          drawArrow(ctx, c, {
            x: sPos.x + tx * 12, y: sPos.y + ty * 12,
            angle: fly.angle, length: 24, kind: 'velocity', width: 6, dot: false, alpha: 0.78 * pop,
          });
        }
      }
      if (strobeU < 0.99) {
        drawEarthGlobe(ctx, c, { cx: fly.x, cy: fly.y, r: 13 });
      }
      drawBadgePill(ctx, c, 'Equal gaps', 506, 174, {
        bg: c.bgSurface, rim: arrowCol(c, 'velocity'), size: 18, alpha: clamp01(strobeU * 1.4), frame: FRAME,
      });
      drawBadgePill(ctx, c, 'Strobe check: steady speed', W / 2, 26, { bg: c.bgSurface, rim: c.s3, size: 20, frame: FRAME });
    } else {
      const tanAlpha = clamp01((dtCut - 0.1) / 0.22);
      drawEarthGlobe(ctx, c, { cx: fly.x, cy: fly.y, r: 14 });
      drawArrow(ctx, c, {
        x: fly.x + tx * 16, y: fly.y + ty * 16,
        angle: fly.angle, length: 50, kind: 'velocity', width: 9, dot: false,
      });
      const avoid = [degRect, outRect].filter(Boolean);
      drawBadgePill(ctx, c, 'Tangent path', fly.x + 76, fly.y - 22, {
        bg: c.bgSurface, rim: arrowCol(c, 'velocity'), size: 18, alpha: tanAlpha, frame: FRAME, avoid,
      });
      drawBadgePill(ctx, c, "Sun's pull: OFF — straight tangent", W / 2, 26, {
        bg: c.bgSurface, rim: arrowCol(c, 'velocity'), size: 20, alpha: cutEase, frame: FRAME,
      });
    }

    if (this._guard('test')) {
      drawBadgePill(ctx, c, 'Tap Earth to test', W / 2, H - 18, { bg: c.bgSurface, rim: c.accent, size: 16, frame: FRAME });
    }
    void font;
  }

  _drawMoonScene(ctx, c) {
    const cx = 292;
    const cy = 200;
    const r0 = 90;

    ctx.save();
    ctx.setLineDash([7, 6]);
    ctx.strokeStyle = alpha(c.glass, 0.55);
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(cx, cy, r0, 0, TAU);
    ctx.stroke();
    ctx.restore();

    drawEarthGlobe(ctx, c, { cx, cy, r: 28 });
    drawBadgePill(ctx, c, 'Earth', cx, cy + 48, { bg: c.bgSurface, rim: c.s1, size: 19, frame: FRAME });

    const calm = reducedMotion() || dur(TOTAL_DUR) <= 0;
    const cutPt = { x: cx + r0, y: cy };
    const isSetup = this._stateId === 'setup-moon-transfer' && this._test === 'Gravity on';
    const isStrobe = this._test === 'Strobe dots';
    const isCut = !isSetup && (this._test === 'Cut gravity' || isStrobe);

    if (isSetup || !isCut) {
      // Continuously glide counterclockwise into the east position (0 rad) and hold briefly at east
      const cycle = 2.4;
      const phase = calm ? 0.8 : ((this._orbitT % cycle) / cycle);
      const ang = phase < 0.65 ? (0.9 * (1 - phase / 0.65)) : 0;
      const mp = orbitPoint(cx, cy, r0, ang);
      const vx = Math.sin(ang), vy = -Math.cos(ang);

      ctx.save();
      ctx.strokeStyle = alpha(arrowCol(c, 'velocity'), 0.45);
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(cx, cy, r0, ang, ang + 0.48);
      ctx.stroke();
      ctx.restore();

      drawMoon(ctx, c, { cx: mp.x, cy: mp.y, r: 12 });
      drawBadgePill(ctx, c, 'Moon (east)', cutPt.x + 68, cutPt.y + 20, { bg: c.bgSurface, rim: c.stroke, size: 18, frame: FRAME });
      drawArrow(ctx, c, {
        x: mp.x + vx * 16, y: mp.y + vy * 16, angle: Math.atan2(vy, vx), length: 42, kind: 'velocity', width: 8, dot: false,
      });
      drawBadgePill(ctx, c, 'Heading north', cutPt.x + 68, cutPt.y - 42, { bg: c.bgSurface, rim: arrowCol(c, 'velocity'), size: 18, frame: FRAME });
      drawBadgePill(ctx, c, isSetup ? 'Moon east of Earth, heading north' : "Earth's pull: ON", W / 2, 26, {
        bg: c.bgSurface, rim: c.stroke, size: 20, frame: FRAME,
      });
      if (this._guard('test')) {
        drawBadgePill(ctx, c, 'Tap Moon to test', W / 2, H - 18, { bg: c.bgSurface, rim: c.accent, size: 16, frame: FRAME });
      }
      return;
    }

    const u = calm ? 1 : clamp01(this._animT / TOTAL_DUR);
    const maxFly = 112;
    const flyY = cutPt.y - maxFly * u;

    ctx.save();
    ctx.setLineDash([8, 6]);
    ctx.strokeStyle = alpha(c.bad, 0.78);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cutPt.x, cutPt.y);
    ctx.lineTo(cutPt.x + 110, cutPt.y);
    ctx.stroke();
    ctx.restore();
    drawBadgePill(ctx, c, 'East (outward)', cutPt.x + 162, cutPt.y, { bg: c.bgSurface, rim: c.bad, size: 18, frame: FRAME });

    ctx.save();
    ctx.strokeStyle = arrowCol(c, 'velocity');
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cutPt.x, cutPt.y);
    ctx.lineTo(cutPt.x, flyY);
    ctx.stroke();
    ctx.restore();

    drawRightAngle(ctx, c, cutPt.x, cutPt.y, { x: 1, y: 0 }, { x: 0, y: -1 }, c.gold, 15);

    if (isStrobe) {
      for (let i = 0; i <= 3; i++) {
        const markU = i / 3;
        if (u + 0.001 < markU) continue;
        const pop = calm ? 1 : clamp01((u - markU) / 0.14);
        const sy = cutPt.y - maxFly * markU;
        ctx.save();
        ctx.globalAlpha *= (i === 3 ? 1 : 0.56) * pop;
        drawMoon(ctx, c, { cx: cutPt.x, cy: sy, r: 9 });
        ctx.restore();
        if (i < 3) {
          drawArrow(ctx, c, {
            x: cutPt.x, y: sy - 11, angle: -Math.PI / 2, length: 20, kind: 'velocity', width: 5, dot: false, alpha: 0.78 * pop,
          });
        }
      }
      if (u < 0.99) drawMoon(ctx, c, { cx: cutPt.x, cy: flyY, r: 12 });
      drawBadgePill(ctx, c, 'Equal gaps', cutPt.x + 86, cutPt.y - 62, {
        bg: c.bgSurface, rim: arrowCol(c, 'velocity'), size: 18, alpha: clamp01(u * 1.4), frame: FRAME,
      });
      drawBadgePill(ctx, c, 'Strobe check: steady north', W / 2, 26, { bg: c.bgSurface, rim: c.s3, size: 20, frame: FRAME });
    } else {
      drawMoon(ctx, c, { cx: cutPt.x, cy: flyY, r: 12 });
      drawArrow(ctx, c, {
        x: cutPt.x, y: flyY - 15, angle: -Math.PI / 2, length: 44, kind: 'velocity', width: 9, dot: false,
      });
      drawBadgePill(ctx, c, 'North (tangent)', cutPt.x + 86, flyY - 18, { bg: c.bgSurface, rim: arrowCol(c, 'velocity'), size: 18, frame: FRAME });
      drawBadgePill(ctx, c, 'Gravity off: Moon goes north', W / 2, 26, { bg: c.bgSurface, rim: arrowCol(c, 'velocity'), size: 20, frame: FRAME });
    }
    if (this._guard('test')) {
      drawBadgePill(ctx, c, 'Tap Moon to test', W / 2, H - 18, { bg: c.bgSurface, rim: c.accent, size: 16, frame: FRAME });
    }
  }
}
