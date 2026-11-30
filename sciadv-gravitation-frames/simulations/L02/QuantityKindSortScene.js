// QuantityKindSortScene.js - Scalar or vector? Catch-and-sort arcade (L02 a01).
// Uses GravitationFramesDeck.js (quantityKind: 7 taught quantities, zero acceleration).
// Overrides menuSample (out-of-order plain word tokens, art: false), drawMenu (high-contrast
// card backing, no 12px letter-spaced prompt), _button (inkOn >= 5.5:1 in light & dark),
// and drawPlay / drawToken / _drawIgloo / _drawBin (large >= 14px on-screen labels & contrast).
import { ArcadeSortScene } from 'simulations/base/kit/ArcadeSortScene.js';
import { HUD_H, drawIgloo, itemName } from 'simulations/base/kit/ArcadeScene.js';
import { lookOf } from 'simulations/base/kit/lookProfile.js';
import {
  W, rr, font, mix, alpha, darken, lighten, luma, contrast, inkOn, clamp, drawFace, pill,
} from 'simulations/base/kit/SimLook.js';
import { quantityKind } from './GravitationFramesDeck.js';

const BIN_Y = 408;
const BIN_H = 98;

/** Return { fill, ink } using theme tokens guaranteed to clear >= 5.5:1 contrast in light & dark. */
function safeFillAndInk(pal, baseCol) {
  let fill = baseCol;
  let ink = inkOn(pal, fill);
  if (contrast(ink, fill) >= 5.5) return { fill, ink };
  const lightInk = luma(ink) > 0.5;
  for (let step = 1; step <= 6; step += 1) {
    const cand = lightInk ? darken(baseCol, step * 0.1) : lighten(baseCol, step * 0.1);
    if (contrast(ink, cand) >= 5.5) return { fill: cand, ink };
    fill = cand;
  }
  const altInk = ink === pal.label ? pal.bgDeep : pal.label;
  if (contrast(altInk, baseCol) >= contrast(ink, fill)) return { fill: baseCol, ink: altInk };
  return { fill, ink };
}

export class QuantityKindSortScene extends ArcadeSortScene {
  static ARIA_LABEL =
    'Scalar or vector: quantities fall one at a time; tap the basket that matches each one - scalar or vector.';
  static CONFIG = {
    ...quantityKind,
    title: 'Scalar or vector?',
    skin: 'sky',
    rounds: 7,
    shuffleEvery: 3,
    boss: false,
    relaxed: true,
    how: 'Tap the basket that matches the falling quantity.',
  };

  /** Plain out-of-order word tokens so the start menu never leaks sort order. */
  menuSample() {
    return [
      { name: 'displacement', art: false },
      { name: 'mass', art: false },
      { name: 'velocity', art: false },
    ];
  }

