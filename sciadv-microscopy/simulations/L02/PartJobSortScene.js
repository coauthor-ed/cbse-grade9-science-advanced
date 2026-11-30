import { ArcadeSortScene } from 'simulations/base/kit/ArcadeSortScene.js';
import {
  W, H, rr, font, mix, alpha, lighten, darken, inkOn, luma,
} from 'simulations/base/kit/SimLook.js';
import { PART_JOBS } from './MicroscopyDeck.js';

const isDay = (colSet) => luma(colSet.bgDeep) > 0.35;

/**
 * PartJobSortScene - Catch-and-sort arcade on the sky skin (L02 a01).
 * Sorts six microscope parts across four bins: More light, Shape light cone,
 * Changes magnification, and Holds the slide.
 * Keeps Quill's polar sky world & igloo bins while placing menu text on a
 * high-contrast Quill card so "PRESS PLAY TO START" clears >= 4.5:1 in both
 * light and dark themes and 390 portrait has zero title/moon overlap.
 */
export class PartJobSortScene extends ArcadeSortScene {
  static CONTINUOUS = false;
  static ARIA_LABEL = 'Microscope parts, catch and sort: six parts fall one at a time; tap the job bin each belongs in — more light, shape light cone, changes magnification, or holds the slide.';
  static CONFIG = {
    ...PART_JOBS,
    title: 'Which part does which job?',
    skin: 'sky',
    rounds: 8,
    boss: false,
    relaxed: true,
    how: 'Tap the bin for each falling part',
  };

  menuSample() {
    // Plain word tokens out of group order (art: false) so the menu never leaks answers.
    const items = PART_JOBS.items;
    return [items[5], items[3], items[2]].map((item) => ({
      name: item.name,
      art: false,
    }));
  }

  ctaColor(c) {
    return isDay(c) ? darken(c.accent, 0.22) : c.accent;
  }

  _drawMenuCard(ctx, c, x, y, w, h) {
    const day = isDay(c);
    const fill = day ? c.bgSurface : mix(c.bgSurface, c.bgDeep, 0.22);
    const rim = day ? darken(c.stroke, 0.18) : lighten(c.stroke, 0.16);
    ctx.save();
    rr(ctx, x, y + 5, w, h, 20);
    ctx.fillStyle = alpha(darken(fill, 0.35), 0.35);
    ctx.fill();
    rr(ctx, x, y, w, h, 20);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = rim;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.restore();
  }

  drawMenu(ctx, c, t) {
    if (this.phoneUi()) {
      this._drawMenuPhone(ctx, c, t);
      return;
    }
    const cardX = 24, cardY = 26, cardW = 414, cardH = 468;
    this._drawMenuCard(ctx, c, cardX, cardY, cardW, cardH);

    const x0 = cardX + 24;
    const colW = cardW - 48;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';

    // High-contrast kicker pill
    const kickBg = isDay(c) ? darken(c.s1, 0.22) : mix(c.s1, c.bgSurface, 0.22);
    const kickInk = inkOn(c, kickBg);
    ctx.font = font(c, 800, 14);
    const kickText = 'CATCH & SORT  ·  6 PARTS';
    const kw = ctx.measureText(kickText).width + 24;
    rr(ctx, x0, cardY + 20, kw, 28, 14);
    ctx.fillStyle = kickBg;
    ctx.fill();
    ctx.fillStyle = kickInk;
    ctx.fillText(kickText, x0 + 12, cardY + 35);

    // High-contrast display title
    const title = this.fitText(ctx, c, this.cfg.title, colW, 38, 26, 800, true, 2);
    let y = cardY + 80;
    ctx.font = font(c, 800, title.size, true);
    ctx.fillStyle = c.label;
    title.lines.forEach((line) => {
      ctx.fillText(line, x0, y);
      y += title.size + 6;
    });

    // Clear how-to line
    y += 4;
    const how = this.fitText(ctx, c, this.cfg.how, colW, 18, 15, 700, false, 2);
    ctx.font = font(c, 700, how.size);
    ctx.fillStyle = c.label;
    how.lines.forEach((line) => {
      ctx.fillText(line, x0, y + how.size / 2);
      y += how.size + 6;
    });

    // Practice mode line
    const ruleText = 'Practice mode: no lives. Every mix-up shows why.';
    const rule = this.fitText(ctx, c, ruleText, colW, 15, 14, 700, false, 2);
    y += 4;
    ctx.font = font(c, 700, rule.size);
    ctx.fillStyle = isDay(c) ? darken(c.s1, 0.28) : lighten(c.s1, 0.26);
    rule.lines.forEach((line) => {
      ctx.fillText(line, x0, y + rule.size / 2);
      y += rule.size + 5;
    });

    // 4-bin summary pills (2x2 grid with guaranteed inkOn contrast)
    y += 8;
    const halfW = (colW - 10) / 2;
    ctx.font = font(c, 800, 14);
    PART_JOBS.groups.forEach((grp, idx) => {
      const px = x0 + (idx % 2) * (halfW + 10);
      const py = y + Math.floor(idx / 2) * 34;
      const bg = isDay(c) ? darken(this.tone(grp.tone), 0.2) : this.tone(grp.tone);
      rr(ctx, px, py, halfW, 28, 14);
      ctx.fillStyle = bg;
      ctx.fill();
      ctx.fillStyle = inkOn(c, bg);
      ctx.textAlign = 'center';
      ctx.fillText(grp.label, px + halfW / 2, py + 15);
    });
    ctx.textAlign = 'left';

    // High-contrast PLAY CTA button + high-contrast PRESS PLAY TO START line inside card
    const playY = cardY + cardH - 72;
    this._button(ctx, c, 'start', 'PLAY', x0 + 114, playY, 228, 56, this.ctaColor(c), t, { arrow: true });

    ctx.font = font(c, 800, 14);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'left';
    ctx.fillText('PRESS PLAY TO START', x0 + 2, cardY + cardH - 22);

    // Out-of-order neutral sample cards (art: false) + Quill on right column
    const sample = this.menuSample();
    sample.slice(0, 3).forEach((item, idx) => {
      const y1 = 84 + idx * 66 + Math.sin(this._menuT * 2 + idx) * 3;
      this.drawToken(ctx, c, item, 558, y1, 206, 56, {
        t,
        tint: c.accent,
        tilt: (idx - 1) * 0.03,
      });
    });
    this.drawMenuQuill(ctx, c, t, { x: 558, y: 446, h: 146, bubble: true });
    ctx.textAlign = 'left';
  }

