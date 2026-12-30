// VacuumDropLabScene.js - Compact 680x340 companion lab scene for L06 socratic episode
// (A sheet, a ball, and no air). Twin glass drop tubes on a lab bench (5g flat paper sheet
// vs 5g crumpled ball) with Air drop vs No-air drop + force arrows, plus an airless Moon
// hammer-and-feather transfer scene.
// Strict L06 fence: zero free-fall acceleration symbol, zero weight formula, zero numeric gravity.
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  drawBackdrop, drawFloor, drawBench, drawVignette,
  alpha, darken, lighten, luma, clamp, clamp01,
} from 'simulations/base/kit/SimLook.js';
import { dur, reducedMotion } from 'simulations/base/kit/SimAnim.js';
import {
  drawTwinDropTubes, drawFlatPaperSheet, drawCrumpledPaperBall, dropFallStep,
} from '../shared/FramesLab.js';
import { drawSpaceBackdrop } from '../shared/FramesSpace.js';
import { drawArrow, drawBadgePill, arrowCol } from '../shared/FramesArrows.js';

const W = 680;
const H = 340;
const FRAME = { x: 8, y: 6, w: W - 16, h: H - 12 };

const FALL_TIME = 0.72;
const MOON_FALL_TIME = 1.76;
const AIR_DROP_DUR = 1.48;
const VAC_DROP_DUR = 0.86;
const MOON_DROP_DUR = 1.92;
const AIR_SUMMARY_T = 0.56;
const VAC_SUMMARY_T = 0.50;

// Compact twin-tube geometry for 680x340
const TUBES_CX = 340;
const TUBES_GAP = 236;
const TUBE_TOP = 84;
const TUBE_W = 136;
const TUBE_H = 204;
const BENCH_Y = 294;
const FLOOR_Y = 316;

const one = (idx) => [{ idx, dwellMs: null }];

const OBS_TUBES = {
  'Ready': 'Both 5-gram paper pieces wait poised at the top of the tubes before release.',
  'Air drop': 'In air, the crumpled ball lands first while upward air resistance slows the wide flat sheet so it flutters down second.',
  'No-air drop': 'With all air pumped out, both pieces fall side by side and touch the bottom at the exact same instant.',
};

const OBS_MOON = {
  'Ready': 'On the airless Moon, the metal hammer and bird feather wait side by side at the same height.',
  'Air drop': 'The Moon has no atmosphere, so switching to No-air drop shows how objects fall on the lunar surface.',
  'No-air drop': 'With no air on the Moon, the heavy hammer and light feather fall side by side and hit the lunar ground at the exact same instant.',
};

export class VacuumDropLabScene extends SimScene {
  static WIDTH = W;
  static HEIGHT = H;
  static PORTRAIT_HEIGHT = H;
  static CONTINUOUS = false;
  static CONTROLS_IN_SIGHT = true;
  static SETTING = 'lab';
  static IRIS = false;
  static BEAT_STEP_MAP = [one(0), one(1), one(2), one(3)];
  static ARIA_LABEL = 'Twin glass drop tubes on a lab bench holding a flat paper sheet and a crumpled paper ball of equal mass (5 grams), plus an airless Moon hammer-and-feather drop test.';
  static CONTROLS = [
    {
      id: 'test',
      type: 'segmented',
      label: 'Test',
      options: ['Ready', 'Air drop', 'No-air drop'],
      value: 'Ready',
    },
  ];

