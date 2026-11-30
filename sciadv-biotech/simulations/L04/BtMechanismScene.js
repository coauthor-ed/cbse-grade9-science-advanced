// BtMechanismScene.js - L04 blk-l04-s03 (3-beat POE explain + WORLDS + breakIt bi-bt-safe)
// & blk-l04-d01 (1-beat detour, world: "human-gut").
// B0: Bt cotton plant + zoomed leaf cell building inactive Bt toxin crystals inside leaves (never sprayed).
// B1: cast drawGutCrossSection (alkaline midgut dissolves crystals -> binds Y-receptors -> opens pores) + sick caterpillar.
// B2 / d01: acidic human gut lacking matching receptor keeps crystals inactive and wall intact (poresOpen: 0).
// CONTINUOUS = false; host CONTROLS only (Feed leaf, Gut pH, Receptor — zero duplicate canvas button!).
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  mix, darken, inkOn, pill, drawBackdrop, drawCard,
  clamp01, lerp, inOutSine, rr,
} from 'simulations/base/kit/SimLook.js';
import {
  bioPalette, cushionBody, cushionPath,
  drawScaleBadge, drawProcessArrow, drawCottonPlant, drawCaterpillar,
  drawGutCrossSection, drawDnaStrand,
} from '../shared/index.js';

const W = 680;
const H = 340;

const MAP_3 = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
];

