// FallingAroundScene.js - L06 s04 "Floating Is Falling" (3 beats) + detour d01
// "Free Fall, Not Zero Gravity" (setupMode: 'detour_freefall', 2 beats).
// Deep-space orbital horizon backdrop (FramesSpace.drawSpaceBackdrop) wins in both
// light and dark themes. Enlarged cutaway station cabin with SimFigure astronaut and
// floating tool (FramesActors), gold inward Earth's pull arrows (FramesArrows),
// bounded <= 1.5 s animations settling cleanly at rest (CONTINUOUS = false).
// Strict L06 fence: zero g, mg, or 9.8 anywhere.
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  alpha, mix, darken, lighten, lerp, luma, inkOn, font, rr, ellipse, clamp, clamp01,
} from 'simulations/base/kit/SimLook.js';
import { ease, dur, reducedMotion } from 'simulations/base/kit/SimAnim.js';
import { indicate } from 'simulations/base/kit/SimFocus.js';
import { drawSpaceBackdrop, drawEarthGlobe, drawSatellite, tangentFlyOff } from '../shared/FramesSpace.js';
import { drawAstronaut, drawFloatingTool, freeFallDrift } from '../shared/FramesActors.js';
import { drawArrow, drawBadgePill } from '../shared/FramesArrows.js';

const TAU = Math.PI * 2;
const D2R = Math.PI / 180;
const FW = 680;
const FH = 440;

const MAP3 = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
];
const MAP2 = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
];

const FOCUS_IDS = [
  'station-cabin',
  'astronaut',
  'earth-horizon',
  'tool',
  'cabin-floor',
  'orbit-arc',
  'pull-arrow',
  'orbit-circle',
  'cabin-preview',
  'tangent-path',
];

// Bounded animation durations (s) — all <= 1.5 s, settling cleanly at rest
const GLIDE0_S = 1.2;
const RELEASE_S = 1.4;
const RESET_S = 0.6;
const ZOOM_S = 1.2;
const DETOUR0_S = 1.3;
const DETOUR1_S = 1.5;
const FOCUS_PULSE_S = 0.65;

// Close-view geometry (680 x 440)
const EARTH_CX = 340;
const EARTH_CY = 995;
const EARTH_R_CLOSE = 660;   // peaks at y = 335
const ARC_R_CLOSE = 808;     // sweeps through cabin centre y = 187
const CABIN_W = 294;
const CABIN_H = 164;
const DRIFT_DX = 36;
const DRIFT_DY = -14;

// Wide-view geometry (Normal Beat 2)
const WIDE_EARTH = { cx: 236, cy: 232, r: 86 };
const WIDE_ORBIT_R = 148;
const WIDE_END_ANG = -132 * D2R;   // upper-left quadrant
const WIDE_SWEEP = 28 * D2R;       // 28 deg orbital sweep during zoom
const PREVIEW = { cx: 545, cy: 225, r: 82 };

// Detour Beat 1 tangent fly-off geometry
const DET_EARTH = { cx: 220, cy: 256, r: 78 };
const DET_ORBIT_R = 136;
const DET_CUT_ANG = -104 * D2R;    // top-left of crown -> tangent flies gently up-right
const DET_START_ANG = DET_CUT_ANG - 28 * D2R;
const DET_SPEED_PX = 255;          // px/s along tangent over 0.9 s -> ~230 px travel

export class FallingAroundScene extends SimScene {
  static WIDTH = FW;
  static HEIGHT = FH;
  static PORTRAIT_HEIGHT = FH;
  static CONTINUOUS = false;
  static CONTROLS_IN_SIGHT = true;
  static SETTING = 'none';
  static IRIS = false;
  static NOTE_STAGE = -1;
  static BEAT_STEP_MAP = MAP3;
  static BEAT_MAPS = { 2: MAP2, 3: MAP3 };
  static FOCUS_IDS = FOCUS_IDS;
  static ARIA_LABEL =
    'A cutaway space station cabin curves above Earth with an astronaut and tool inside. Releasing the tool lets it float beside her glove in lockstep with the cabin while Earth pulls them along a closed orbit; turning gravity off sends the station straight along its tangent.';
  static CONTROLS = [
    { type: 'button', id: 'release', label: 'Release tool' },
    { type: 'button', id: 'reset', label: 'Reset' },
    { type: 'button', id: 'replay', label: 'Replay' },
  ];

  constructor(container, config) {
    super(container, config);
    this._z = 0;               // 0 = close cutaway view, 1 = wide orbital view
    this._zoomT = ZOOM_S;      // bounded zoom transition progress (s)
    this._zooming = false;
    this._glideT = GLIDE0_S;   // bounded orbital glide timer (s)
    this._glideDur = GLIDE0_S;
    this._gliding = false;
    this._toolU = 0;           // 0 = held in glove, 1 = floating beside glove
    this._released = false;
    this._toolAnim = null;     // { kind: 'release'|'reset', t, from, dur }
    this._detourT = DETOUR1_S; // bounded detour Beat 1 fly-off timeline (0..1.5 s)
    this._detourPlaying = false;
    this._narrFocus = { narrated: false, on: new Set(), held: new Set(), since: 0 };
  }

  get _isDetour() {
    const sm = this.config?.setupMode
      || this.config?.config?.setupMode
      || this.host?._data?.simulation?.setupMode;
    return sm === 'detour_freefall';
  }

  isControlHidden(id) {
    if (this._isDetour) return id !== 'replay';
    return id === 'replay';
  }