  static EPISODE_STATES = {
    'setup-vacuum': {
      beat: 0,
      params: { test: 'Ready' },
      interactiveControls: [],
      ariaLabel: { en: 'Both glass tubes have all air pumped out. The flat paper sheet and crumpled paper ball of equal mass (5 grams) wait poised at the same height.' },
    },
    'observe-vacuum-lab': {
      beat: 1,
      params: { test: 'Ready' },
      interactiveControls: ['test'],
      ariaLabel: { en: 'Both tubes are pumped out. Choose No-air drop or tap the tubes to release the flat sheet and crumpled ball together.' },
      observations: { test: { ...OBS_TUBES } },
    },
    'summary-vacuum': {
      beat: 1,
      params: { test: 'No-air drop' },
      interactiveControls: [],
      ariaLabel: { en: 'In the airless tubes, the flat sheet and crumpled ball fall side by side and land at the exact same instant.' },
    },
    'summary-air-forces': {
      beat: 2,
      params: { test: 'Air drop' },
      interactiveControls: [],
      ariaLabel: { en: 'In air, Earth pulls both 5-gram pieces down equally, while upward air resistance slows the wide flat sheet so the crumpled ball lands first.' },
    },
    'coach-shape-lab': {
      beat: 1,
      params: { test: 'Ready' },
      interactiveControls: ['test'],
      ariaLabel: { en: 'Compare the wide flat sheet and compact ball with all air removed. Choose No-air drop to test if compact shape still wins.' },
      observations: {
        test: {
          ...OBS_TUBES,
          'No-air drop': 'With zero air, the compact ball does not beat the flat sheet — both land at the exact same instant.',
        },
      },
    },
    'coach-gravity-lab': {
      beat: 1,
      params: { test: 'Ready' },
      interactiveControls: ['test'],
      ariaLabel: { en: 'Test whether pumping out air removes gravity. Choose No-air drop to see if the pieces float or fall.' },
      observations: {
        test: {
          ...OBS_TUBES,
          'No-air drop': 'Neither piece floats — Earth still pulls both straight down to the bottom even with zero air inside the tubes.',
        },
      },
    },
    'coach-mass-lab': {
      beat: 1,
      params: { test: 'Ready' },
      interactiveControls: ['test'],
      ariaLabel: { en: 'Both pieces have the exact same mass (5 grams). Choose No-air drop to watch them fall together.' },
      observations: {
        test: {
          ...OBS_TUBES,
          'No-air drop': 'Crumpling changes shape, not mass (both stay 5 grams), and with no air both fall side by side and land together.',
        },
      },
    },
    'setup-moon-drop': {
      beat: 3,
      params: { test: 'Ready' },
      interactiveControls: [],
      ariaLabel: { en: 'On the airless Moon, a heavy metal hammer and a light bird feather wait side by side at the same height.' },
    },
    'coach-moon-lab': {
      beat: 3,
      params: { test: 'Ready' },
      interactiveControls: ['test'],
      ariaLabel: { en: 'Test dropping a heavy hammer and a light feather on the airless Moon. Choose No-air drop.' },
      observations: { test: { ...OBS_MOON } },
    },
  };

  constructor(container, config) {
    super(container, config);
    this._test = 'Ready';
    this._stateId = 'setup-vacuum';
    this._animT = 0;
  }

  _targetDur() {
    if (this._test === 'Air drop' && !this._isMoon()) return AIR_DROP_DUR;
    if (this._test === 'No-air drop') return this._isMoon() ? MOON_DROP_DUR : VAC_DROP_DUR;
    return 0;
  }

  _isMoon() {
    return this.stage === 3 || this._stateId === 'setup-moon-drop' || this._stateId === 'coach-moon-lab';
  }

  enter(stage) {
    this._stateId = stage === 0
      ? 'setup-vacuum'
      : stage === 2
        ? 'summary-air-forces'
        : stage === 3
          ? 'setup-moon-drop'
          : 'observe-vacuum-lab';
    if (stage === 2) this._test = 'Air drop';
    else if (stage === 1 && !this._episodeInteractiveControls) this._test = 'No-air drop';
    else this._test = 'Ready';
    const td = this._targetDur();
    const settled = td <= 0 || this._stateId.startsWith('summary-') || reducedMotion() || dur(td) <= 0;
    this._animT = settled ? td : 0;
    if (this._animT < td) this.animateFor?.(Math.round((td + 0.25) * 1000));
  }

  applyEpisodeStateCustom(stateId) {
    this._stateId = stateId;
    const td = this._targetDur();
    const settled = td <= 0 || stateId.startsWith('summary-') || reducedMotion() || dur(td) <= 0;
    this._animT = settled ? td : 0;
    if (this._animT < td) this.animateFor?.(Math.round((td + 0.25) * 1000));
  }