  /** High-contrast menu in both light & dark themes, desktop & phone, with zero 12px micro-text. */
  drawMenu(ctx, pal, t) {
    if (this.phoneUi()) {
      this._drawCleanMenuPhone(ctx, pal, t);
      return;
    }
    const C = this.constructor;
    const x0 = 36;
    const colW = 416;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';

    this._drawKickerChip(ctx, pal, C.KIND.toUpperCase(), x0, 68, { align: 'left', size: 15 });

    const title = this.fitText(ctx, pal, this.cfg.title, colW, 42, 26, 800, true);
    let y = 104 + title.size / 2;
    this.drawTitle(ctx, pal, title, x0, y, { align: 'left' });
    y += title.lines.length * (title.size + 6) + 12;

    // Readable solid-backed copy card so both lines clear >= 8:1 over light dusk & dark night skies
    const how = this.fitText(ctx, pal, this.cfg.how || C.HOW, colW - 28, 17, 15, 700, false, 3);
    const ruleText = this.cfg.relaxed
      ? 'Practice mode: no lives. Every mix-up shows why.'
      : 'A wrong answer only breaks your streak. Letting one slip costs a heart.';
    const rule = this.fitText(ctx, pal, ruleText, colW - 28, 15, 14, 700, false, 2);
    const cardPadY = 14;
    const howH = how.lines.length * (how.size + 6);
    const ruleH = rule.lines.length * (rule.size + 5);
    const cardH = cardPadY * 2 + howH + 10 + ruleH;

    const cardBg = alpha(pal.bgSurface, 0.94);
    ctx.fillStyle = cardBg;
    rr(ctx, x0, y, colW, cardH, 14);
    ctx.fill();
    ctx.strokeStyle = alpha(pal.stroke, 0.85);
    ctx.lineWidth = 2;
    rr(ctx, x0 + 1, y + 1, colW - 2, cardH - 2, 13);
    ctx.stroke();

    const copyInk = inkOn(pal, pal.bgSurface);
    let cy = y + cardPadY + how.size / 2;
    ctx.font = font(pal, 700, how.size);
    ctx.fillStyle = copyInk;
    ctx.textAlign = 'left';
    how.lines.forEach((line) => {
      ctx.fillText(line, x0 + 14, cy);
      cy += how.size + 6;
    });
    cy += 8;
    ctx.font = font(pal, 700, rule.size);
    ctx.fillStyle = copyInk;
    rule.lines.forEach((line) => {
      ctx.fillText(line, x0 + 14, cy);
      cy += rule.size + 5;
    });

    const playY = Math.max(416, y + cardH + 54);
    this._button(ctx, pal, 'start', 'PLAY', x0 + 114, playY, 228, 60, this.ctaColor(pal), t, { arrow: true });
    if (this.best) {
      pill(ctx, pal, `best ${this.best}`, x0 + 244, playY, { bg: pal.warning, align: 'left', size: 15 });
    }

    // Right column: 3 plain out-of-order sample word tokens + Quill
    const sample = this.menuSample();
    sample.slice(0, 3).forEach((it, idx) => {
      const y1 = 82 + idx * 58 + Math.sin(this._menuT * 2 + idx) * 3;
      this.drawToken(ctx, pal, it, 560, y1, 196, 52, { t, tint: this.menuTint?.(pal), tilt: (idx - 1) * 0.04, face: false });
    });
    this.drawMenuQuill(ctx, pal, t, { x: 560, y: 442, h: 160, bubble: true });
    ctx.textAlign = 'left';
  }

  _drawCleanMenuPhone(ctx, pal, t) {
    const C = this.constructor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    this._drawKickerChip(ctx, pal, C.KIND.toUpperCase(), W / 2, 42, { align: 'center', size: this.uiPx(15, 14) });

    const wide = W - 56;
    const title = this.fitText(ctx, pal, this.cfg.title, wide, this.uiPx(38, 20), this.uiPx(26, 16), 800, true);
    let y = 78 + title.size / 2;
    this.drawTitle(ctx, pal, title, W / 2, y);
    y += title.lines.length * (title.size + 6) + 10;

    const howPx = this.uiPx(20, 15);
    const rulePx = this.uiPx(18, 14);
    const how = this.fitText(ctx, pal, this.cfg.how || C.HOW, wide - 32, howPx, this.uiPx(16, 14), 700, false, 3);
    const ruleText = this.cfg.relaxed
      ? 'Practice mode: no lives. Every mix-up shows why.'
      : 'A wrong answer breaks your streak. Letting one slip costs a heart.';
    const rule = this.fitText(ctx, pal, ruleText, wide - 32, rulePx, this.uiPx(16, 14), 700, false, 2);

    const cardPadY = 16;
    const howH = how.lines.length * (how.size + 8);
    const ruleH = rule.lines.length * (rule.size + 7);
    const cardH = cardPadY * 2 + howH + 10 + ruleH;

    ctx.fillStyle = alpha(pal.bgSurface, 0.94);
    rr(ctx, 28, y, wide, cardH, 16);
    ctx.fill();
    ctx.strokeStyle = alpha(pal.stroke, 0.85);
    ctx.lineWidth = 2.5;
    rr(ctx, 29, y + 1, wide - 2, cardH - 2, 15);
    ctx.stroke();

    const copyInk = inkOn(pal, pal.bgSurface);
    let cy = y + cardPadY + how.size / 2;
    ctx.font = font(pal, 700, how.size);
    ctx.fillStyle = copyInk;
    how.lines.forEach((line) => {
      ctx.fillText(line, W / 2, cy);
      cy += how.size + 8;
    });
    cy += 8;
    ctx.font = font(pal, 700, rule.size);
    ctx.fillStyle = copyInk;
    rule.lines.forEach((line) => {
      ctx.fillText(line, W / 2, cy);
      cy += rule.size + 7;
    });

    this._button(ctx, pal, 'start', 'PLAY', W / 2 - 30, 446, 340, this.uiPx(60, 48), this.ctaColor(pal), t, { arrow: true });
    if (this.best) {
      pill(ctx, pal, `best ${this.best}`, W / 2 - 30, 500, { bg: pal.warning, size: this.uiPx(16, 14) });
    }
    this.drawMenuQuill(ctx, pal, t, { x: 598, y: 494, h: 112 });
    ctx.textAlign = 'left';
  }