  narrationFocus(f) {
    this._narrFocus = {
      narrated: !!f?.narrated,
      on: new Set(f?.on || []),
      held: new Set(f?.held || []),
      since: this.clock,
    };
    this.animateFor?.(750);
  }

  _focusPulse(id) {
    if (!this._narrFocus.narrated || !this._narrFocus.on.has(id)) return 0;
    const u = clamp01((this.clock - this._narrFocus.since) / FOCUS_PULSE_S);
    return Math.max(0.45, indicate(u, 0.25).k);
  }

  enter(stage) {
    const still = reducedMotion();
    this._toolAnim = null;
    this._zooming = false;
    this._gliding = false;
    this._detourPlaying = false;

    if (this._isDetour) {
      if (stage === 0) {
        this._z = 0;
        this._released = true;
        this._toolU = 1;
        this._glideDur = DETOUR0_S;
        this._glideT = still ? DETOUR0_S : 0;
        this._gliding = !still;
        if (!still) this.animateFor?.(1550);
      } else {
        this._z = 1;
        this._released = true;
        this._toolU = 1;
        this._detourT = still ? DETOUR1_S : 0;
        this._detourPlaying = !still;
        if (!still) this.animateFor?.(1750);
      }
      return;
    }

    // Normal mode (s04, 3 beats) — strictly beat-derived for clean resume/deep-link
    if (stage === 0) {
      this._z = 0;
      this._zoomT = ZOOM_S;
      this._released = false;
      this._toolU = 0;
      this._glideDur = GLIDE0_S;
      this._glideT = still ? GLIDE0_S : 0;
      this._gliding = !still;
      if (!still) this.animateFor?.(1450);
    } else if (stage === 1) {
      this._z = 0;
      this._zoomT = ZOOM_S;
      this._released = true;
      this._glideDur = RELEASE_S;
      if (still) {
        this._toolU = 1;
        this._glideT = RELEASE_S;
      } else {
        this._toolU = 0;
        this._toolAnim = { kind: 'release', t: 0, from: 0, dur: dur(RELEASE_S) || RELEASE_S };
        this._glideT = 0;
        this._gliding = true;
        this.animateFor?.(1650);
      }
    } else {
      // Beat 2: smooth 1.2 s zoom to Wide Orbital View with tool floating in cabin preview
      this._released = true;
      this._toolU = 1;
      this._glideDur = GLIDE0_S;
      this._glideT = GLIDE0_S;
      if (still) {
        this._z = 1;
        this._zoomT = ZOOM_S;
      } else {
        this._z = 0;
        this._zoomT = 0;
        this._zooming = true;
        this.animateFor?.(1450);
      }
    }
  }

  _startRelease() {
    this._released = true;
    const d = dur(RELEASE_S);
    if (d <= 0 || reducedMotion()) {
      this._toolU = 1;
      this._toolAnim = null;
      this.requestUiUpdate?.();
      return;
    }
    this._toolU = 0;
    this._toolAnim = { kind: 'release', t: 0, from: 0, dur: d };
    if (this._z < 0.5) {
      this._glideDur = RELEASE_S;
      this._glideT = 0;
      this._gliding = true;
    }
    this.animateFor?.(1650);
    this.requestUiUpdate?.();
  }

  _startReset() {
    const d = dur(RESET_S);
    if (d <= 0 || reducedMotion()) {
      this._toolU = 0;
      this._released = false;
      this._toolAnim = null;
      this.requestUiUpdate?.();
      return;
    }
    this._toolAnim = { kind: 'reset', t: 0, from: this._toolU, dur: d };
    this.animateFor?.(850);
    this.requestUiUpdate?.();
  }

  _startReplay() {
    if (reducedMotion()) {
      if (this.stage === 0) {
        this._glideT = DETOUR0_S;
        this._gliding = false;
      } else {
        this._detourT = DETOUR1_S;
        this._detourPlaying = false;
      }
      this.requestUiUpdate?.();
      return;
    }
    if (this.stage === 0) {
      this._glideDur = DETOUR0_S;
      this._glideT = 0;
      this._gliding = true;
      this.animateFor?.(1550);
    } else {
      this._detourT = 0;
      this._detourPlaying = true;
      this.animateFor?.(1750);
    }
    this.requestUiUpdate?.();
  }

  update(d) {
    let settled = false;

    if (this._gliding) {
      this._glideT = Math.min(this._glideDur, this._glideT + d);
      if (this._glideT >= this._glideDur) {
        this._glideT = this._glideDur;
        this._gliding = false;
        settled = true;
      }
    }

    if (this._toolAnim) {
      const a = this._toolAnim;
      a.t += d;
      const u = clamp01(a.t / Math.max(0.01, a.dur));
      if (a.kind === 'release') {
        this._toolU = lerp(a.from, 1, ease.outCubic(u));
      } else {
        this._toolU = lerp(a.from, 0, ease.inOutCubic(u));
      }
      if (u >= 1) {
        if (a.kind === 'reset') {
          this._toolU = 0;
          this._released = false;
        } else {
          this._toolU = 1;
          this._released = true;
        }
        this._toolAnim = null;
        settled = true;
      }
    }

    if (this._zooming) {
      const zDur = dur(ZOOM_S) || ZOOM_S;
      this._zoomT = Math.min(zDur, this._zoomT + d);
      const u = clamp01(this._zoomT / zDur);
      this._z = ease.inOutCubic(u);
      if (u >= 1) {
        this._z = 1;
        this._zooming = false;
        settled = true;
      }
    }

    if (this._detourPlaying) {
      const dDur = dur(DETOUR1_S) || DETOUR1_S;
      const scale = DETOUR1_S / dDur;
      this._detourT = Math.min(DETOUR1_S, this._detourT + d * scale);
      if (this._detourT >= DETOUR1_S) {
        this._detourT = DETOUR1_S;
        this._detourPlaying = false;
        settled = true;
      }
    }

    if (settled) this.requestUiUpdate?.();
  }