  getControlValue(id) {
    return id === 'test' ? this._test : super.getControlValue(id);
  }

  onControlChange(id, v) {
    if (id !== 'test') return;
    if (!this._applyingEpisodeState && !this._guard('test')) return;
    this._test = String(v);
    const td = this._targetDur();
    const settled = td <= 0
      || (this._applyingEpisodeState && this._test !== 'Ready')
      || reducedMotion()
      || dur(td) <= 0;
    this._animT = settled ? td : 0;
    if (this._animT < td) this.animateFor?.(Math.round((td + 0.25) * 1000));
    this.requestUiUpdate?.();
  }

  pointerDown(p) {
    if (!p || !this._guard('test')) return false;
    if (p.x < 10 || p.x > W - 10 || p.y < 10 || p.y > H - 10) return false;
    const next = this._test === 'No-air drop' ? 'Ready' : 'No-air drop';
    this._test = next;
    const td = this._targetDur();
    const settled = td <= 0 || reducedMotion() || dur(td) <= 0;
    this._animT = settled ? td : 0;
    this.recordObservation('test', next);
    if (this._animT < td) this.animateFor?.(Math.round((td + 0.25) * 1000));
    this.requestUiUpdate?.();
    return true;
  }

  update(d) {
    const td = this._targetDur();
    if (td > 0 && this._animT < td) {
      this._animT = Math.min(td, this._animT + d);
    }
  }

  busy() {
    const td = this._targetDur();
    return td > 0 && this._animT < td;
  }

  draw(ctx, c) {
    if (this._isMoon()) {
      this._drawMoonDrop(ctx, c);
      return;
    }
    this._drawTubeLab(ctx, c);
  }

