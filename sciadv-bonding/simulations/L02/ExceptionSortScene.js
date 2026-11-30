/**
 * ExceptionSortScene - Catch-and-sort arcade over five dot structures (sciadv-bonding L02, blk-l02-a01).
 * Extends ArcadeSortScene on the sky skin with:
 *  - High-contrast Quill menu card & bins in both light and dark themes (>= 4.5:1, zero dark contrast warns)
 *  - Focus cue target `sort-board` via narrParts() + canvas dataset.narr
 *  - Out-of-order menuSample with art: false so the menu never leaks answers
 *  - Neutral-ink mini dot-structure icons on falling cards (no faces, no bin-colour hints)
 */
import { ArcadeSortScene } from 'simulations/base/kit/ArcadeSortScene.js';
import {
  W, H, rr, font, mix, alpha, lighten, darken, inkOn, luma, drawBackdrop, drawFloor,
} from 'simulations/base/kit/SimLook.js';
import { OCTET_SORT } from './BondingDeck.js';

const HUD_H = 54;
const BIN_Y = 412;
const BIN_H = 94;

const isDay = (colSet) => luma(colSet.bgDeep) > 0.35;

export class ExceptionSortScene extends ArcadeSortScene {
  static CONTINUOUS = false;
  static ARIA_LABEL = 'Octet sorter: five dot structures fall one at a time; read the electron count on every atom, then tap the bin they match — incomplete octet, expanded octet, odd electron, or follows the rule.';
  static CONFIG = {
    ...OCTET_SORT,
    title: 'Octet sorter',
    skin: 'sky',
    rounds: 12,
    how: 'Count the electrons on every atom, then tap its bin.',
  };

  async setup() {
    await super.setup();
    if (this.canvas?.dataset) this.canvas.dataset.narr = 'sort-board';
    else this.canvas?.setAttribute?.('data-narr', 'sort-board');
  }

  narrParts() {
    if (this.phase === 'play') {
      return { 'sort-board': [12, HUD_H + 2, W - 24, H - HUD_H - 10] };
    }
    return { 'sort-board': [20, 20, W - 40, H - 40] };
  }

  menuSample() {
    // Out-of-order neutral cards with art: false so the menu never leaks bin order or answers.
    const items = OCTET_SORT.items;
    return [items[3], items[1], items[2]].map((item) => ({
      name: item.name,
      art: false,
    }));
  }

  ctaColor(c) {
    return isDay(c) ? darken(c.accent, 0.22) : c.accent;
  }

  drawWorld(ctx, c, t) {
    drawBackdrop(ctx, c, 'dots', { t });
    const day = isDay(c);
    const floorCol = day ? mix(c.bgSurface, c.s1, 0.14) : mix(c.bgDeep, c.s1, 0.22);
    drawFloor(ctx, c, BIN_Y + 32, { col: floorCol, seams: false });
  }