  busy() {
    if (this._gliding || this._zooming || this._detourPlaying || !!this._toolAnim) return true;
    if (this._narrFocus.narrated && (this.clock - this._narrFocus.since) < FOCUS_PULSE_S) return true;
    return false;
  }

  onControlChange(id, v) {
    if (!this._guard(id)) return;
    if (id === 'release' && v !== false) this._startRelease();
    else if (id === 'reset' && v !== false) this._startReset();
    else if (id === 'replay' && v !== false) this._startReplay();
  }

  pointerDown(p) {
    if (this._isDetour) {
      this._startReplay();
      return;
    }
    const cx0 = EARTH_CX, cy0 = EARTH_CY - ARC_R_CLOSE;
    const inCabin = this._z <= 0.5
      && p.x >= cx0 - CABIN_W / 2 && p.x <= cx0 + CABIN_W / 2
      && p.y >= cy0 - CABIN_H / 2 && p.y <= cy0 + CABIN_H / 2;
    const inPrev = this._z > 0.5 && Math.hypot(p.x - PREVIEW.cx, p.y - PREVIEW.cy) <= PREVIEW.r + 10;
    if (inCabin || inPrev) {
      if (this._released && this._toolU >= 0.98) this._startReset();
      else this._startRelease();
    }
  }

  testState() {
    return {
      mode: this._isDetour ? 'detour_freefall' : 'normal',
      stage: this.stage,
      z: Number(this._z.toFixed(3)),
      toolU: Number(this._toolU.toFixed(3)),
      released: this._released,
      detourT: Number(this._detourT.toFixed(3)),
      busy: this.busy(),
      focusIds: FOCUS_IDS,
    };
  }

  // ---- Drawing -------------------------------------------------------------------------

  draw(ctx, c) {
    // Deep-space starfield wins in BOTH light and dark themes
    drawSpaceBackdrop(ctx, c, { x: 0, y: 0, w: FW, h: FH, stars: 56, seed: 19 });

    if (this._isDetour) {
      if (this.stage === 0) this._drawCloseScene(ctx, c, true);
      else this._drawDetourFlyOff(ctx, c);
      this._drawScaleNote(ctx, c);
      return;
    }

    // Normal mode: smooth cross-zoom between Close Cutaway (z=0) and Wide Orbital View (z=1)
    if (this._z <= 0.02) {
      this._drawCloseScene(ctx, c, false);
    } else if (this._z >= 0.98) {
      this._drawWideScene(ctx, c, 1);
    } else {
      ctx.save();
      ctx.globalAlpha = 1 - this._z;
      this._drawCloseScene(ctx, c, false);
      ctx.restore();
      ctx.save();
      ctx.globalAlpha = this._z;
      this._drawWideScene(ctx, c, this._z);
      ctx.restore();
    }
    this._drawScaleNote(ctx, c);
  }