  _drawTubeLab(ctx, c) {
    const isAir = this._test === 'Air drop';
    const isVacDrop = this._test === 'No-air drop';
    const hasDropped = isAir || isVacDrop;
    const isVacTube = !isAir;
    const isSetup = this._stateId === 'setup-vacuum' && !hasDropped;

    // 1. Lab bench backdrop
    drawBackdrop(ctx, c, 'lab', { t: 0 });
    drawFloor(ctx, c, FLOOR_Y);
    drawBench(ctx, c, 24, W - 24, BENCH_Y);

    // 2. Twin glass drop tubes
    const tubes = drawTwinDropTubes(ctx, c, {
      cx: TUBES_CX,
      gap: TUBES_GAP,
      topY: TUBE_TOP,
      w: TUBE_W,
      h: TUBE_H,
      left: {
        vacuum: isVacTube,
        pressure: isVacTube ? 0 : 1,
        valveSide: -1,
        showValve: true,
        label: isVacTube ? 'No air' : 'Air',
        labelSize: 18,
        seed: 11,
      },
      right: {
        vacuum: isVacTube,
        pressure: isVacTube ? 0 : 1,
        valveSide: 1,
        showValve: true,
        label: isVacTube ? 'No air' : 'Air',
        labelSize: 18,
        seed: 29,
      },
    });

    const leftCx = TUBES_CX - TUBES_GAP / 2;
    const rightCx = TUBES_CX + TUBES_GAP / 2;
    const li = tubes.left.interior;
    const ri = tubes.right.interior;

    // 3. Object motion (pause mid-fall on force-summary states so arrows attach directly to falling objects)
    const showAirForces = this._stateId === 'summary-air-forces' && isAir;
    const showVacForces = this._stateId === 'summary-vacuum' && isVacDrop;
    const isForceSummary = showAirForces || showVacForces;
    const t = showAirForces
      ? AIR_SUMMARY_T
      : showVacForces
        ? VAC_SUMMARY_T
        : (hasDropped ? this._animT : 0);
    const sheetSt = hasDropped
      ? dropFallStep(t, { vacuum: isVacTube, kind: 'sheet', fallTime: FALL_TIME })
      : { yNorm: 0, flutter: 0, swayX: 0, landed: false };
    const ballSt = hasDropped
      ? dropFallStep(t, { vacuum: isVacTube, kind: 'ball', fallTime: FALL_TIME })
      : { yNorm: 0, flutter: 0, swayX: 0, landed: false };

    const maxSway = li.w * 0.5 - 28;
    const sheetX = leftCx + clamp(sheetSt.swayX, -maxSway, maxSway);
    const sheetY = li.yAt(sheetSt.yNorm);
    const ballX = rightCx;
    const ballY = ri.yAt(ballSt.yNorm);

    // Subtle fall-path trails on force-summary states so mid-fall pause reads clearly
    if (isForceSummary) {
      ctx.save();
      ctx.setLineDash([4, 5]);
      ctx.lineWidth = 2;
      ctx.strokeStyle = alpha(c.labelMuted, 0.45);
      ctx.beginPath();
      ctx.moveTo(leftCx, li.topDropY);
      ctx.lineTo(sheetX, sheetY - 10);
      ctx.moveTo(rightCx, ri.topDropY);
      ctx.lineTo(ballX, ballY - 12);
      ctx.stroke();
      ctx.restore();
    }

    // 4. Flat sheet & crumpled ball
    drawFlatPaperSheet(ctx, c, { x: sheetX, y: sheetY, w: 46, h: 12, flutter: sheetSt.flutter });
    drawCrumpledPaperBall(ctx, c, { x: ballX, y: ballY, r: 12 });

    // 5. Force arrows attached directly to the mid-fall objects on force-summary states
    if (showAirForces) {
      // Equal downward Earth pulls attached to both objects
      drawArrow(ctx, c, {
        x: sheetX, y: sheetY + 8, angle: Math.PI / 2, length: 48, kind: 'gravity', width: 8, dot: true,
      });
      drawArrow(ctx, c, {
        x: ballX, y: ballY + 10, angle: Math.PI / 2, length: 48, kind: 'gravity', width: 8, dot: true,
      });
      // Strong upward air drag on wide flat sheet, tiny upward drag on compact ball
      drawArrow(ctx, c, {
        x: sheetX, y: sheetY - 8, angle: -Math.PI / 2, length: 34, kind: 'drag', width: 8, dot: true,
      });
      this._drawShortUpArrow(ctx, c, ballX, ballY - 10, 14, arrowCol(c, 'drag'));
      drawBadgePill(ctx, c, 'Air drag', 66, 158, {
        bg: c.bgSurface, rim: arrowCol(c, 'drag'), size: 17, frame: FRAME,
      });
      drawBadgePill(ctx, c, "Earth's pull", W - 72, 158, {
        bg: c.bgSurface, rim: arrowCol(c, 'gravity'), size: 17, frame: FRAME,
      });
    } else if (showVacForces) {
      drawArrow(ctx, c, {
        x: sheetX, y: sheetY + 8, angle: Math.PI / 2, length: 48, kind: 'gravity', width: 8, dot: true,
      });
      drawArrow(ctx, c, {
        x: ballX, y: ballY + 10, angle: Math.PI / 2, length: 48, kind: 'gravity', width: 8, dot: true,
      });
      drawBadgePill(ctx, c, 'Equal pull', W / 2, sheetY + 30, {
        bg: c.bgSurface, rim: arrowCol(c, 'gravity'), size: 17, frame: FRAME,
      });
    }

    // 6. Side labels (clear of valves and tubes)
    drawBadgePill(ctx, c, 'Sheet', 56, 120, { bg: c.raised, size: 18, frame: FRAME });
    drawBadgePill(ctx, c, 'Ball', W - 56, 120, { bg: c.raised, size: 18, frame: FRAME });

    // 7. Landing markers & verdict (NEVER shown in setup or Ready)
    if (isForceSummary) {
      drawBadgePill(
        ctx,
        c,
        showVacForces ? 'Equal pull — land at same instant!' : 'Air drag slows flat sheet',
        W / 2,
        318,
        { bg: showVacForces ? c.s3 : c.accent, size: 19, frame: FRAME },
      );
    } else if (hasDropped) {
      const ballLandT = isVacTube ? FALL_TIME : FALL_TIME * 1.07;
      const sheetLandT = isVacTube ? FALL_TIME : 1.44;
      const ballA = ballSt.landed ? clamp01((t - ballLandT + 0.05) / 0.12) : 0;
      const sheetA = sheetSt.landed ? clamp01((t - sheetLandT + 0.05) / 0.12) : 0;

      if (ballA > 0.05) {
        ctx.save();
        ctx.globalAlpha = ballA;
        ctx.strokeStyle = c.s3;
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(rightCx - 24, ri.floorY + 10);
        ctx.lineTo(rightCx + 24, ri.floorY + 10);
        ctx.stroke();
        ctx.restore();
        if (isAir) {
          drawBadgePill(ctx, c, '1st', rightCx, ri.floorY - 40, { bg: c.s3, size: 20, alpha: ballA, frame: FRAME });
        }
      }
      if (sheetA > 0.05) {
        ctx.save();
        ctx.globalAlpha = sheetA;
        ctx.strokeStyle = isVacTube ? c.s3 : c.s8;
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(leftCx - 24, li.floorY + 10);
        ctx.lineTo(leftCx + 24, li.floorY + 10);
        ctx.stroke();
        ctx.restore();
        if (isAir) {
          drawBadgePill(ctx, c, '2nd', leftCx, li.floorY - 40, { bg: c.s8, size: 20, alpha: sheetA, frame: FRAME });
        }
      }
      if (isVacTube && ballA > 0.05 && sheetA > 0.05) {
        drawBadgePill(ctx, c, 'Same instant!', W / 2, 318, {
          bg: c.s3, size: 20, alpha: Math.min(ballA, sheetA), frame: FRAME,
        });
      } else if (isAir && sheetA > 0.05) {
        drawBadgePill(ctx, c, 'Air slows flat sheet', W / 2, 318, {
          bg: c.accent, size: 20, alpha: sheetA, frame: FRAME,
        });
      }
    } else if (isSetup || !this._guard('test')) {
      drawBadgePill(ctx, c, 'Same mass (5 grams)', W / 2, 318, { bg: c.gold, size: 17, frame: FRAME });
    } else {
      drawBadgePill(ctx, c, 'Tap tubes or choose No-air drop', W / 2, 318, {
        bg: c.bgSurface, rim: c.accent, size: 17, frame: FRAME,
      });
    }

    // 8. Top banner (non-spoiling on Ready/setup)
    const topText = isVacDrop
      ? 'No air: both fall side by side'
      : isAir
        ? 'With air: ball lands first'
        : 'Pumped-out tubes — 5 grams each';
    const topRim = isVacDrop ? c.s3 : isAir ? c.accent : c.stroke;
    drawBadgePill(ctx, c, topText, W / 2, 18, {
      bg: c.bgSurface, rim: topRim, size: 17, frame: FRAME,
    });

    drawVignette(ctx, c, 0.55);
  }