  _drawMenuPhone(ctx, c, t) {
    // Solid full card prevents 390 title/moon overlap and guarantees >= 4.5:1 contrast.
    const cardX = 20, cardY = 20, cardW = W - 40, cardH = H - 40;
    this._drawMenuCard(ctx, c, cardX, cardY, cardW, cardH);

    const cx = W / 2;
    const wide = cardW - 44;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const kickSize = this.uiPx(20, 13);
    const kickBg = isDay(c) ? darken(c.s1, 0.22) : mix(c.s1, c.bgSurface, 0.22);
    const kickInk = inkOn(c, kickBg);
    ctx.font = font(c, 800, kickSize);
    const kickText = 'CATCH & SORT  ·  6 PARTS';
    const kw = ctx.measureText(kickText).width + 32;
    const kh = kickSize + 16;
    rr(ctx, cx - kw / 2, cardY + 18, kw, kh, kh / 2);
    ctx.fillStyle = kickBg;
    ctx.fill();
    ctx.fillStyle = kickInk;
    ctx.fillText(kickText, cx, cardY + 18 + kh / 2 + 1);

    const title = this.fitText(ctx, c, this.cfg.title, wide, this.uiPx(40, 21), this.uiPx(28, 17), 800, true, 2);
    let y = cardY + 18 + kh + 34;
    ctx.font = font(c, 800, title.size, true);
    ctx.fillStyle = c.label;
    title.lines.forEach((line) => {
      ctx.fillText(line, cx, y);
      y += title.size + 8;
    });

    const how = this.fitText(ctx, c, this.cfg.how, wide, this.uiPx(24, 14), this.uiPx(22, 13), 700, false, 2);
    y += 10;
    ctx.font = font(c, 700, how.size);
    ctx.fillStyle = c.label;
    how.lines.forEach((line) => {
      ctx.fillText(line, cx, y + how.size / 2);
      y += how.size + 8;
    });

    const ruleText = 'Practice mode: no lives. Every mix-up shows why.';
    const rule = this.fitText(ctx, c, ruleText, wide, this.uiPx(22, 13), this.uiPx(20, 12.5), 700, false, 2);
    y += 8;
    ctx.font = font(c, 700, rule.size);
    ctx.fillStyle = isDay(c) ? darken(c.s1, 0.28) : lighten(c.s1, 0.26);
    rule.lines.forEach((line) => {
      ctx.fillText(line, cx, y + rule.size / 2);
      y += rule.size + 7;
    });

    const playH = this.uiPx(68, 46);
    const playY = cardY + cardH - 106;
    this._button(ctx, c, 'start', 'PLAY', cx - 34, playY, 336, playH, this.ctaColor(c), t, { arrow: true });

    const hintPx = this.uiPx(20, 12.5);
    ctx.font = font(c, 800, hintPx);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'center';
    ctx.fillText('PRESS PLAY TO START', cx - 34, cardY + cardH - 28);

    this.drawMenuQuill(ctx, c, t, { x: 584, y: cardY + cardH - 12, h: 112 });
    ctx.textAlign = 'left';
  }

  _button(ctx, c, id, label, cx, cy, w, h, col, t, o = {}) {
    const pulse = 1 + Math.sin(t * 4) * 0.02;
    const bw = w * pulse;
    const bh = h * pulse;
    const x = cx - bw / 2;
    const y = cy - bh / 2;
    const br = Math.min(999, bh / 2);
    const lipCol = darken(col, 0.38);
    const ink = inkOn(c, col);

    ctx.save();
    rr(ctx, x, y + 6, bw, bh, br);
    ctx.fillStyle = lipCol;
    ctx.fill();
    rr(ctx, x, y, bw, bh, br);
    ctx.fillStyle = col;
    ctx.fill();
    ctx.strokeStyle = lipCol;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    const px = this.uiPx(24, 15);
    ctx.font = font(c, 800, px, true);
    ctx.fillStyle = ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (o.arrow) {
      const tw = ctx.measureText(label).width;
      const aw = px * 0.85;
      const gap = px * 0.42;
      const lx = cx - (tw + gap + aw) / 2;
      ctx.textAlign = 'left';
      ctx.fillText(label, lx, cy + 1);
      const ax = lx + tw + gap + (pulse - 1) * 50;
      const ay = cy + 1;
      ctx.strokeStyle = ink;
      ctx.lineWidth = Math.max(2.6, px * 0.14);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(ax + aw, ay);
      ctx.moveTo(ax + aw - aw * 0.42, ay - aw * 0.42);
      ctx.lineTo(ax + aw, ay);
      ctx.lineTo(ax + aw - aw * 0.42, ay + aw * 0.42);
      ctx.stroke();
    } else {
      ctx.fillText(label, cx, cy + 1);
    }
    ctx.restore();
    ctx.textAlign = 'left';
    this.hit(id, { x: cx - w / 2, y: cy - h / 2, w, h: h + 6 });
  }
}