  _drawScaleNote(ctx, c) {
    // Subtle schematic note >= 26 design px, tucked cleanly bottom-right clear of all art
    const text = 'Not to scale';
    const size = 26;
    ctx.save();
    ctx.font = font(c, 700, size, false);
    const tw = ctx.measureText(text).width;
    const px = FW - tw - 22;
    const py = FH - 22;
    const pillBg = luma(c.bgDeep) > 0.5 ? darken(mix(c.label, c.s5, 0.25), 0.35) : darken(c.bgDeep, 0.25);
    rr(ctx, px - 10, py - 15, tw + 20, 30, 12);
    ctx.fillStyle = alpha(pillBg, 0.78);
    ctx.fill();
    ctx.fillStyle = alpha(inkOn(c, pillBg), 0.86);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, px, py + 1);
    ctx.restore();
  }

  _drawCloseScene(ctx, c, isDetourBeat0) {
    const uGlide = ease.outCubic(clamp01(this._glideT / Math.max(0.01, this._glideDur)));
    // Cabin glides smoothly rightward along the curved orbital arc into settled centre (0 rad)
    const arcAng = lerp(-0.075, 0, uGlide);
    const dashShift = lerp(-0.05, 0, uGlide);
    const cabCx = EARTH_CX + Math.sin(arcAng) * ARC_R_CLOSE;
    const cabCy = EARTH_CY - Math.cos(arcAng) * ARC_R_CLOSE;
    const cabTilt = arcAng * 0.85;

    // 1. Curved Earth horizon (y = 335..440)
    this._drawEarthHorizon(ctx, c, dashShift);

    // 2. Curved dashed orbital arc sweeping cleanly behind the cabin
    this._drawOrbitArcClose(ctx, c, dashShift);

    // 3. Enlarged cutaway station cabin + astronaut + tool
    const anchors = this._drawCutawayCabin(ctx, c, cabCx, cabCy, cabTilt, isDetourBeat0);

    // 4. Mode-specific overlays & labels (all >= 26 design px, zero overlap)
    const used = [];
    if (isDetourBeat0) {
      // Gold inward Earth's pull arrows on both station hull & astronaut (badge placed cleanly left)
      const pullPulse = this._focusPulse('pull-arrow');
      const a1 = drawArrow(ctx, c, {
        x: cabCx - 98, y: cabCy + 64, angle: Math.PI / 2, length: 58,
        kind: 'gravity', width: 13, glow: pullPulse > 0.1,
      });
      drawArrow(ctx, c, {
        x: anchors.astroX, y: cabCy + 52, angle: Math.PI / 2, length: 54,
        kind: 'gravity', width: 12, glow: pullPulse > 0.1,
      });
      const pullBox = drawBadgePill(ctx, c, "Earth's pull", 116, 294, {
        bg: c.gold, size: 26, avoid: used, frame: { x: 8, y: 8, w: FW - 16, h: FH - 16 },
      });
      if (pullBox) {
        used.push(pullBox);
        this._drawLeader(ctx, c, pullBox.x0 + pullBox.w, pullBox.cy, a1.tail.x - 10, (a1.tail.y + a1.tip.y) / 2);
      }

      // Subtle dashed Floor push: none badge cleanly to the right of cabin floor
      const floorPulse = this._focusPulse('cabin-floor');
      const fBox = this._drawDashedBadge(ctx, c, 'Floor push: none', 540, 294, {
        highlight: floorPulse > 0.1,
      });
      if (fBox) used.push(fBox);

      drawBadgePill(ctx, c, 'Earth', 102, 396, {
        bg: c.s1, size: 26, avoid: used, frame: { x: 8, y: 8, w: FW - 16, h: FH - 16 },
      });
    } else {
      // Normal Beats 0 & 1: clean Station, Tool, Earth badges (>= 26 design px)
      const stBox = drawBadgePill(ctx, c, 'Station', 112, 52, {
        bg: c.raised, size: 26, avoid: used, frame: { x: 8, y: 8, w: FW - 16, h: FH - 16 },
      });
      if (stBox) {
        used.push(stBox);
        this._drawLeader(ctx, c, stBox.cx + 42, stBox.y0 + stBox.h, cabCx - 110, cabCy - CABIN_H / 2 + 6);
      }

      const tlBox = drawBadgePill(ctx, c, 'Tool', 574, 58, {
        bg: c.gold, size: 26, avoid: used, frame: { x: 8, y: 8, w: FW - 16, h: FH - 16 },
      });
      if (tlBox) {
        used.push(tlBox);
        this._drawLeader(ctx, c, tlBox.cx - 26, tlBox.y0 + tlBox.h, anchors.toolX + 12, anchors.toolY - 12);
      }

      drawBadgePill(ctx, c, 'Earth', 104, 396, {
        bg: c.s1, size: 26, avoid: used, frame: { x: 8, y: 8, w: FW - 16, h: FH - 16 },
      });
    }
  }

  _drawEarthHorizon(ctx, c, shiftRad) {
    const focusK = this._focusPulse('earth-horizon');
    const ocean = c.s1;
    const land = c.s3;
    ctx.save();
    // Soft atmospheric rim halo (filled band, avoids oversized stroke width)
    ctx.beginPath();
    ctx.arc(EARTH_CX, EARTH_CY, EARTH_R_CLOSE + (focusK > 0.1 ? 12 : 9), 0, TAU);
    ctx.fillStyle = focusK > 0.1 ? alpha(c.accent, 0.55) : alpha(c.glass, 0.28);
    ctx.fill();

    // Earth body
    ctx.beginPath();
    ctx.arc(EARTH_CX, EARTH_CY, EARTH_R_CLOSE, 0, TAU);
    ctx.fillStyle = ocean;
    ctx.fill();

    // Clipped stylized continents shifting smoothly as station glides
    ctx.save();
    ctx.beginPath();
    ctx.arc(EARTH_CX, EARTH_CY, EARTH_R_CLOSE, 0, TAU);
    ctx.clip();
    ctx.fillStyle = land;
    const blots = [
      { a: -0.22 + shiftRad * 1.4, dr: 56, rx: 95, ry: 42, rot: -0.15 },
      { a: 0.08 + shiftRad * 1.4, dr: 42, rx: 118, ry: 46, rot: 0.12 },
      { a: 0.34 + shiftRad * 1.4, dr: 64, rx: 86, ry: 38, rot: 0.2 },
    ];
    for (const b of blots) {
      const bx = EARTH_CX + Math.sin(b.a) * (EARTH_R_CLOSE - b.dr);
      const by = EARTH_CY - Math.cos(b.a) * (EARTH_R_CLOSE - b.dr);
      ellipse(ctx, bx, by, b.rx, b.ry, b.rot);
      ctx.fill();
    }
    // Soft curved top-left highlight
    ctx.beginPath();
    ctx.arc(EARTH_CX, EARTH_CY, EARTH_R_CLOSE - 5, Math.PI * 1.32, Math.PI * 1.62);
    ctx.strokeStyle = alpha(lighten(c.glass, 0.55), 0.52);
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.restore();

    // Crisp rim
    ctx.beginPath();
    ctx.arc(EARTH_CX, EARTH_CY, EARTH_R_CLOSE, Math.PI * 1.24, Math.PI * 1.76);
    ctx.strokeStyle = darken(ocean, 0.42);
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
  }

  _drawOrbitArcClose(ctx, c, shiftRad) {
    const focusK = this._focusPulse('orbit-arc');
    ctx.save();
    ctx.beginPath();
    ctx.arc(EARTH_CX, EARTH_CY, ARC_R_CLOSE, Math.PI * 1.26, Math.PI * 1.74);
    ctx.strokeStyle = focusK > 0.1 ? c.accent : alpha(c.glass, 0.72);
    ctx.lineWidth = focusK > 0.1 ? 4 : 3;
    ctx.setLineDash([16, 12]);
    ctx.lineDashOffset = shiftRad * ARC_R_CLOSE;
    ctx.stroke();
    ctx.restore();
  }

  _drawCutawayCabin(ctx, c, cx, cy, tilt, isDetourBeat0) {
    const cabFocus = this._focusPulse('station-cabin');
    const floorFocus = this._focusPulse('cabin-floor');
    const astroFocus = this._focusPulse('astronaut');
    const toolFocus = this._focusPulse('tool');

    const steel = lighten(mix(c.waste, c.glass, 0.35), 0.22);
    const steelRim = darken(steel, 0.45);
    const panelCol = c.s1;
    const darkInterior = luma(c.bgDeep) > 0.5
      ? darken(mix(c.label, c.s5, 0.25), 0.26)
      : darken(c.bgDeep, 0.08);

    const x0 = cx - CABIN_W / 2;
    const y0 = cy - CABIN_H / 2;
    const inW = CABIN_W - 32;
    const inH = CABIN_H - 30;
    const ix0 = cx - inW / 2;
    const iy0 = cy - inH / 2;

    // Rotate about (cx, cy) while keeping ALL figure coordinates in design space [0..FW, 0..FH]
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(tilt);
    ctx.translate(-cx, -cy);

    // Twin solar wing arrays (left & right)
    for (const sx of [-1, 1]) {
      const wx = sx > 0 ? x0 + CABIN_W + 12 : x0 - 84;
      rr(ctx, sx > 0 ? x0 + CABIN_W - 2 : x0 - 14, cy - 10, 16, 20, 4);
      ctx.fillStyle = darken(steel, 0.18);
      ctx.fill();
      ctx.strokeStyle = steelRim;
      ctx.lineWidth = 2.5;
      ctx.stroke();
      rr(ctx, wx, cy - 38, 72, 76, 8);
      ctx.fillStyle = panelCol;
      ctx.fill();
      ctx.strokeStyle = darken(panelCol, 0.45);
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.strokeStyle = alpha(lighten(panelCol, 0.55), 0.65);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(wx + 6, cy); ctx.lineTo(wx + 66, cy);
      ctx.moveTo(wx + 24, cy - 34); ctx.lineTo(wx + 24, cy + 34);
      ctx.moveTo(wx + 48, cy - 34); ctx.lineTo(wx + 48, cy + 34);
      ctx.stroke();
    }

    // Focus glow around station cabin when cued
    if (cabFocus > 0.1) {
      rr(ctx, x0 - 7, y0 - 7, CABIN_W + 14, CABIN_H + 14, 30);
      ctx.strokeStyle = alpha(c.accent, 0.85);
      ctx.lineWidth = 4;
      ctx.stroke();
    }

    // Outer station hull (flat fill + cushion shade + highlight + rim)
    rr(ctx, x0, y0, CABIN_W, CABIN_H, 26);
    ctx.fillStyle = steel;
    ctx.fill();
    ctx.save();
    rr(ctx, x0, y0, CABIN_W, CABIN_H, 26);
    ctx.clip();
    ctx.fillStyle = alpha(darken(steel, 0.22), 0.6);
    ctx.fillRect(x0, y0 + CABIN_H - 22, CABIN_W, 24);
    ctx.fillStyle = alpha(lighten(steel, 0.45), 0.5);
    ctx.fillRect(x0 + 16, y0 + 4, CABIN_W - 32, 9);
    ctx.restore();
    rr(ctx, x0, y0, CABIN_W, CABIN_H, 26);
    ctx.strokeStyle = steelRim;
    ctx.lineWidth = 3;
    ctx.stroke();

    // Wide cutaway observation interior
    rr(ctx, ix0, iy0, inW, inH, 16);
    ctx.fillStyle = darkInterior;
    ctx.fill();

    // Clipped cabin interior details + floor + astronaut + tool
    ctx.save();
    rr(ctx, ix0, iy0, inW, inH, 16);
    ctx.clip();

    // Quiet interior structural ribs + handrail
    ctx.strokeStyle = alpha(c.glass, 0.16);
    ctx.lineWidth = 2.5;
    for (const rx of [-72, 0, 72]) {
      ctx.beginPath();
      ctx.moveTo(cx + rx, iy0);
      ctx.lineTo(cx + rx, iy0 + inH);
      ctx.stroke();
    }
    rr(ctx, ix0 + 24, iy0 + 12, inW - 48, 6, 3);
    ctx.fillStyle = alpha(c.glass, 0.35);
    ctx.fill();

    // Distinct cabin floor deck strip (clearly below astronaut's floating boots!)
    const floorY = iy0 + inH - 14;
    ctx.fillStyle = floorFocus > 0.1
      ? mix(c.accent, steel, 0.35)
      : mix(steel, darkInterior, 0.42);
    ctx.fillRect(ix0, floorY, inW, 16);
    ctx.strokeStyle = floorFocus > 0.1 ? c.accent : alpha(c.glass, 0.55);
    ctx.lineWidth = floorFocus > 0.1 ? 4 : 2.5;
    ctx.beginPath();
    ctx.moveTo(ix0, floorY);
    ctx.lineTo(ix0 + inW, floorY);
    ctx.stroke();

    // Synchronized gentle free-fall float using shared FramesActors.freeFallDrift
    const driftT = this._toolAnim ? this._toolAnim.t : (this._gliding ? this._glideT : 0);
    const drift = freeFallDrift(driftT, { bobPx: 3.5, baseAngle: -0.32 });
    const floatY = (this._gliding || this._toolAnim) ? drift.floatBob * 0.65 : 0;

    // Astronaut (SimFigure, height 114, design-space coordinates strictly inside frame!)
    const ax = cx - 36;
    const ay = cy + 48 + floatY;
    const grip = { x: ax + 42, y: ay - 62 };

    if (astroFocus > 0.1) {
      ctx.beginPath();
      ctx.arc(ax, ay - 56, 56, 0, TAU);
      ctx.strokeStyle = alpha(c.accent, 0.85);
      ctx.lineWidth = 4;
      ctx.stroke();
    }

    drawAstronaut(ctx, c, {
      x: ax, y: ay, height: 114, facing: 1, tilt: -0.10,
      tool: false,
      hands: [grip, null],
      mood: isDetourBeat0 ? 'smile' : 'happy',
    });

    // Floating / held tool (zero gap when toolU = 0; calm offset +36, -14 when released)
    const tx = grip.x + DRIFT_DX * this._toolU;
    const ty = grip.y + DRIFT_DY * this._toolU + (this._toolU > 0.05 ? floatY * 0.5 : 0);
    const tAng = lerp(-0.38, -0.18, this._toolU);

    if (toolFocus > 0.1) {
      ctx.beginPath();
      ctx.arc(tx, ty, 30, 0, TAU);
      ctx.strokeStyle = alpha(c.accent, 0.85);
      ctx.lineWidth = 4;
      ctx.stroke();
    }

    drawFloatingTool(ctx, c, { x: tx, y: ty, len: 42, angle: tAng });

    ctx.restore(); // end interior clip

    // Cutaway window bevel rim
    rr(ctx, ix0, iy0, inW, inH, 16);
    ctx.strokeStyle = alpha(lighten(c.glass, 0.35), 0.72);
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.restore();

    // Transform local anchor points back to canvas design space
    const cs = Math.cos(tilt), sn = Math.sin(tilt);
    const toWorld = (lx, ly) => ({ x: cx + lx * cs - ly * sn, y: cy + lx * sn + ly * cs });
    const gripW = toWorld(-36 + 42 + DRIFT_DX * this._toolU, 48 - 62 + DRIFT_DY * this._toolU);
    const astroW = toWorld(-36, 0);
    return { toolX: gripW.x, toolY: gripW.y, astroX: astroW.x, astroY: astroW.y };
  }

  _drawWideScene(ctx, c, zoomAlpha) {
    const uZoom = ease.inOutCubic(clamp01(this._zoomT / Math.max(0.01, dur(ZOOM_S) || ZOOM_S)));
    const stAng = lerp(WIDE_END_ANG - WIDE_SWEEP, WIDE_END_ANG, uZoom);
    const orbFocus = this._focusPulse('orbit-circle');
    const pullFocus = this._focusPulse('pull-arrow');
    const prevFocus = this._focusPulse('cabin-preview');

    // 1. Full circular dashed orbit
    ctx.save();
    ctx.beginPath();
    ctx.arc(WIDE_EARTH.cx, WIDE_EARTH.cy, WIDE_ORBIT_R, 0, TAU);
    ctx.strokeStyle = orbFocus > 0.1 ? c.accent : alpha(c.glass, 0.72);
    ctx.lineWidth = orbFocus > 0.1 ? 4 : 3;
    ctx.setLineDash([12, 10]);
    ctx.stroke();
    ctx.restore();

    // 2. Full Earth globe
    drawEarthGlobe(ctx, c, WIDE_EARTH);

    // 3. Orbiting station capsule
    const sx = WIDE_EARTH.cx + Math.cos(stAng) * WIDE_ORBIT_R;
    const sy = WIDE_EARTH.cy + Math.sin(stAng) * WIDE_ORBIT_R;
    const tangAng = stAng + Math.PI / 2;
    drawSatellite(ctx, c, { cx: sx, cy: sy, scale: 1.15, angle: tangAng });

    // 4. Crisp gold inward Earth's pull arrow (54 px toward Earth's centre)
    const inAng = Math.atan2(WIDE_EARTH.cy - sy, WIDE_EARTH.cx - sx);
    const used = [];
    const pullRes = drawArrow(ctx, c, {
      x: sx + Math.cos(inAng) * 16,
      y: sy + Math.sin(inAng) * 16,
      angle: inAng,
      length: 54,
      kind: 'gravity',
      width: 13,
      glow: pullFocus > 0.1,
    });

    // Place Earth's pull badge cleanly top-left, never touching station/orbit/Earth
    const pBox = drawBadgePill(ctx, c, "Earth's pull", 136, 46, {
      bg: c.gold, size: 26, avoid: used, frame: { x: 8, y: 8, w: FW - 16, h: FH - 16 },
    });
    if (pBox) {
      used.push(pBox);
      this._drawLeader(ctx, c, pBox.cx + 22, pBox.y0 + pBox.h, (pullRes.tail.x + pullRes.tip.x) / 2, (pullRes.tail.y + pullRes.tip.y) / 2);
    }

    // Earth label pill cleanly below Earth
    const eBox = drawBadgePill(ctx, c, 'Earth', WIDE_EARTH.cx, 408, {
      bg: c.s1, size: 26, avoid: used, frame: { x: 8, y: 8, w: FW - 16, h: FH - 16 },
    });
    if (eBox) used.push(eBox);

    // 5. Right-hand cabin window preview (cx = 545, cy = 225, r = 82)
    this._drawLeader(ctx, c, sx + 26, sy + 10, PREVIEW.cx - PREVIEW.r - 10, PREVIEW.cy - 28);
    this._drawCabinPreview(ctx, c, prevFocus > 0.1);

    // Station label above cabin preview
    const stBox = drawBadgePill(ctx, c, 'Station', PREVIEW.cx, 102, {
      bg: c.raised, size: 26, avoid: used, frame: { x: 8, y: 8, w: FW - 16, h: FH - 16 },
    });
    if (stBox) used.push(stBox);

    // Tool badge cleanly below cabin preview
    drawBadgePill(ctx, c, 'Tool', PREVIEW.cx, 344, {
      bg: c.gold, size: 26, avoid: used, frame: { x: 8, y: 8, w: FW - 16, h: FH - 16 },
    });
  }

  _drawCabinPreview(ctx, c, focused) {
    const { cx, cy, r } = PREVIEW;
    const steel = lighten(mix(c.waste, c.glass, 0.35), 0.2);
    const darkInterior = luma(c.bgDeep) > 0.5
      ? darken(mix(c.label, c.s5, 0.25), 0.26)
      : darken(c.bgDeep, 0.08);

    ctx.save();
    if (focused) {
      ctx.beginPath();
      ctx.arc(cx, cy, r + 15, 0, TAU);
      ctx.strokeStyle = alpha(c.accent, 0.9);
      ctx.lineWidth = 4;
      ctx.stroke();
    }

    // Outer metallic porthole bezel
    ctx.beginPath();
    ctx.arc(cx, cy, r + 10, 0, TAU);
    ctx.fillStyle = steel;
    ctx.fill();
    ctx.strokeStyle = darken(steel, 0.45);
    ctx.lineWidth = 3;
    ctx.stroke();

    // Dark cabin interior disc
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, TAU);
    ctx.fillStyle = darkInterior;
    ctx.fill();

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, TAU);
    ctx.clip();

    // Subtle handrail + floor strip
    ctx.fillStyle = mix(steel, darkInterior, 0.42);
    ctx.fillRect(cx - r, cy + r - 20, r * 2, 22);
    ctx.strokeStyle = alpha(c.glass, 0.45);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - r, cy + r - 20);
    ctx.lineTo(cx + r, cy + r - 20);
    ctx.stroke();

    // Astronaut inside cabin preview
    const ax = cx - 22;
    const ay = cy + 44;
    const grip = { x: ax + 34, y: ay - 52 };
    drawAstronaut(ctx, c, {
      x: ax, y: ay, height: 96, facing: 1, tilt: -0.08,
      tool: false,
      hands: [grip, null],
      mood: 'happy',
    });

    // Tool floats beside glove ONLY if released (fixes old _riders bug!)
    const u = this._released ? this._toolU : 0;
    const tx = grip.x + 26 * u;
    const ty = grip.y - 10 * u;
    drawFloatingTool(ctx, c, { x: tx, y: ty, len: 32, angle: lerp(-0.36, -0.18, u) });

    ctx.restore();

    // Inner glass rim
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, TAU);
    ctx.strokeStyle = alpha(lighten(c.glass, 0.4), 0.78);
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.restore();
  }

  _drawDetourFlyOff(ctx, c) {
    // Timeline 0..1.5 s:
    //   0.0..0.4 s: orbit along dashed circle toward cut point with gold Earth's pull
    //   0.4..0.6 s: gold Earth's pull fades out -> Pull: 0 badge appears
    //   0.6..1.5 s: straight tangent fly-off via FramesSpace.tangentFlyOff + teal Velocity arrow
    const t = clamp(this._detourT, 0, DETOUR1_S);
    const orbFocus = this._focusPulse('orbit-circle');
    const pullFocus = this._focusPulse('pull-arrow');
    const tangFocus = this._focusPulse('tangent-path');

    // 1. Dashed circular orbit
    ctx.save();
    ctx.beginPath();
    ctx.arc(DET_EARTH.cx, DET_EARTH.cy, DET_ORBIT_R, 0, TAU);
    ctx.strokeStyle = orbFocus > 0.1 ? c.accent : alpha(c.glass, 0.72);
    ctx.lineWidth = orbFocus > 0.1 ? 4 : 3;
    ctx.setLineDash([12, 10]);
    ctx.stroke();
    ctx.restore();

    // 2. Full Earth globe
    drawEarthGlobe(ctx, c, DET_EARTH);

    const cutPt = {
      x: DET_EARTH.cx + Math.cos(DET_CUT_ANG) * DET_ORBIT_R,
      y: DET_EARTH.cy + Math.sin(DET_CUT_ANG) * DET_ORBIT_R,
    };

    let sx, sy, stRot, velAngle, pullAlpha, pullOffAlpha;
    if (t <= 0.4) {
      const u = clamp01(t / 0.4);
      const ang = lerp(DET_START_ANG, DET_CUT_ANG, u);
      sx = DET_EARTH.cx + Math.cos(ang) * DET_ORBIT_R;
      sy = DET_EARTH.cy + Math.sin(ang) * DET_ORBIT_R;
      velAngle = ang + Math.PI / 2;
      stRot = velAngle;
      pullAlpha = 1;
      pullOffAlpha = 0;
    } else if (t <= 0.6) {
      const u = clamp01((t - 0.4) / 0.2);
      sx = cutPt.x;
      sy = cutPt.y;
      velAngle = DET_CUT_ANG + Math.PI / 2;
      stRot = velAngle;
      pullAlpha = 1 - u;
      pullOffAlpha = u;
    } else {
      const dtFly = t - 0.6; // 0..0.9 s
      const fly = tangentFlyOff(DET_EARTH.cx, DET_EARTH.cy, DET_ORBIT_R, DET_CUT_ANG, DET_SPEED_PX, dtFly, false);
      sx = fly.x;
      sy = fly.y;
      velAngle = fly.angle;
      stRot = fly.angle;
      pullAlpha = 0;
      pullOffAlpha = 1;
    }

    // 3. Straight tangent trail once flying off
    if (t > 0.6) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(cutPt.x, cutPt.y);
      ctx.lineTo(sx, sy);
      ctx.strokeStyle = tangFocus > 0.1 ? c.accent : c.s7;
      ctx.lineWidth = 4;
      ctx.setLineDash([12, 8]);
      ctx.stroke();
      // Cut-point marker dot
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.arc(cutPt.x, cutPt.y, 6, 0, TAU);
      ctx.fillStyle = c.gold;
      ctx.fill();
      ctx.strokeStyle = darken(c.gold, 0.45);
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }

    // 4. Orbiting / flying station
    drawSatellite(ctx, c, { cx: sx, cy: sy, scale: 1.15, angle: stRot });

    const used = [];
    // 5. Gold Earth's pull arrow (fades out at 0.4..0.6 s) OR Pull: 0 badge
    if (pullAlpha > 0.04) {
      const inAng = Math.atan2(DET_EARTH.cy - sy, DET_EARTH.cx - sx);
      const pa = drawArrow(ctx, c, {
        x: sx + Math.cos(inAng) * 16,
        y: sy + Math.sin(inAng) * 16,
        angle: inAng,
        length: 52,
        kind: 'gravity',
        width: 13,
        alpha: pullAlpha,
        glow: pullFocus > 0.1,
      });
      const pBox = drawBadgePill(ctx, c, "Earth's pull", 104, 54, {
        bg: c.gold, size: 26, alpha: pullAlpha, avoid: used,
        frame: { x: 8, y: 8, w: FW - 16, h: FH - 16 },
      });
      if (pBox) {
        used.push(pBox);
        this._drawLeader(ctx, c, pBox.cx + 16, pBox.y0 + pBox.h, pa.tip.x, pa.tip.y);
      }
    }
    if (pullOffAlpha > 0.04) {
      const p0 = this._drawDashedBadge(ctx, c, 'Pull: 0', 110, 56, {
        alpha: pullOffAlpha,
        highlight: pullFocus > 0.1,
      });
      if (p0) {
        used.push(p0);
        this._drawLeader(ctx, c, p0.cx + 18, p0.y0 + p0.h, cutPt.x - 4, cutPt.y - 4);
      }
    }

    // 6. Crisp teal Velocity arrow along tangent
    const va = drawArrow(ctx, c, {
      x: sx + Math.cos(velAngle) * 18,
      y: sy + Math.sin(velAngle) * 18,
      angle: velAngle,
      length: 84,
      kind: 'velocity',
      width: 13,
      glow: tangFocus > 0.1,
    });
    const vBox = drawBadgePill(ctx, c, 'Velocity', 536, 208, {
      bg: c.s7, size: 26, avoid: used, frame: { x: 8, y: 8, w: FW - 16, h: FH - 16 },
    });
    if (vBox) {
      used.push(vBox);
      this._drawLeader(ctx, c, vBox.cx - 8, vBox.y0, va.tip.x - 10, va.tip.y + 8);
    }

    // 7. Earth label below globe
    drawBadgePill(ctx, c, 'Earth', DET_EARTH.cx, 412, {
      bg: c.s1, size: 26, avoid: used, frame: { x: 8, y: 8, w: FW - 16, h: FH - 16 },
    });
  }

  _drawDashedBadge(ctx, c, text, cx, cy, o = {}) {
    const size = 26;
    const a = clamp01(o.alpha ?? 1);
    if (a <= 0.02) return null;
    ctx.save();
    ctx.globalAlpha *= a;
    ctx.font = font(c, 800, size, true);
    const tw = ctx.measureText(text).width;
    const w = Math.ceil(tw + 26);
    const h = Math.ceil(size * 1.48);
    const x0 = clamp(cx - w / 2, 10, FW - w - 10);
    const y0 = clamp(cy - h / 2, 10, FH - h - 10);
    const bg = luma(c.bgDeep) > 0.5 ? darken(mix(c.label, c.s5, 0.2), 0.25) : mix(c.bgDeep, c.bgSurface, 0.5);
    rr(ctx, x0, y0, w, h, 14);
    ctx.fillStyle = alpha(bg, 0.92);
    ctx.fill();
    ctx.strokeStyle = o.highlight ? c.accent : c.glass;
    ctx.lineWidth = o.highlight ? 4 : 2.5;
    ctx.setLineDash([7, 5]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = inkOn(c, bg);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x0 + w / 2, y0 + h / 2 + 1);
    ctx.restore();
    return { x0, y0, w, h, cx: x0 + w / 2, cy: y0 + h / 2 };
  }

  _drawLeader(ctx, c, x0, y0, x1, y1) {
    ctx.save();
    ctx.strokeStyle = alpha(c.glass, 0.65);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x1, y1, 3.5, 0, TAU);
    ctx.fillStyle = c.glass;
    ctx.fill();
    ctx.restore();
  }
}