  _drawShortUpArrow(ctx, c, x, y, len, col) {
    const rim = darken(col, 0.46);
    const hl = Math.min(len * 0.65, 8);
    const hw = Math.min(len * 0.7, 8);
    const w = Math.min(len * 0.44, 6);
    const tipY = y - len;
    const baseY = tipY + hl;
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x - w / 2, y);
    ctx.lineTo(x - w / 2, baseY);
    ctx.lineTo(x - hw, baseY);
    ctx.lineTo(x, tipY);
    ctx.lineTo(x + hw, baseY);
    ctx.lineTo(x + w / 2, baseY);
    ctx.lineTo(x + w / 2, y);
    ctx.closePath();
    ctx.fillStyle = col;
    ctx.fill();
    ctx.strokeStyle = rim;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, y, 3.5, 0, Math.PI * 2);
    ctx.fillStyle = darken(col, 0.25);
    ctx.fill();
    ctx.strokeStyle = rim;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }

  _drawMoonHammer(ctx, c, x, y) {
    const headBase = darken(c.waste, 0.22);
    const headLight = lighten(c.waste, 0.34);
    const headDark = darken(c.waste, 0.44);
    const wood = c.gold;
    const woodDark = darken(c.gold, 0.32);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.22);

    // Tapered handle with grip bands
    ctx.beginPath();
    ctx.moveTo(-4.5, -12);
    ctx.lineTo(4.5, -12);
    ctx.lineTo(6, 24);
    ctx.quadraticCurveTo(0, 28, -6, 24);
    ctx.closePath();
    ctx.fillStyle = wood;
    ctx.fill();
    ctx.strokeStyle = c.stroke;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Handle side shadow & rubber grip wrap
    ctx.fillStyle = alpha(woodDark, 0.42);
    ctx.fillRect(0.5, -10, 4, 33);
    ctx.fillStyle = headDark;
    ctx.fillRect(-5.5, 10, 11, 13);
    ctx.strokeStyle = lighten(headDark, 0.28);
    ctx.lineWidth = 2;
    for (const gy of [13.5, 19]) {
      ctx.beginPath();
      ctx.moveTo(-4.5, gy);
      ctx.lineTo(4.5, gy);
      ctx.stroke();
    }

    // Metallic collar
    ctx.fillStyle = headDark;
    ctx.fillRect(-6, -15, 12, 5);

    // Geological hammer head (flat strike face left + tapered pick/peen right)
    ctx.beginPath();
    ctx.moveTo(-24, -25);
    ctx.lineTo(9, -25);
    ctx.quadraticCurveTo(20, -24, 26, -16);
    ctx.quadraticCurveTo(18, -13, 9, -12);
    ctx.lineTo(-24, -12);
    ctx.quadraticCurveTo(-27, -18.5, -24, -25);
    ctx.closePath();
    ctx.fillStyle = headBase;
    ctx.fill();
    ctx.strokeStyle = c.stroke;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Top metallic highlight bevel
    ctx.beginPath();
    ctx.moveTo(-22, -23);
    ctx.lineTo(9, -23);
    ctx.quadraticCurveTo(16, -22, 22, -17);
    ctx.strokeStyle = headLight;
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.restore();
  }

  _drawMoonFeather(ctx, c, x, y) {
    const dark = luma(c.bgDeep) < 0.5;
    const vaneLight = dark ? c.label : c.bgSurface;
    const vaneShade = darken(vaneLight, 0.16);
    const quillCol = dark ? darken(c.label, 0.32) : darken(c.labelMuted, 0.18);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.18);

    // Upper & lower curved feather vane with natural barb notches
    ctx.beginPath();
    ctx.moveTo(-24, 2);
    ctx.quadraticCurveTo(-11, -15, 7, -14);
    ctx.lineTo(10, -9);
    ctx.lineTo(14, -12);
    ctx.quadraticCurveTo(25, -11, 31, -3);
    ctx.quadraticCurveTo(22, 7, 5, 9);
    ctx.lineTo(1, 5);
    ctx.lineTo(-3, 8.5);
    ctx.quadraticCurveTo(-16, 8, -24, 2);
    ctx.closePath();
    ctx.fillStyle = vaneLight;
    ctx.fill();

    // Lower vane soft shading
    ctx.beginPath();
    ctx.moveTo(-22, 2);
    ctx.quadraticCurveTo(4, -2, 29, -3);
    ctx.quadraticCurveTo(20, 7, 5, 8.5);
    ctx.quadraticCurveTo(-13, 8, -22, 2);
    ctx.closePath();
    ctx.fillStyle = vaneShade;
    ctx.fill();

    // Crisp outer contour
    ctx.beginPath();
    ctx.moveTo(-24, 2);
    ctx.quadraticCurveTo(-11, -15, 7, -14);
    ctx.lineTo(10, -9);
    ctx.lineTo(14, -12);
    ctx.quadraticCurveTo(25, -11, 31, -3);
    ctx.quadraticCurveTo(22, 7, 5, 9);
    ctx.lineTo(1, 5);
    ctx.lineTo(-3, 8.5);
    ctx.quadraticCurveTo(-16, 8, -24, 2);
    ctx.closePath();
    ctx.strokeStyle = c.stroke;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Subtle barb texture lines
    ctx.strokeStyle = alpha(c.stroke, 0.35);
    ctx.lineWidth = 2;
    for (const bx of [-12, -4, 4, 13]) {
      ctx.beginPath();
      ctx.moveTo(bx, -1);
      ctx.lineTo(bx + 4, -10);
      ctx.moveTo(bx, 0);
      ctx.lineTo(bx + 3, 6.5);
      ctx.stroke();
    }

    // Curved central quill (rachis)
    ctx.beginPath();
    ctx.moveTo(-30, 5.5);
    ctx.quadraticCurveTo(-2, -1, 29, -3);
    ctx.strokeStyle = quillCol;
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.restore();
  }

  _drawMoonDrop(ctx, c) {
    const isDrop = this._test === 'No-air drop';
    const t = isDrop ? this._animT : 0;
    const u = isDrop ? clamp01(t / MOON_FALL_TIME) : 0;
    const yNorm = u * u;
    const landed = isDrop && t >= MOON_FALL_TIME;

    // 1. Airless lunar sky, distant Earth, lunar ridge, & foreground Moon surface
    drawSpaceBackdrop(ctx, c, { x: 0, y: 0, w: W, h: H, stars: 56, seed: 91 });

    // Distant Earth in the lunar sky (Apollo 15 view, clear of the release bar)
    ctx.save();
    const ex = 114;
    const ey = 76;
    const er = 21;
    ctx.beginPath();
    ctx.arc(ex, ey, er + 6, 0, Math.PI * 2);
    ctx.fillStyle = alpha(c.s1, 0.16);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(ex, ey, er, 0, Math.PI * 2);
    ctx.fillStyle = c.s1;
    ctx.fill();
    // Subtle cloud swirls & land patch
    ctx.save();
    ctx.clip();
    ctx.fillStyle = alpha(c.s3, 0.55);
    ctx.beginPath();
    ctx.ellipse(ex - 7, ey - 4, 11, 7, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = alpha(c.bgSurface, 0.65);
    ctx.beginPath();
    ctx.ellipse(ex + 6, ey + 6, 13, 5, 0.25, 0, Math.PI * 2);
    ctx.fill();
    // Day/night terminator shadow
    ctx.fillStyle = alpha(c.bgDeep, 0.45);
    ctx.beginPath();
    ctx.arc(ex + 12, ey + 6, er, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = alpha(lighten(c.s1, 0.35), 0.7);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(ex, ey, er, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Distant lunar mountain ridge behind foreground ground
    const groundY = 260;
    ctx.save();
    ctx.fillStyle = darken(c.waste, 0.32);
    ctx.beginPath();
    ctx.moveTo(0, groundY);
    ctx.quadraticCurveTo(120, groundY - 46, 250, groundY - 18);
    ctx.quadraticCurveTo(360, groundY - 52, 480, groundY - 22);
    ctx.quadraticCurveTo(590, groundY - 42, W, groundY - 6);
    ctx.lineTo(W, H);
    ctx.lineTo(0, H);
    ctx.closePath();
    ctx.fill();

    // Foreground curved grey Moon surface
    ctx.fillStyle = c.waste;
    ctx.beginPath();
    ctx.moveTo(0, groundY + 10);
    ctx.quadraticCurveTo(W / 2, groundY - 14, W, groundY + 10);
    ctx.lineTo(W, H);
    ctx.lineTo(0, H);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = lighten(c.waste, 0.25);
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Subtle lunar craters with lit rim
    for (const [cx, cy, rx, ry] of [[112, 290, 26, 7], [546, 294, 32, 8], [344, 304, 20, 6]]) {
      ctx.fillStyle = darken(c.waste, 0.22);
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = alpha(lighten(c.waste, 0.3), 0.55);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(cx, cy + 1, rx * 0.9, ry * 0.85, 0, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    }
    ctx.restore();

    const topY = 98;
    const botY = groundY - 18;
    const curY = topY + yNorm * (botY - topY);
    const hammerX = 256;
    const featherX = 424;

    // Shared drop-zone alignment frame & vertical guides
    ctx.save();
    // Horizontal level bar tracking both objects side-by-side
    ctx.setLineDash([6, 5]);
    ctx.strokeStyle = alpha(c.s3, isDrop ? 0.72 : 0.45);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(hammerX, curY);
    ctx.lineTo(featherX, curY);
    ctx.stroke();

    // Dashed vertical drop guides
    ctx.setLineDash([5, 6]);
    ctx.strokeStyle = alpha(c.glass, 0.48);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(hammerX, topY);
    ctx.lineTo(hammerX, botY);
    ctx.moveTo(featherX, topY);
    ctx.lineTo(featherX, botY);
    ctx.stroke();
    ctx.setLineDash([]);

    // Release-height bar across both objects
    ctx.strokeStyle = alpha(c.glass, 0.72);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(hammerX - 24, topY);
    ctx.lineTo(featherX + 24, topY);
    ctx.stroke();

    // Center vacuum-drop scale ruler ticks
    ctx.strokeStyle = alpha(c.glass, 0.42);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(W / 2, topY + 6);
    ctx.lineTo(W / 2, botY);
    ctx.stroke();
    for (const frac of [0.25, 0.5, 0.75]) {
      const ty = topY + frac * (botY - topY);
      ctx.beginPath();
      ctx.moveTo(W / 2 - 7, ty);
      ctx.lineTo(W / 2 + 7, ty);
      ctx.stroke();
    }

    // Strobe dots showing identical u^2 positions during drop
    if (isDrop) {
      for (const su of [0.25, 0.5, 0.75]) {
        if (u > su) {
          const sy = topY + su * su * (botY - topY);
          ctx.fillStyle = alpha(c.s3, 0.6);
          ctx.beginPath();
          ctx.arc(hammerX, sy, 3.5, 0, Math.PI * 2);
          ctx.arc(featherX, sy, 3.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    ctx.restore();

    // Central vacuum indicator badge (anchors the hero zone cleanly)
    drawBadgePill(ctx, c, 'No air', W / 2, 178, {
      bg: c.bgSurface, rim: c.glass, size: 17, frame: FRAME,
    });

    // Draw polished hammer & feather side by side
    this._drawMoonHammer(ctx, c, hammerX, curY);
    this._drawMoonFeather(ctx, c, featherX, curY);

    // Simultaneous landing ticks on lunar ground
    if (landed) {
      ctx.save();
      ctx.strokeStyle = c.s3;
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(hammerX - 24, groundY + 4);
      ctx.lineTo(hammerX + 24, groundY + 4);
      ctx.moveTo(featherX - 24, groundY + 4);
      ctx.lineTo(featherX + 24, groundY + 4);
      ctx.stroke();
      ctx.restore();
    }

    // Side labels
    drawBadgePill(ctx, c, 'Metal hammer', 102, 144, { bg: c.bgSurface, rim: c.gold, size: 18, frame: FRAME });
    drawBadgePill(ctx, c, 'Bird feather', W - 102, 144, { bg: c.bgSurface, rim: c.stroke, size: 18, frame: FRAME });

    // Top banner & bottom cue/verdict
    const isAirNotice = this._test === 'Air drop';
    drawBadgePill(
      ctx,
      c,
      isDrop
        ? 'Airless Moon: both land together'
        : isAirNotice
          ? 'The Moon has no air — choose No-air drop'
          : 'Airless Moon: same starting height',
      W / 2,
      22,
      { bg: c.bgSurface, rim: isDrop ? c.s3 : isAirNotice ? c.accent : c.stroke, size: 18, frame: FRAME },
    );

    if (landed) {
      drawBadgePill(ctx, c, 'Same instant on the Moon!', W / 2, 314, {
        bg: c.s3, size: 19, frame: FRAME,
      });
    } else if (this._guard('test')) {
      drawBadgePill(ctx, c, 'Tap Moon or choose No-air drop', W / 2, 314, {
        bg: c.bgSurface, rim: c.accent, size: 17, frame: FRAME,
      });
    } else {
      drawBadgePill(ctx, c, 'Airless Moon — released together', W / 2, 314, {
        bg: c.bgSurface, rim: c.stroke, size: 17, frame: FRAME,
      });
    }
  }
}