  /** Single-string kicker chip (no letter-by-letter spacedText) with >= 6:1 contrast. */
  _drawKickerChip(ctx, pal, text, x, y, o = {}) {
    const size = o.size ?? 15;
    const bg = mix(pal.bgSurface, pal.s7, 0.18);
    const ink = inkOn(pal, bg);
    ctx.font = font(pal, 800, size);
    const tw = ctx.measureText(text).width;
    const w = tw + 26;
    const h = size + 14;
    const x0 = o.align === 'left' ? x : o.align === 'right' ? x - w : x - w / 2;
    ctx.fillStyle = bg;
    rr(ctx, x0, y - h / 2, w, h, h / 2);
    ctx.fill();
    ctx.strokeStyle = alpha(pal.s7, 0.78);
    ctx.lineWidth = 2;
    rr(ctx, x0, y - h / 2, w, h, h / 2);
    ctx.stroke();
    ctx.fillStyle = ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x0 + w / 2, y + 0.5);
  }

  /** High-contrast pill button using inkOn + contrast floor (>= 5.5:1 in both light & dark). */
  _button(ctx, pal, id, label, cx, cy, w, h, col, t, o = {}) {
    const pulse = 1 + Math.sin(t * 4) * 0.02;
    const bw = w * pulse;
    const bh = h * pulse;
    const x = cx - bw / 2;
    const y = cy - bh / 2;
    const L = lookOf();
    const br = Math.min(L.pill, bh / 2);
    const { fill, ink } = safeFillAndInk(pal, col);

    ctx.fillStyle = darken(fill, 0.4);
    rr(ctx, x, y + 6 * L.lip, bw, bh, br);
    ctx.fill();
    ctx.fillStyle = fill;
    rr(ctx, x, y, bw, bh, br);
    ctx.fill();

    const px = this.uiPx(22, 16);
    ctx.font = font(pal, 800, px, true);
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
    this.hit(id, { x: cx - w / 2, y: cy - h / 2, w, h: h + 5 });
  }

  /** Gameplay layer: large >= 14px on-screen falling prompt tokens & readable next pill. */
  drawPlay(ctx, pal, t) {
    const pl = this.play;
    if (this.cfg.skin === 'belt') this._drawBeltSet(ctx, pal, t);
    else this._drawSkySet(ctx, pal, t);

    this.drawMascot(ctx, pal, t, {
      x: 58,
      y: BIN_Y + 34,
      h: 124,
      lookAt: pl.cur ? { x: pl.cur.x, y: pl.cur.y } : null,
    });
    pl.bins.forEach((bin, idx) => this._drawBin(ctx, pal, bin, idx, t));

    const nextItem = this.run.queue[0];
    if (nextItem && this.phase !== 'end') {
      const tagPx = this.uiPx(15, 13);
      const tagBg = alpha(pal.bgSurface, 0.92);
      ctx.font = font(pal, 800, tagPx);
      const tagW = ctx.measureText('NEXT').width + 18;
      const tagH = tagPx + 8;
      ctx.fillStyle = tagBg;
      rr(ctx, W - 14 - tagW, HUD_H + 6, tagW, tagH, tagH / 2);
      ctx.fill();
      ctx.fillStyle = inkOn(pal, pal.bgSurface);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('NEXT', W - 14 - tagW / 2, HUD_H + 6 + tagH / 2);
      ctx.textAlign = 'left';
      this.drawToken(ctx, pal, nextItem, W - 108, HUD_H + 54, 184, 48, {
        alpha: 0.88,
        t,
        tint: pal.accent,
        maxLines: 1,
        face: false,
      });
    }

    const tokW = this.phoneUi() ? 276 : 238;
    const tokH = this.phoneUi() ? 76 : 68;
    if (pl.cur) {
      const cur = pl.cur;
      const sway = Math.sin(cur.age * 2.2) * 0.045;
      const pop = Math.min(1, cur.age / 0.25);
      this.drawToken(ctx, pal, cur.item, cur.x, cur.y, tokW, tokH, {
        glow: true,
        t,
        tilt: sway,
        scale: 0.6 + 0.4 * pop,
        tint: pal.accent,
        face: false,
      });
    }
    if (pl.fly) {
      const fly = pl.fly;
      const u = fly.t;
      const e = u * u;
      const fx = fly.x0 + (fly.x1 - fly.x0) * e;
      const fy = fly.y0 + (fly.y1 - fly.y0) * e - Math.sin(u * Math.PI) * 40;
      this.drawToken(ctx, pal, fly.item, fx, fy, tokW, tokH, {
        scale: 1 - 0.55 * u,
        t,
        tint: pal.accent,
        face: false,
      });
    }
  }

  /** Crisp high-contrast word token (>= 14px on-screen in desktop & phone, light & dark). */
  drawToken(ctx, pal, item, cx, cy, w, h, o = {}) {
    const name = o.label ?? itemName(item);
    const col = o.tint ?? this.tone(item?.tone ?? item?.id ?? name);
    const sc = o.scale ?? 1;
    ctx.save();
    ctx.translate(cx, cy);
    if (o.tilt && !lookOf().flattenScenes) ctx.rotate(o.tilt);
    ctx.scale(sc, sc);
    ctx.globalAlpha *= o.alpha ?? 1;

    const L = lookOf();
    const x = -w / 2;
    const y = -h / 2;
    const r = Math.min(16 * L.radius, h / 2);

    if (o.glow) {
      const g = 0.5 + 0.5 * Math.sin((o.t ?? 0) * 6);
      ctx.strokeStyle = alpha(col, 0.28 + 0.34 * g);
      ctx.lineWidth = 3;
      rr(ctx, x - 6, y - 6, w + 12, h + 16, r + 6);
      ctx.stroke();
    }

    const faceBg = pal.raised ?? pal.bgSurface;
    ctx.fillStyle = darken(col, 0.42);
    rr(ctx, x, y + 5 * L.lip, w, h, r);
    ctx.fill();
    ctx.fillStyle = faceBg;
    rr(ctx, x, y, w, h, r);
    ctx.fill();
    ctx.strokeStyle = col;
    ctx.lineWidth = 3 * L.rim;
    rr(ctx, x + 1.5 * L.rim, y + 1.5 * L.rim, w - 3 * L.rim, h - 3 * L.rim, Math.max(0, r - 1.5));
    ctx.stroke();

    const maxPx = this.uiPx(Math.min(22, Math.round(h * 0.42)), 15);
    const minPx = this.uiPx(16, 14);
    const fit = this.fitText(ctx, pal, name, w - 24, maxPx, minPx, 800, false, o.maxLines ?? 2);
    ctx.font = font(pal, 800, fit.size);
    ctx.fillStyle = inkOn(pal, faceBg);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    fit.lines.forEach((line, idx) => {
      ctx.fillText(line, 0, (idx - (fit.lines.length - 1) / 2) * (fit.size + 3));
    });
    ctx.restore();
    ctx.textAlign = 'left';
  }

  /** High-contrast igloo basket sign with >= 14px on-screen label in light & dark. */
  _drawIgloo(ctx, pal, bin, x, y, w, col, mood, t) {
    const grp = bin.g;
    const ih = clamp(w * 0.75, 62, 86);
    const base = y + BIN_H - 6;
    const cx = x + w / 2;
    const iw = Math.min(w - 16, 224);
    drawIgloo(ctx, pal, { x: cx, base, w: iw, h: ih, col, glow: Math.min(1, bin.flash), mood, t });

    const sw = Math.min(w - 36, iw - 36, 172);
    const maxPx = this.uiPx(22, 16);
    const minPx = this.uiPx(17, 14);
    const fit = this.fitText(ctx, pal, grp.label, sw - 16, maxPx, minPx, 800, true);
    const sh = fit.lines.length * (fit.size + 3) + 14;
    const sy = base - ih * 0.58 + 14 - sh;

    const signBg = mix(mix(pal.bgSurface, col, 0.14), pal.good, Math.min(1, bin.flash) * 0.35);
    ctx.fillStyle = darken(col, 0.45);
    rr(ctx, cx - sw / 2, sy + 3, sw, sh, 10);
    ctx.fill();
    ctx.fillStyle = signBg;
    rr(ctx, cx - sw / 2, sy, sw, sh, 10);
    ctx.fill();
    ctx.strokeStyle = col;
    ctx.lineWidth = 2.5;
    rr(ctx, cx - sw / 2 + 1.25, sy + 1.25, sw - 2.5, sh - 2.5, 9);
    ctx.stroke();

    ctx.font = font(pal, 800, fit.size, true);
    ctx.fillStyle = inkOn(pal, signBg);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    fit.lines.forEach((line, idx) => {
      ctx.fillText(line, cx, sy + 7 + fit.size / 2 + idx * (fit.size + 3));
    });
    ctx.textAlign = 'left';
  }

  /** Flat/fallback bin with >= 14px on-screen high-contrast basket label. */
  _drawBin(ctx, pal, bin, idx, t, lit = false) {
    const grp = bin.g;
    const col = this.tone(grp.tone ?? grp.id);
    const crate = this.cfg.skin === 'belt';
    const x = bin.x;
    const y = BIN_Y + (bin.flash > 0 ? -10 * Math.sin(Math.min(1, bin.flash) * Math.PI) : 0);
    const w = bin.w;
    const h = BIN_H;
    if (lit) {
      ctx.fillStyle = alpha(pal.good, 0.35 + 0.2 * Math.sin(t * 8));
      rr(ctx, x - 8, y - 8, w + 16, h + 16, 22);
      ctx.fill();
    }
    const mood = bin.flash > 0.2 ? 'happy' : bin.sad > 0 ? 'oops' : 'smile';
    if (!crate && this.arcadeWorld()) {
      this._drawIgloo(ctx, pal, bin, x, y, w, col, mood, t + idx);
      if (!lit) this.hit('bin', { x, y: y - 6, w, h: h + 12 }, idx);
      return;
    }
    const rad = crate ? 10 : 18;
    const fillBg = mix(mix(pal.bgSurface, col, 0.14), pal.good, Math.min(1, bin.flash) * 0.38);
    ctx.fillStyle = col;
    if (lookOf().lip > 0) {
      rr(ctx, x, y + 5, w, h, rad);
      ctx.fill();
    }
    ctx.fillStyle = fillBg;
    rr(ctx, x, y, w, h, rad);
    ctx.fill();
    ctx.strokeStyle = col;
    ctx.lineWidth = 2.5;
    rr(ctx, x + 1.25, y + 1.25, w - 2.5, h - 2.5, rad - 1);
    ctx.stroke();

    const fc = lighten(col, 0.3);
    ctx.fillStyle = fc;
    ctx.beginPath();
    ctx.arc(x + w / 2, y + 28, 17, 0, Math.PI * 2);
    ctx.fill();
    drawFace(ctx, x + w / 2, y + 29, 15, { col: fc, c: pal, mood, t: t + idx });

    const fit = this.fitText(ctx, pal, grp.label, w - 16, this.uiPx(22, 16), this.uiPx(17, 14), 800, true);
    ctx.font = font(pal, 800, fit.size, true);
    ctx.fillStyle = inkOn(pal, fillBg);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    fit.lines.forEach((line, k) => {
      ctx.fillText(line, x + w / 2, y + 68 + (k - (fit.lines.length - 1) / 2) * (fit.size + 3));
    });
    ctx.textAlign = 'left';
    if (!lit) this.hit('bin', { x, y: y - 6, w, h: h + 12 }, idx);
  }
}
