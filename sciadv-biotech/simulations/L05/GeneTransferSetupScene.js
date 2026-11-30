// GeneTransferSetupScene.js - L05 blk-l05-s02 (poe-predict@1 setup, role: "setup"):
// Spoiler-free 2x2 non-pipeline bench inventory using plain names only:
// Human DNA strip, DNA joiner, DNA cutter, Bacterial DNA loop + "zoomed in" scale badge.
// Zero arrows, zero step numbers, zero sticky-end notch inset, zero undefined jargon.
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  inkOn, pill, drawBackdrop, drawFloor, drawCard, drawShadow,
} from 'simulations/base/kit/SimLook.js';
import {
  bioPalette, drawDnaStrand, drawPlasmidRing, drawRestrictionEnzyme, drawLigase, drawScaleBadge,
} from '../shared/index.js';

const W = 620;
const H = 360;
const FLOOR_Y = 342;

const BEAT_1 = [[{ idx: 0, dwellMs: null }]];

// 2x2 non-pipeline grid (DNA on TL/BR diagonal, tools on TR/BL diagonal; joiner before cutter)
const CARDS = {
  humanDna: { x: 16, y: 54, w: 288, h: 142 },
  joiner:   { x: 316, y: 54, w: 288, h: 142 },
  cutter:   { x: 16, y: 206, w: 288, h: 142 },
  dnaLoop:  { x: 316, y: 206, w: 288, h: 142 },
};

export class GeneTransferSetupScene extends SimScene {
  static WIDTH = W;
  static HEIGHT = H;
  static VISUAL_PROFILE = 'rich';
  static SETTING = 'lab';
  static CONTINUOUS = false;
  static CONTROLS_IN_SIGHT = true;
  static NOTE_STAGE = -1;
  static BEAT_STEP_MAP = BEAT_1;
  static BEAT_MAPS = {
    1: BEAT_1,
    [Number.MAX_SAFE_INTEGER]: BEAT_1,
  };
  static ARIA_LABEL = 'Four separate bench items zoomed in with no order marked: a human DNA strip, a DNA joiner, a DNA cutter, and an uncut circular bacterial DNA loop.';
  static CONTROLS = [];

  noteRows() { return []; }

  narrParts() {
    return {
      'humanDna': [CARDS.humanDna.x, CARDS.humanDna.y, CARDS.humanDna.w, CARDS.humanDna.h],
      'joiner':   [CARDS.joiner.x, CARDS.joiner.y, CARDS.joiner.w, CARDS.joiner.h],
      'cutter':   [CARDS.cutter.x, CARDS.cutter.y, CARDS.cutter.w, CARDS.cutter.h],
      'dnaLoop':  [CARDS.dnaLoop.x, CARDS.dnaLoop.y, CARDS.dnaLoop.w, CARDS.dnaLoop.h],
    };
  }

  enter() {
    // Static spoiler-free setup frame; lands cleanly at rest.
  }

  busy() { return false; }

  testState() {
    return {
      setupMode: this.hostRole === 'setup',
      spoilerFree: true,
      items: ['Human DNA strip', 'DNA joiner', 'DNA cutter', 'Bacterial DNA loop'],
      orderMarked: false,
      stickyEndInset: false,
    };
  }

  draw(ctx, c) {
    const pal = bioPalette(c);
    drawBackdrop(ctx, c, 'lab', { t: 0 });
    drawFloor(ctx, c, FLOOR_Y);

    // Top-right zoomed-in scale cue (size 26 so >= 12px on 390px phones)
    drawScaleBadge(ctx, W - 16, 26, 26, { label: 'zoomed in', align: 'right' }, c);

    // Card 1 (Top-Left): Human DNA strip (intact unbroken helix with insulin gene region)
    this._drawBenchCard(ctx, c, CARDS.humanDna, 'Human DNA strip', c.s1, (cx, cy) => {
      drawDnaStrand(ctx, cx, cy, 230, {
        height: 54,
        mode: 'helix',
        pairs: 10,
        geneRange: [0.32, 0.68],
        cutT: 0,
      }, c);
    });

    // Card 2 (Top-Right): DNA joiner (neutral clasp sitting alone, touching no DNA)
    this._drawBenchCard(ctx, c, CARDS.joiner, 'DNA joiner', pal.ligase, (cx, cy) => {
      drawLigase(ctx, cx, cy, 80, { sealT: 0.2 }, c);
    });

    // Card 3 (Bottom-Left): DNA cutter (neutral enzyme jaws sitting alone, touching no DNA)
    this._drawBenchCard(ctx, c, CARDS.cutter, 'DNA cutter', pal.restriction, (cx, cy) => {
      drawRestrictionEnzyme(ctx, cx, cy, 82, { cutT: 0.12 }, c);
    });

    // Card 4 (Bottom-Right): Bacterial DNA loop (completely closed uncut circle)
    this._drawBenchCard(ctx, c, CARDS.dnaLoop, 'Bacterial DNA loop', pal.plasmid, (cx, cy) => {
      drawPlasmidRing(ctx, cx, cy, 86, {
        cutT: 0,
        insertT: 0,
        sealT: 0,
      }, c);
    });
  }

  _drawBenchCard(ctx, c, rect, label, accentBg, drawItem) {
    drawShadow(ctx, c, rect.x + rect.w / 2, rect.y + rect.h + 3, rect.w * 0.42, 6, 0.55);
    drawCard(ctx, c, rect.x, rect.y, rect.w, rect.h, 1, { r: 16 });
    const cx = rect.x + rect.w / 2;
    const itemY = rect.y + 52;
    drawItem(cx, itemY);
    pill(ctx, c, label, cx, rect.y + rect.h - 24, {
      align: 'center',
      size: 26,
      bg: accentBg,
      ink: inkOn(c, accentBg),
    });
  }
}
