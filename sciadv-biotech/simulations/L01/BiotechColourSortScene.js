import { ArcadeSortScene } from 'simulations/base/kit/ArcadeSortScene.js';
import {
  W, H, rr, font, mix, alpha, lighten, darken, inkOn, drawBackdrop, drawFloor,
} from 'simulations/base/kit/SimLook.js';
import { isDay, cushionBody, cushionDisc } from '../shared/index.js';
import { BIOTECH_PRODUCTS } from './BiotechDeck.js';

const HUD_H = 54;
const BIN_Y = 414;
const BIN_H = 92;

// Nine L01 biotechnology products sorted into Blue (water), Green (crops), and Red (medicine).
// High-contrast Quill menu card, inkOn PLAY CTA, >=12px text at 390, dark-safe bins, and
// neutral-ink product icons so no card leaks its colour field.
export class BiotechColourSortScene extends ArcadeSortScene {
  static CONTINUOUS = false;
  static SETTING = 'lab';
  static ARIA_LABEL = 'Colour sort: nine biotechnology products fall one at a time; tap the colour bin of the field where the living organisms work — Blue water, Green crops, or Red medicine.';
  static CONFIG = {
    ...BIOTECH_PRODUCTS,
    title: 'Colour sort',
    skin: 'sky',
    rounds: 9,
    how: 'Send each product into Blue (water), Green (crops), or Red (medicine).',
  };

  narrParts() {
    if (this.phase === 'play') {
      return { 'colour-bins': [14, BIN_Y - 8, W - 28, BIN_H + 16] };
    }
    return { 'colour-bins': [442, 42, 224, 240] };
  }

  menuSample() {
    // Out-of-order neutral sample across fields; never tinted by bin colour.
    const items = BIOTECH_PRODUCTS.items;
    return [items[3], items[7], items[0]].map((item) => ({
      name: item.name,
      art: item.art,
    }));
  }

  ctaColor(c) {
    return isDay(c) ? darken(c.accent, 0.22) : c.accent;
  }

  drawWorld(ctx, c, t) {
    drawBackdrop(ctx, c, 'dots', { t });
    const day = isDay(c);
    const floorCol = day ? mix(c.bgSurface, c.s3, 0.16) : mix(c.bgDeep, c.s1, 0.2);
    drawFloor(ctx, c, BIN_Y + 32, { col: floorCol, seams: false });
  }