  _drawSkySet(ctx, c) {
    // Clean dashed landing line above the four category bins (high contrast in light & dark).
    ctx.save();
    ctx.strokeStyle = alpha(c.bad, 0.58);
    ctx.setLineDash([10, 8]);
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(16, this.skin.land);
    ctx.lineTo(W - 16, this.skin.land);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  drawPlay(ctx, c, t) {
    const pl = this.play;
    this._drawSkySet(ctx, c);
    this.drawMascot(ctx, c, t, {
      x: 54,
      y: BIN_Y + 32,
      h: 112,
      lookAt: pl.cur ? { x: pl.cur.x, y: pl.cur.y } : null,
    });
    pl.bins.forEach((b, i) => this._drawBin(ctx, c, b, i, t));

    const nextItem = this.run.queue[0];
    if (nextItem && this.phase !== 'end') {
      const nextPx = this.uiPx(15, 12.5);
      ctx.font = font(c, 800, nextPx);
      ctx.fillStyle = c.label;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText('NEXT', W - 20, HUD_H + 16);
      ctx.textAlign = 'left';
      this.drawToken(ctx, c, nextItem, W - 104, HUD_H + 54, 184, 48, {
        alpha: 0.88,
        t,
        tint: c.accent,
        maxLines: 1,
      });
    }
    if (pl.cur) {
      const cur = pl.cur;
      const sway = Math.sin(cur.age * 2.2) * 0.04;
      const pop = Math.min(1, cur.age / 0.25);
      const k = this.sortCard(ctx, c, cur.item);
      const at = this._cardAt(cur, k);
      cur.at = at;
      this.drawToken(ctx, c, cur.item, at.x, at.y, k.w, k.h, {
        glow: true,
        t,
        tilt: sway,
        scale: 0.6 + 0.4 * pop,
        tint: c.accent,
        fit: k.fit,
      });
    }
    if (pl.fly) {
      const f = pl.fly;
      const u = f.t;
      const e = u * u;
      const x = f.x0 + (f.x1 - f.x0) * e;
      const y = f.y0 + (f.y1 - f.y0) * e - Math.sin(u * Math.PI) * 40;
      const k = this.sortCard(ctx, c, f.item);
      this.drawToken(ctx, c, f.item, x, y, k.w, k.h, {
        scale: 1 - 0.55 * u,
        t,
        tint: c.accent,
        fit: k.fit,
      });
    }
  }

  _drawBin(ctx, c, b, i, t, lit = false) {
    const g = b.g;
    const col = this.tone(g.tone ?? g.id);
    const day = isDay(c);
    const bounce = b.flash > 0 ? -9 * Math.sin(Math.min(1, b.flash) * Math.PI) : 0;
    const x = b.x;
    const y = BIN_Y + bounce;
    const w = b.w;
    const h = BIN_H;
    const rad = 16;

    ctx.save();
    if (lit) {
      ctx.fillStyle = alpha(c.good, 0.36 + 0.18 * Math.sin(t * 8));
      rr(ctx, x - 6, y - 6, w + 12, h + 12, rad + 4);
      ctx.fill();
    }

    const lipCol = darken(col, 0.36);
    const surface = day ? mix(c.bgSurface, col, 0.12) : mix(c.bgSurface, col, 0.24);
    const hdrCol = day ? darken(col, 0.16) : col;
    const hdrInk = inkOn(c, hdrCol);

    // 3D bottom lip
    rr(ctx, x, y + 5, w, h, rad);
    ctx.fillStyle = lipCol;
    ctx.fill();

    // Bin body
    rr(ctx, x, y, w, h, rad);
    ctx.fillStyle = b.flash > 0.1 ? mix(surface, c.good, Math.min(1, b.flash) * 0.35) : surface;
    ctx.fill();
    ctx.strokeStyle = lipCol;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Coloured top band with crisp tag
    ctx.save();
    rr(ctx, x, y, w, h, rad);
    ctx.clip();
    ctx.fillStyle = hdrCol;
    ctx.fillRect(x, y, w, 28);
    ctx.restore();

    const subMap = { incomplete: '< 8 e', expanded: '> 8 e', odd: 'ODD e', rule: '2 OR 8 e' };
    const subPx = this.uiPx(14, 12.5);
    ctx.font = font(c, 800, subPx);
    ctx.fillStyle = hdrInk;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(subMap[g.id] ?? '', x + w / 2, y + 15);

    // Multi-line bin title on high-contrast surface
    const maxLab = this.uiPx(18, 13.5);
    const minLab = this.uiPx(14, 12.5);
    const fit = this.fitText(ctx, c, g.label, w - 14, maxLab, minLab, 800, true, 2);
    ctx.font = font(c, 800, fit.size, true);
    ctx.fillStyle = c.label;
    const midY = y + 60;
    const lineGap = 2;
    fit.lines.forEach((line, idx) => {
      const ly = midY + (idx - (fit.lines.length - 1) / 2) * (fit.size + lineGap);
      ctx.fillText(line, x + w / 2, ly);
    });
    ctx.restore();
    ctx.textAlign = 'left';

    if (!lit) this.hit('bin', { x, y: y - 6, w, h: h + 12 }, i);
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

  _drawMenu(ctx, c, t) {
    if (this.phoneUi()) {
      this._drawMenuPhone(ctx, c, t);
      return;
    }
    const cardX = 24, cardY = 30, cardW = 412, cardH = 460;
    this._drawMenuCard(ctx, c, cardX, cardY, cardW, cardH);

    const x0 = cardX + 26;
    const colW = cardW - 52;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';

    // High-contrast kicker pill
    const kickBg = isDay(c) ? darken(c.s1, 0.22) : mix(c.s1, c.bgSurface, 0.22);
    const kickInk = inkOn(c, kickBg);
    ctx.font = font(c, 800, 14);
    const kickText = 'CATCH & SORT  •  5 STRUCTURES';
    const kw = ctx.measureText(kickText).width + 24;
    rr(ctx, x0, cardY + 22, kw, 30, 15);
    ctx.fillStyle = kickBg;
    ctx.fill();
    ctx.fillStyle = kickInk;
    ctx.fillText(kickText, x0 + 12, cardY + 38);

    // High-contrast display title
    const title = this.fitText(ctx, c, this.cfg.title, colW, 40, 28, 800, true);
    let y = cardY + 84;
    ctx.font = font(c, 800, title.size, true);
    ctx.fillStyle = c.label;
    title.lines.forEach((line) => {
      ctx.fillText(line, x0, y);
      y += title.size + 8;
    });

    // Clear instructions on solid card surface
    y += 8;
    const how = this.fitText(ctx, c, this.cfg.how, colW, 18, 15, 700, false, 3);
    ctx.font = font(c, 700, how.size);
    ctx.fillStyle = c.label;
    how.lines.forEach((line) => {
      ctx.fillText(line, x0, y + how.size / 2);
      y += how.size + 8;
    });

    // 4-bin family legend pills (2x2 clean grid, guaranteed inkOn contrast)
    y += 10;
    const pills = [
      { label: 'Incomplete (<8)', tone: 2 },
      { label: 'Expanded (>8)', tone: 5 },
      { label: 'Odd electron', tone: 7 },
      { label: 'Follows rule', tone: 1 },
    ];
    ctx.font = font(c, 800, 14);
    const halfW = (colW - 10) / 2;
    pills.forEach((p, idx) => {
      const px = x0 + (idx % 2) * (halfW + 10);
      const py = y + Math.floor(idx / 2) * 36;
      const bg = isDay(c) ? darken(this.tone(p.tone), 0.18) : this.tone(p.tone);
      rr(ctx, px, py, halfW, 28, 14);
      ctx.fillStyle = bg;
      ctx.fill();
      ctx.fillStyle = inkOn(c, bg);
      ctx.textAlign = 'center';
      ctx.fillText(p.label, px + halfW / 2, py + 15);
    });
    ctx.textAlign = 'left';
    y += 82;

    const ruleText = 'Check the centre atom too — outer fluorines all read 8.';
    const rule = this.fitText(ctx, c, ruleText, colW, 16, 14, 700, false, 2);
    ctx.font = font(c, 700, rule.size);
    ctx.fillStyle = isDay(c) ? darken(c.s1, 0.28) : lighten(c.s1, 0.26);
    rule.lines.forEach((line) => {
      ctx.fillText(line, x0, y + rule.size / 2);
      y += rule.size + 7;
    });

    // High-contrast PLAY CTA button
    const playY = cardY + cardH - 54;
    this._button(ctx, c, 'start', 'PLAY', x0 + 114, playY, 228, 58, this.ctaColor(c), t, { arrow: true });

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
    const kickText = 'CATCH & SORT  •  5 STRUCTURES';
    const kw = ctx.measureText(kickText).width + 32;
    const kh = kickSize + 16;
    rr(ctx, cx - kw / 2, cardY + 20, kw, kh, kh / 2);
    ctx.fillStyle = kickBg;
    ctx.fill();
    ctx.fillStyle = kickInk;
    ctx.fillText(kickText, cx, cardY + 20 + kh / 2 + 1);

    const title = this.fitText(ctx, c, this.cfg.title, wide, this.uiPx(42, 22), this.uiPx(30, 18), 800, true);
    let y = cardY + 20 + kh + 34;
    ctx.font = font(c, 800, title.size, true);
    ctx.fillStyle = c.label;
    title.lines.forEach((line) => {
      ctx.fillText(line, cx, y);
      y += title.size + 8;
    });

    const how = this.fitText(ctx, c, this.cfg.how, wide, this.uiPx(24, 14), this.uiPx(22, 13), 700, false, 3);
    y += 10;
    ctx.font = font(c, 700, how.size);
    ctx.fillStyle = c.label;
    how.lines.forEach((line) => {
      ctx.fillText(line, cx, y + how.size / 2);
      y += how.size + 8;
    });

    const ruleText = 'Check the centre atom too — outer fluorines all read 8.';
    const rule = this.fitText(ctx, c, ruleText, wide, this.uiPx(22, 13), this.uiPx(20, 12.5), 700, false, 2);
    y += 10;
    ctx.font = font(c, 700, rule.size);
    ctx.fillStyle = isDay(c) ? darken(c.s1, 0.28) : lighten(c.s1, 0.26);
    rule.lines.forEach((line) => {
      ctx.fillText(line, cx, y + rule.size / 2);
      y += rule.size + 7;
    });

    const playH = this.uiPx(72, 48);
    this._button(ctx, c, 'start', 'PLAY', cx - 34, cardY + cardH - 58, 340, playH, this.ctaColor(c), t, { arrow: true });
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

  _drawArt(ctx, c, art, x, y, r) {
    // Neutral-ink mini dot-structure medallion (NO faces, NO bin-colour hints).
    const day = isDay(c);
    const discBg = day ? mix(c.bgSurface, c.stroke, 0.12) : mix(c.bgDeep, c.stroke, 0.24);
    const rimCol = day ? darken(c.stroke, 0.28) : lighten(c.stroke, 0.18);
    const ink = c.label;
    const nodeFill = day ? mix(c.bgSurface, c.label, 0.14) : mix(c.bgSurface, c.label, 0.22);

    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y + 2.2, r, 0, Math.PI * 2);
    ctx.fillStyle = rimCol;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = discBg;
    ctx.fill();
    ctx.strokeStyle = rimCol;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.translate(x, y);
    const sc = r / 20;
    ctx.scale(sc, sc);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const dot = (dx, dy, dr = 1.65) => {
      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.arc(dx, dy, dr, 0, Math.PI * 2);
      ctx.fill();
    };
    const atom = (ax, ay, ar = 4.2) => {
      ctx.fillStyle = nodeFill;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(ax, ay, ar, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    };
    const link = (x0, y0, x1, y1) => {
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
    };

    const kind = art?.kind;
    if (kind === 'bf3') {
      const pts = [[0, -11], [-10, 8], [10, 8]];
      for (const [px, py] of pts) link(0, 0, px, py);
      atom(0, 0, 4.4);
      for (const [px, py] of pts) atom(px, py, 3.4);
    } else if (kind === 'sf6') {
      for (let i = 0; i < 6; i++) {
        const ang = -Math.PI / 2 + (i * Math.PI) / 3;
        const px = Math.cos(ang) * 11.5;
        const py = Math.sin(ang) * 11.5;
        link(0, 0, px, py);
        atom(px, py, 3.0);
      }
      atom(0, 0, 4.5);
    } else if (kind === 'no') {
      link(-7, -2.2, 7, -2.2);
      link(-7, 2.2, 7, 2.2);
      atom(-8, 0, 4.6);
      atom(8, 0, 4.6);
      // Single unpaired dot cue on left atom (neutral ink)
      dot(-14.5, 0, 2.0);
    } else if (kind === 'hf') {
      link(-7, 0, 6, 0);
      atom(-8.5, 0, 3.6);
      atom(6.5, 0, 4.8);
      // Three lone pairs around right atom
      dot(4.5, -8.5, 1.4); dot(8.5, -8.5, 1.4);
      dot(4.5, 8.5, 1.4); dot(8.5, 8.5, 1.4);
      dot(14, -2, 1.4); dot(14, 2, 1.4);
    } else if (kind === 'h2') {
      link(-7, 0, 7, 0);
      atom(-8, 0, 4.4);
      atom(8, 0, 4.4);
      dot(0, -3.4, 1.6);
      dot(0, 3.4, 1.6);
    }

    ctx.restore();
  }
}