const MAP_2 = [
  [{ idx: 3, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
];

const MAP_1 = [
  [{ idx: 2, dwellMs: null }],
];

const CRYSTAL_SPOTS = [0.22, 0.5, 0.78];

export class BtMechanismScene extends SimScene {
  static WIDTH = W;
  static HEIGHT = H;
  static VISUAL_PROFILE = 'rich';
  static SETTING = 'lab';
  static CONTINUOUS = false;
  static CONTROLS_IN_SIGHT = true;
  static NOTE_STAGE = -1;
  static BEAT_STEP_MAP = MAP_3;
  static BEAT_MAPS = {
    3: MAP_3,
    2: MAP_2,
    1: MAP_1,
    [Number.MAX_SAFE_INTEGER]: MAP_1,
  };
  static ARIA_LABEL = 'Bt mechanism simulation showing cotton leaf cells building inactive Bt toxin crystals, an alkaline bollworm midgut where crystals dissolve, bind specific gut-wall receptors, and open pores, and an acidic human gut without those receptors where crystals pass harmlessly over an intact wall.';
  static CONTROLS = [
    { type: 'button', id: 'feed', label: 'Feed leaf' },
    {
      type: 'segmented',
      id: 'gutPh',
      label: 'pH',
      options: [
        { value: 'alkaline', label: 'Alkaline' },
        { value: 'acidic', label: 'Acidic' },
      ],
      value: 'alkaline',
    },
    {
      type: 'segmented',
      id: 'receptorSite',
      label: 'Receptor',
      options: [
        { value: 'present', label: 'Yes' },
        { value: 'absent', label: 'No' },
      ],
      value: 'present',
    },
  ];
  static WORLDS = {
    'bollworm-gut': {
      label: { en: 'Bollworm gut' },
      params: { alkaline: 1, receptor: 1 },
    },
    'human-gut': {
      label: { en: 'Human gut' },
      params: { alkaline: 0, receptor: 0 },
    },
  };

  constructor(container, config) {
    super(container, config);
    this._alkaline = 1;
    this._receptor = 1;
    this._viewMode = 'leaf'; // 'leaf' on B0 until user feeds/switches world; 'gut' on B1/B2/d01
    this._worldPinned = null;
    this._animT = 0;
    this._animDur = 1.9;
  }

  noteRows() { return []; }

  narrParts() {
    return {
      // B0
      'bt-leaf': [16, 46, 246, 282],
      'toxin-crystal': [276, 46, 388, 172],
      // B1
      'alkaline-gut': [20, 82, 444, 106],
      'gut-receptor': [20, 162, 444, 58],
      'gut-pores': [20, 182, 444, 94],
      // B2 & d01
      'human-gut': [20, 82, 444, 106],
      'intact-wall': [20, 176, 444, 100],
    };
  }

  _poresOpen() {
    return (this._alkaline === 1 && this._receptor === 1) ? 1 : 0;
  }

  _syncHostWorld(worldId) {
    if (this.currentWorld?.() !== worldId) {
      const params = BtMechanismScene.WORLDS[worldId]?.params;
      this.worldChanged?.(worldId, params);
    }
  }

  enter(stage) {
    this._animT = 0;
    this._animDur = 2.0;
    if (this._worldPinned === 'human-gut' && this.beatCount <= 1) {
      this._viewMode = 'gut';
      this._alkaline = 0;
      this._receptor = 0;
      this._syncHostWorld('human-gut');
    } else if (stage === 0) {
      this._viewMode = 'leaf';
      this._alkaline = 1;
      this._receptor = 1;
      this._syncHostWorld('bollworm-gut');
    } else if (stage === 1) {
      this._viewMode = 'gut';
      this._alkaline = 1;
      this._receptor = 1;
      this._syncHostWorld('bollworm-gut');
    } else {
      this._viewMode = 'gut';
      this._alkaline = 0;
      this._receptor = 0;
      this._syncHostWorld('human-gut');
    }
    this.animateFor(2350);
    this.requestUiUpdate?.();
  }

  applyWorldParams(params, worldId) {
    if (!params && !worldId) return;
    if (worldId) this._worldPinned = worldId;
    if (params && params.alkaline !== undefined) {
      this._alkaline = Number(params.alkaline) ? 1 : 0;
    } else if (worldId === 'human-gut') {
      this._alkaline = 0;
    } else if (worldId === 'bollworm-gut') {
      this._alkaline = 1;
    }
    if (params && params.receptor !== undefined) {
      this._receptor = Number(params.receptor) ? 1 : 0;
    } else if (worldId === 'human-gut') {
      this._receptor = 0;
    } else if (worldId === 'bollworm-gut') {
      this._receptor = 1;
    }
    this._viewMode = 'gut';
    this._animT = 0;
    this._animDur = 2.0;
    this.animateFor(2350);
    this.requestUiUpdate?.();
  }

  worldValues() {
    return {
      ...super.worldValues(),
      alkaline: this._alkaline,
      receptor: this._receptor,
      poresOpen: this._poresOpen(),
    };
  }

  getControlValue(id) {
    if (id === 'gutPh') return this._alkaline ? 'alkaline' : 'acidic';
    if (id === 'receptorSite') return this._receptor ? 'present' : 'absent';
    return super.getControlValue(id);
  }

  onControlChange(id, val) {
    if (!this._guard(id)) return;
    if (id === 'feed') {
      if (this._viewMode === 'leaf') this._viewMode = 'gut';
      this._animT = 0;
      this._animDur = 2.0;
      this.animateFor(2350);
      this.requestUiUpdate?.();
    } else if (id === 'gutPh') {
      this._alkaline = val === 'acidic' ? 0 : 1;
      this._viewMode = 'gut';
      this._animT = 0;
      this._animDur = 1.8;
      this.animateFor(2150);
      this.requestUiUpdate?.();
    } else if (id === 'receptorSite') {
      this._receptor = val === 'absent' ? 0 : 1;
      this._viewMode = 'gut';
      this._animT = 0;
      this._animDur = 1.8;
      this.animateFor(2150);
      this.requestUiUpdate?.();
    }
  }

  update(dt) {
    if (this._animT < this._animDur) {
      this._animT = Math.min(this._animDur, this._animT + dt);
    }
  }

  busy() {
    return this._animT < this._animDur;
  }

  testState() {
    const pores = this._poresOpen();
    return {
      stage: this.stage,
      viewMode: this._viewMode,
      alkaline: this._alkaline,
      receptor: this._receptor,
      poresOpen: pores,
      world: (this._alkaline && this._receptor) ? 'bollworm-gut' : (!this._alkaline && !this._receptor ? 'human-gut' : 'custom'),
      sprayed: false,
    };
  }

  draw(ctx, c) {
    const pal = bioPalette(c);
    drawBackdrop(ctx, c, 'lab', { t: 0 });
    drawScaleBadge(ctx, 18, 22, 26, { label: 'Zoomed in' }, c);

    if (this._viewMode === 'leaf') {
      this._drawLeafStage(ctx, c, pal);
    } else {
      this._drawGutStage(ctx, c, pal);
    }
  }

  _drawLeafStage(ctx, c, pal) {
    const u = clamp01(this._animT / Math.max(0.01, this._animDur));
    const ease = inOutSine(u);

    // Top status pill clarifying built-in production (never sprayed)
    pill(ctx, c, 'Built inside leaf', 442, 22, {
      align: 'center',
      size: 26,
      bg: c.good,
      ink: inkOn(c, c.good),
    });

    // Left hero: cast Bt cotton plant glowing gently
    drawCard(ctx, c, 16, 46, 246, 282, 1, { accent: c.good });
    drawCottonPlant(ctx, 138, 278, 178, {
      damaged: 0,
      btGlow: true,
      sway: Math.sin(u * Math.PI * 2) * 0.35 * (1 - u),
      bolls: 4,
    }, c);
    pill(ctx, c, 'Bt cotton leaf', 139, 304, {
      align: 'center',
      size: 26,
      bg: c.good,
      ink: inkOn(c, c.good),
    });

    // Top-right card: zoomed leaf cell expressing Bt gene -> inactive Bt toxin crystals
    drawCard(ctx, c, 276, 46, 388, 172, 1, { accent: c.s7 });
    const cellX = 294;
    const cellY = 58;
    const cellW = 352;
    const cellH = 114;
    const cellBg = mix(pal.leaf, c.bgSurface, pal.day ? 0.72 : 0.78);
    cushionBody(ctx, cellX, cellY, cellW, cellH, 16, cellBg, {
      lw: 3,
      rimCol: darken(pal.leaf, 0.35),
      shade: 0.1,
    });

    // DNA snippet inside cell representing the bacterial Bt gene
    drawDnaStrand(ctx, cellX + 86, cellY + 56, 124, {
      height: 32,
      pairs: 6,
      geneRange: [0.22, 0.78],
      mode: 'helix',
      glow: true,
    }, c);

    // Arrow from gene to Bt toxin crystals
    drawProcessArrow(ctx, cellX + 158, cellY + 56, 52, {
      progress: clamp01(ease * 1.4),
      color: c.s7,
      width: 11,
    }, c);

    // Sparkling diamond Bt toxin crystals forming and moving smoothly
    const cSpots = [
      [cellX + 244, cellY + 34],
      [cellX + 286, cellY + 60],
      [cellX + 252, cellY + 86],
      [cellX + 316, cellY + 38],
    ];
    for (let i = 0; i < cSpots.length; i++) {
      const appear = inOutSine(clamp01((u - i * 0.1) / 0.45));
      const [bx, by] = cSpots[i];
      const dx = lerp(bx - 18, bx, appear);
      const dy = by + Math.sin(u * Math.PI * 2 + i) * 3 * (1 - u);
      const dr = 10 * Math.max(0.25, appear);
      ctx.save();
      ctx.globalAlpha = Math.max(0.2, appear);
      this._drawCrystalDiamond(ctx, dx, dy, dr, pal.btCrystal);
      ctx.restore();
    }

    pill(ctx, c, 'Bt gene', cellX + 86, cellY + 134, {
      align: 'center',
      size: 25,
      bg: c.s1,
      ink: inkOn(c, c.s1),
    });
    pill(ctx, c, 'Bt crystals', cellX + 270, cellY + 134, {
      align: 'center',
      size: 25,
      bg: c.s7,
      ink: inkOn(c, c.s7),
    });

    // Bottom-right: healthy caterpillar approaching Bt leaf
    drawCard(ctx, c, 276, 226, 388, 102, 1, {});
    const catX = lerp(552, 434, ease);
    drawCaterpillar(ctx, catX, 282, 122, { crawlT: u * 2.1, sickT: 0, facing: -1 }, c);
    pill(ctx, c, 'Eats Bt leaf', 572, 254, {
      align: 'center',
      size: 25,
      bg: c.raised,
      ink: c.label,
    });
  }

  _drawGutStage(ctx, c, pal) {
    const u = clamp01(this._animT / Math.max(0.01, this._animDur));
    const actionT = inOutSine(u);
    const alk = this._alkaline === 1;
    const rec = this._receptor === 1;
    const poresOpen = this._poresOpen() === 1;
    const isHuman = !alk && !rec;

    // Top status pill (clear, high-contrast inkOn)
    const statusText = poresOpen
      ? 'Alkaline · pores open'
      : isHuman
        ? (this.stage === 3 ? 'Built in leaf · acidic gut' : 'Human gut · wall safe')
        : !alk
          ? 'Acidic gut · wall safe'
          : 'No receptor · wall safe';
    const statusBg = poresOpen ? c.bad : c.good;
    pill(ctx, c, statusText, 446, 22, {
      align: 'center',
      size: 26,
      bg: statusBg,
      ink: inkOn(c, statusBg),
    });

    // Header label strip cleanly ABOVE cutaway lumen so no Bt crystal sits behind/clipped by pills
    const lumenTag = alk ? 'Alkaline gut' : (isHuman ? 'Acidic human gut' : 'Acidic gut');
    pill(ctx, c, lumenTag, 138, 62, {
      align: 'center',
      size: 25,
      bg: alk ? c.s7 : c.s2,
      ink: inkOn(c, alk ? c.s7 : c.s2),
    });

    if (rec) {
      pill(ctx, c, 'Receptor', 368, 62, {
        align: 'center',
        size: 25,
        bg: c.raised,
        ink: c.label,
      });
    } else {
      pill(ctx, c, 'No receptor', 368, 62, {
        align: 'center',
        size: 25,
        bg: c.raised,
        ink: c.label,
      });
    }

    // Left hero cutaway: cast drawGutCrossSection (+ exact handling of mixed breakIt states)
    const gx = 242;
    const gy = 181;
    const gw = 440;
    const gh = 186;
    if (alk && rec) {
      // Canonical bollworm midgut: alkaline, Y-receptors present, dissolves -> binds -> opens pores
      drawGutCrossSection(ctx, gx, gy, gw, {
        height: gh,
        acidic: false,
        actionT,
        showCrystals: true,
      }, c);
    } else if (!alk && !rec) {
      // Canonical human gut: acidic, no receptors, intact crystals drift harmlessly over sealed wall
      drawGutCrossSection(ctx, gx, gy, gw, {
        height: gh,
        acidic: true,
        actionT,
        showCrystals: true,
      }, c);
    } else {
      // Mixed breakIt states (alkaline + no receptor, OR acidic + receptor present)
      this._drawMixedGutCutaway(ctx, gx, gy, gw, gh, alk, rec, actionT, c, pal);
    }

    const wallTag = poresOpen ? 'Pores open' : 'Intact wall';
    const wallBg = poresOpen ? c.bad : c.good;
    pill(ctx, c, wallTag, 242, 256, {
      align: 'center',
      size: 26,
      bg: wallBg,
      ink: inkOn(c, wallBg),
    });

    // Right companion card: caterpillar response (dimmed in human-gut view per story-L04)
    drawCard(ctx, c, 476, 46, 188, 228, 1, { accent: poresOpen ? c.bad : c.good });
    const sickT = poresOpen ? inOutSine(clamp01((u - 0.35) / 0.65)) : 0;
    ctx.save();
    if (isHuman) ctx.globalAlpha = 0.32;
    drawCaterpillar(ctx, 570, 158, 118, {
      crawlT: poresOpen ? u * 0.6 : u * 1.8,
      sickT,
      facing: -1,
    }, c);
    ctx.restore();

    if (isHuman) {
      pill(ctx, c, this.stage === 3 ? 'Not sprayed' : 'Human safe', 570, 76, {
        align: 'center',
        size: 25,
        bg: c.good,
        ink: inkOn(c, c.good),
      });
      pill(ctx, c, this.stage === 3 ? 'Stays inactive' : 'Digested', 570, 248, {
        align: 'center',
        size: 25,
        bg: c.raised,
        ink: c.label,
      });
    } else {
      pill(ctx, c, poresOpen ? 'Feeding stops' : 'No harm', 570, 248, {
        align: 'center',
        size: 25,
        bg: poresOpen ? c.bad : c.good,
        ink: inkOn(c, poresOpen ? c.bad : c.good),
      });
    }

    // Bottom concise summary strip (3 chips showing pH, receptor, pores)
    const by = 308;
    pill(ctx, c, alk ? 'pH: Alkaline' : 'pH: Acidic', 124, by, {
      align: 'center',
      size: 25,
      bg: c.raised,
      ink: c.label,
    });
    pill(ctx, c, rec ? 'Receptor: Yes' : 'Receptor: No', 346, by, {
      align: 'center',
      size: 25,
      bg: c.raised,
      ink: c.label,
    });
    pill(ctx, c, poresOpen ? 'Pores: Open' : 'Pores: 0', 562, by, {
      align: 'center',
      size: 25,
      bg: poresOpen ? c.bad : c.good,
      ink: inkOn(c, poresOpen ? c.bad : c.good),
    });
  }

  _drawMixedGutCutaway(ctx, gx, gy, gw, gh, alk, rec, actionT, c, pal) {
    // Base sealed cutaway via cast helper (acidic=true keeps wall 100% sealed), then tint/overlay accurately
    const x0 = gx - gw / 2;
    const y0 = gy - gh / 2;
    const wallY = y0 + gh * 0.52;
    const cellW = gw / 5;

    // Draw cast cutaway with crystals hidden so we paint exact lumen colour + state
    drawGutCrossSection(ctx, gx, gy, gw, {
      height: gh,
      acidic: true,
      actionT: 0,
      showCrystals: false,
    }, c);

    ctx.save();
    rr(ctx, x0, y0, gw, gh, 14);
    ctx.clip();

    // Repaint upper lumen fill to match alkaline vs acidic pH
    ctx.fillStyle = alk ? pal.alkaline : pal.acidic;
    ctx.fillRect(x0, y0, gw, wallY - y0);

    // If receptors are present (acidic + receptor), draw empty Y-receptors on sealed cells
    if (rec) {
      ctx.strokeStyle = darken(pal.gutWall, 0.48);
      ctx.lineWidth = 2.8;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (let i = 0; i < 5; i++) {
        const rx = x0 + (i + 0.5) * cellW;
        ctx.beginPath();
        ctx.moveTo(rx, wallY);
        ctx.lineTo(rx, wallY - 10);
        ctx.moveTo(rx - 7, wallY - 16);
        ctx.lineTo(rx, wallY - 10);
        ctx.lineTo(rx + 7, wallY - 16);
        ctx.stroke();
      }
    }

    // Draw Bt particles:
    // - If alkaline + no receptor: crystals dissolve into active wedges that bounce off the receptor-free wall!
    // - If acidic + receptor: solid intact crystal diamonds drift safely right past empty receptors!
    for (let i = 0; i < CRYSTAL_SPOTS.length; i++) {
      if (alk) {
        const dissolve = clamp01((actionT - 0.12) / 0.28);
        const bounce = Math.sin(clamp01((actionT - 0.3) / 0.7) * Math.PI);
        const cx = x0 + (CRYSTAL_SPOTS[i] + actionT * 0.08) * gw;
        const cy = lerp(y0 + gh * 0.28, wallY - 22, bounce);
        const dr = 11;
        if (dissolve < 0.75) {
          ctx.save();
          ctx.globalAlpha = 1 - dissolve;
          this._drawCrystalDiamond(ctx, cx, cy, dr, pal.btCrystal);
          ctx.restore();
        }
        if (dissolve > 0.2) {
          ctx.save();
          ctx.globalAlpha = clamp01((dissolve - 0.2) / 0.5);
          const wPath = () => {
            ctx.beginPath();
            ctx.moveTo(cx - dr * 0.8, cy - dr * 0.7);
            ctx.lineTo(cx + dr * 0.8, cy - dr * 0.7);
            ctx.lineTo(cx, cy + dr * 0.7);
            ctx.closePath();
          };
          cushionPath(ctx, wPath, { x: cx - dr, y: cy - dr, w: dr * 2, h: dr * 2 }, c.s6, { lw: 2 });
          ctx.restore();
        }
      } else {
        const dx = x0 + (((CRYSTAL_SPOTS[i] + actionT * 0.42) % 0.9) + 0.05) * gw;
        const dy = y0 + gh * (0.28 + 0.05 * Math.sin(i * 2 + actionT * 4));
        this._drawCrystalDiamond(ctx, dx, dy, 11, pal.btCrystal);
      }
    }
    ctx.restore();

    // Restore crisp outer border
    rr(ctx, x0, y0, gw, gh, 14);
    ctx.strokeStyle = darken(pal.gutWall, 0.45);
    ctx.lineWidth = 2.6;
    ctx.stroke();
  }

  _drawCrystalDiamond(ctx, cx, cy, dr, col) {
    const dPath = () => {
      ctx.beginPath();
      ctx.moveTo(cx, cy - dr);
      ctx.lineTo(cx + dr * 0.82, cy);
      ctx.lineTo(cx, cy + dr);
      ctx.lineTo(cx - dr * 0.82, cy);
      ctx.closePath();
    };
    cushionPath(ctx, dPath, { x: cx - dr, y: cy - dr, w: dr * 2, h: dr * 2 }, col, { lw: 2 });
  }
}