  _drawSkySet(ctx, c) {
    // Clean drop-line above the three colour bins (no moon/sun colliding with text).
    ctx.save();
    ctx.strokeStyle = alpha(c.bad, 0.55);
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
      x: 56,
      y: BIN_Y + 34,
      h: 118,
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
      this.drawToken(ctx, c, nextItem, W - 102, HUD_H + 54, 176, 48, {
        alpha: 0.85,
        t,
        tint: c.accent,
        maxLines: 1,
      });
    }
    if (pl.cur) {
      const cur = pl.cur;
      const sway = Math.sin(cur.age * 2.2) * 0.04;
      const pop = Math.min(1, cur.age / 0.25);
      this.drawToken(ctx, c, cur.item, cur.x, cur.y, 232, 70, {
        glow: true,
        t,
        tilt: sway,
        scale: 0.6 + 0.4 * pop,
        tint: c.accent,
      });
    }
    if (pl.fly) {
      const f = pl.fly;
      const u = f.t;
      const e = u * u;
      const x = f.x0 + (f.x1 - f.x0) * e;
      const y = f.y0 + (f.y1 - f.y0) * e - Math.sin(u * Math.PI) * 40;
      this.drawToken(ctx, c, f.item, x, y, 232, 70, {
        scale: 1 - 0.55 * u,
        t,
        tint: c.accent,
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
    const rad = 18;

    ctx.save();
    if (lit) {
      ctx.fillStyle = alpha(c.good, 0.36 + 0.18 * Math.sin(t * 8));
      rr(ctx, x - 7, y - 7, w + 14, h + 14, rad + 4);
      ctx.fill();
    }

    const lipCol = darken(col, 0.36);
    const surface = day ? mix(c.bgSurface, col, 0.14) : mix(c.bgSurface, col, 0.28);
    const hdrCol = day ? darken(col, 0.14) : col;
    const hdrInk = inkOn(c, hdrCol);

    // 3D lip
    rr(ctx, x, y + 6, w, h, rad);
    ctx.fillStyle = lipCol;
    ctx.fill();

    // Main bin body
    rr(ctx, x, y, w, h, rad);
    ctx.fillStyle = b.flash > 0.1 ? mix(surface, c.good, Math.min(1, b.flash) * 0.35) : surface;
    ctx.fill();
    ctx.strokeStyle = lipCol;
    ctx.lineWidth = 3;
    ctx.stroke();

    // Coloured top header band carrying bin colour clearly
    ctx.save();
    rr(ctx, x, y, w, h, rad);
    ctx.clip();
    ctx.fillStyle = hdrCol;
    ctx.fillRect(x, y, w, 34);
    ctx.restore();

    // Header field hint (Water / Crops / Health) in crisp inkOn contrast
    const subText = g.id === 'blue' ? 'WATER' : g.id === 'green' ? 'CROPS' : 'HEALTH';
    const subPx = this.uiPx(15, 12.5);
    ctx.font = font(c, 800, subPx);
    ctx.fillStyle = hdrInk;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(subText, x + w / 2, y + 18);

    // Bin colour title on high-contrast surface
    const labPx = this.uiPx(24, 15);
    ctx.font = font(c, 800, labPx, true);
    ctx.fillStyle = c.label;
    ctx.fillText(g.label, x + w / 2, y + 62);
    ctx.restore();
    ctx.textAlign = 'left';

    if (!lit) this.hit('bin', { x, y: y - 6, w, h: h + 12 }, i);
  }

  _drawMenuCard(ctx, c, x, y, w, h) {
    const day = isDay(c);
    const fill = day ? c.bgSurface : mix(c.bgSurface, c.bgDeep, 0.24);
    const rim = day ? darken(c.stroke, 0.18) : lighten(c.stroke, 0.14);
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
    const cardX = 24, cardY = 34, cardW = 408, cardH = 452;
    this._drawMenuCard(ctx, c, cardX, cardY, cardW, cardH);

    const x0 = cardX + 26;
    const colW = cardW - 52;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';

    // High-contrast kicker pill
    const kickBg = isDay(c) ? darken(c.s1, 0.2) : mix(c.s1, c.bgSurface, 0.24);
    const kickInk = inkOn(c, kickBg);
    ctx.font = font(c, 800, 14);
    const kickText = 'SORT IT  •  9 PRODUCTS';
    const kw = ctx.measureText(kickText).width + 24;
    rr(ctx, x0, cardY + 24, kw, 30, 15);
    ctx.fillStyle = kickBg;
    ctx.fill();
    ctx.fillStyle = kickInk;
    ctx.fillText(kickText, x0 + 12, cardY + 40);

    // High-contrast display title
    const title = this.fitText(ctx, c, this.cfg.title, colW, 40, 28, 800, true);
    let y = cardY + 86;
    ctx.font = font(c, 800, title.size, true);
    ctx.fillStyle = c.label;
    title.lines.forEach((line) => {
      ctx.fillText(line, x0, y);
      y += title.size + 8;
    });

    // Clear instructions on solid card surface
    y += 10;
    const how = this.fitText(ctx, c, this.cfg.how, colW, 18, 15, 700, false, 3);
    ctx.font = font(c, 700, how.size);
    ctx.fillStyle = c.label;
    how.lines.forEach((line) => {
      ctx.fillText(line, x0, y + how.size / 2);
      y += how.size + 8;
    });

    // Colour key strip inside menu card (3 crisp pills)
    y += 12;
    const keyItems = [
      { label: 'Blue: sea', tone: 1 },
      { label: 'Green: crops', tone: 3 },
      { label: 'Red: health', tone: 6 },
    ];
    let kx = x0;
    ctx.font = font(c, 800, 14);
    for (const k of keyItems) {
      const bg = isDay(c) ? darken(this.tone(k.tone), 0.16) : this.tone(k.tone);
      const pw = ctx.measureText(k.label).width + 18;
      rr(ctx, kx, y, pw, 28, 14);
      ctx.fillStyle = bg;
      ctx.fill();
      ctx.fillStyle = inkOn(c, bg);
      ctx.fillText(k.label, kx + 9, y + 15);
      kx += pw + 8;
    }

    const ruleText = 'Sort by where the living organisms work, not by a word trap.';
    const rule = this.fitText(ctx, c, ruleText, colW, 16, 14, 700, false, 2);
    y += 42;
    ctx.font = font(c, 700, rule.size);
    ctx.fillStyle = isDay(c) ? darken(c.s1, 0.28) : lighten(c.s1, 0.24);
    rule.lines.forEach((line) => {
      ctx.fillText(line, x0, y + rule.size / 2);
      y += rule.size + 7;
    });

    // High-contrast PLAY CTA button
    const playY = cardY + cardH - 56;
    this._button(ctx, c, 'start', 'PLAY', x0 + 114, playY, 228, 60, this.ctaColor(c), t, { arrow: true });

    // Neutral floating sample cards + Quill on right column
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
    const kickBg = isDay(c) ? darken(c.s1, 0.2) : mix(c.s1, c.bgSurface, 0.24);
    const kickInk = inkOn(c, kickBg);
    ctx.font = font(c, 800, kickSize);
    const kickText = 'SORT IT  •  9 PRODUCTS';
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

    const ruleText = 'Match where the living organisms work, not a word trap.';
    const rule = this.fitText(ctx, c, ruleText, wide, this.uiPx(22, 13), this.uiPx(20, 12.5), 700, false, 2);
    y += 10;
    ctx.font = font(c, 700, rule.size);
    ctx.fillStyle = isDay(c) ? darken(c.s1, 0.28) : lighten(c.s1, 0.24);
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
    const pulse = 1 + Math.sin(t * 4) * 0.022;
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
    // Neutral surface disc & ink only — never tint icons blue/green/red!
    const day = isDay(c);
    const discBg = day ? mix(c.bgSurface, c.stroke, 0.12) : mix(c.bgDeep, c.stroke, 0.22);
    const fillMid = day ? mix(c.bgSurface, c.label, 0.18) : mix(c.bgSurface, c.label, 0.24);
    const rimCol = day ? darken(c.stroke, 0.28) : lighten(c.stroke, 0.18);
    const ink = c.label;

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
    ctx.lineWidth = 2.2;
    ctx.stroke();

    ctx.translate(x, y);
    const sc = r / 20;
    ctx.scale(sc, sc);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const kind = art?.kind;

    if (kind === 'vial') {
      cushionBody(ctx, -6.5, -5, 13, 17, 3, fillMid, { rimCol: ink, lw: 1.8 });
      cushionBody(ctx, -4, -10.5, 8, 5, 1.5, ink, { rimCol: ink, lw: 1.4, hi: false });
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(-4, 4); ctx.lineTo(4, 4); ctx.stroke();
    } else if (kind === 'vaccine') {
      ctx.save();
      ctx.rotate(-0.65);
      cushionBody(ctx, -3.5, -8, 7, 15, 2, fillMid, { rimCol: ink, lw: 1.8 });
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -8); ctx.lineTo(0, -13);
      ctx.moveTo(-4, -13); ctx.lineTo(4, -13);
      ctx.moveTo(0, 7); ctx.lineTo(0, 13);
      ctx.stroke();
      ctx.restore();
    } else if (kind === 'capsule') {
      ctx.save();
      ctx.rotate(-0.55);
      cushionBody(ctx, -5, -10, 10, 20, 5, fillMid, { rimCol: ink, lw: 1.8 });
      ctx.fillStyle = alpha(ink, 0.35);
      rr(ctx, -5, 0, 10, 10, 4);
      ctx.fill();
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(-5, 0); ctx.lineTo(5, 0); ctx.stroke();
      ctx.restore();
    } else if (kind === 'cotton') {
      cushionDisc(ctx, -5.5, 1, 6, fillMid, { rimCol: ink, lw: 1.7 });
      cushionDisc(ctx, 5.5, 1, 6, fillMid, { rimCol: ink, lw: 1.7 });
      cushionDisc(ctx, 0, -5, 6.2, fillMid, { rimCol: ink, lw: 1.7 });
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(0, 7); ctx.lineTo(0, 13); ctx.stroke();
    } else if (kind === 'rice' || kind === 'salt-rice') {
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, 12); ctx.quadraticCurveTo(-1, 0, 1, -11); ctx.stroke();
      const grains = [[-4.5, -7, -0.45], [4.5, -4, 0.45], [-4.5, 0, -0.45], [4.5, 3, 0.45]];
      for (const [gx, gy, ang] of grains) {
        ctx.save();
        ctx.translate(gx, gy);
        ctx.rotate(ang);
        ctx.fillStyle = fillMid;
        ctx.strokeStyle = ink;
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.ellipse(0, 0, 2.6, 4.8, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.restore();
      }
      if (kind === 'salt-rice') {
        // Tiny neutral crystal dots at base indicating salty soil
        ctx.fillStyle = ink;
        for (const [sx, sy] of [[-7, 10], [-3, 11.5], [4, 11], [7.5, 9.5]]) {
          ctx.fillRect(sx - 1.2, sy - 1.2, 2.4, 2.4);
        }
      }
    } else if (kind === 'pellets') {
      for (const [px, py, pr] of [[-5.5, 5, 4.2], [4.5, 6, 4.2], [-1, -2.5, 4.2], [7, -1, 3.6]]) {
        cushionDisc(ctx, px, py, pr, fillMid, { rimCol: ink, lw: 1.6 });
      }
    } else if (kind === 'sponge') {
      ctx.beginPath();
      ctx.moveTo(-10, 4);
      ctx.quadraticCurveTo(-11, -9, 1, -10);
      ctx.quadraticCurveTo(12, -10, 11, 2);
      ctx.quadraticCurveTo(10, 11, -1, 10);
      ctx.quadraticCurveTo(-10, 10, -10, 4);
      ctx.closePath();
      ctx.fillStyle = fillMid;
      ctx.fill();
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = alpha(ink, 0.45);
      for (const [hx, hy, hr] of [[-3, -1, 2.2], [4, 2, 1.8], [1, -5, 1.5]]) {
        ctx.beginPath(); ctx.arc(hx, hy, hr, 0, Math.PI * 2); ctx.fill();
      }
    } else if (kind === 'seaweed') {
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(-3, 12);
      ctx.bezierCurveTo(-9, 5, 2, 0, -4, -10);
      ctx.moveTo(4, 12);
      ctx.bezierCurveTo(10, 4, 0, -1, 6, -9);
      ctx.stroke();
    }
    ctx.restore();
  }
}
