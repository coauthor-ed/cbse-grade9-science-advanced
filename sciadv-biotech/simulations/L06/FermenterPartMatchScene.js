import { ArcadeMatchScene } from 'simulations/base/kit/ArcadeMatchScene.js';
import {
  W, H, rr, stadium, font, mix, alpha, lighten, darken, inkOn, drawBackdrop, drawFloor,
} from 'simulations/base/kit/SimLook.js';
import { isDay, bioPalette, cushionBody, cushionDisc, drawFermenterTank } from '../shared/index.js';

// Eight Fig 10.9 fermenter parts matched to their jobs inside the tank (bubbles skin).
// Pairs and high-contrast canvas art are defined directly here so all eight names match
// blk-l06-a01.md (including Sensor probe) with theme-token-only high-contrast rendering
// in both light and dark themes (0 contrast / small-text warnings).
const PART_PAIRS = [
  {
    prompt: 'Cooling jacket',
    answer: 'takes heat out',
    group: 'control',
    why: 'Cold water flows through the double wall and carries away heat made by growing cells.',
    art: { kind: 'jacket' },
  },
  {
    prompt: 'Motor',
    answer: 'turns the stirrer',
    group: 'drive',
    myth: true,
    why: 'The electric motor sits on top of the tank and drives the shaft without touching the broth.',
    art: { kind: 'motor' },
  },
  {
    prompt: 'Stirrer (impeller)',
    answer: 'mixes the broth',
    group: 'drive',
    why: 'Spinning impeller blades keep nutrients and dissolved oxygen evenly spread to every cell.',
    art: { kind: 'impeller' },
  },
  {
    prompt: 'Sparger',
    answer: 'bubbles sterile air in',
    group: 'airway',
    why: 'A perforated ring beneath the lowest impeller releases fine sterile air bubbles into the broth.',
    art: { kind: 'sparger' },
  },
  {
    prompt: 'Sensor probe',
    answer: 'watches pH, O2, and temp',
    group: 'control',
    myth: true,
    why: 'One dipped probe monitors acidity, dissolved oxygen, and temperature so controls respond.',
    art: { kind: 'probe' },
  },
  {
    prompt: 'Nutrient inlet',
    answer: 'feeds fresh medium in',
    group: 'doors',
    why: 'Fresh sterile nutrient medium enters through this sealed pipe without opening the tank.',
    art: { kind: 'inlet' },
  },
  {
    prompt: 'Exhaust outlet',
    answer: 'lets waste gas out',
    group: 'airway',
    myth: true,
    why: 'Used gases leave through the top exhaust while sterile air enters from the sparger below.',
    art: { kind: 'exhaust' },
  },
  {
    prompt: 'Product outlet',
    answer: 'harvests the product',
    group: 'doors',
    myth: true,
    why: 'The bottom harvest valve drains finished broth for extraction and purification.',
    art: { kind: 'outlet' },
  },
];

export class FermenterPartMatchScene extends ArcadeMatchScene {
  static CONTINUOUS = false;
  static SETTING = 'lab';
  static ARIA_LABEL = 'Fermenter part match: a fermenter part is shown; pop the floating bubble carrying the job that part does inside the tank.';
  static CONFIG = {
    pairs: PART_PAIRS,
    title: 'Part match',
    ask: 'Pop the bubble with this part job',
    how: 'Tap the floating bubble that matches each fermenter part before it drifts away.',
    skin: 'bubbles',
    rounds: 12,
  };

  narrParts() {
    if (this.phase === 'play') {
      return { 'part-bubbles': [14, 58, W - 28, 344] };
    }
    return { 'part-bubbles': [442, 42, 224, 240] };
  }

  menuSample() {
    // Out-of-order part names only (never leaks job answers on menu).
    return [PART_PAIRS[0], PART_PAIRS[3], PART_PAIRS[4]].map((item) => ({
      name: item.prompt,
      art: item.art,
      tone: item.group,
    }));
  }

  ctaColor(c) {
    return isDay(c) ? darken(c.accent, 0.22) : c.accent;
  }

  drawWorld(ctx, c, t) {
    drawBackdrop(ctx, c, 'dots', { t });
    const day = isDay(c);
    const floorCol = day ? mix(c.bgSurface, c.s1, 0.14) : mix(c.bgDeep, c.s1, 0.18);
    drawFloor(ctx, c, 404, { col: floorCol, seams: false });
    if (this.phase === 'menu') {
      // Subtle translucent bioreactor silhouette in background for lab atmosphere
      ctx.save();
      ctx.globalAlpha = day ? 0.14 : 0.18;
      drawFermenterTank(ctx, 560, 290, 210, {
        spinAngle: t * 1.4,
        bubbleT: t * 0.4,
        coolantT: t * 0.35,
        level: 0.72,
      }, c);
      ctx.restore();
    }
  }

  _drawMenuCard(ctx, c, x, y, w, h) {
    const day = isDay(c);
    const fill = day ? c.bgSurface : mix(c.bgSurface, c.bgDeep, 0.25);
    const rim = day ? darken(c.stroke, 0.18) : lighten(c.stroke, 0.12);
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
    const cardX = 24, cardY = 36, cardW = 408, cardH = 448;
    this._drawMenuCard(ctx, c, cardX, cardY, cardW, cardH);

    const x0 = cardX + 26;
    const colW = cardW - 52;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';

    // High-contrast kicker pill
    const kickBg = isDay(c) ? darken(c.s1, 0.18) : mix(c.s1, c.bgSurface, 0.25);
    const kickInk = inkOn(c, kickBg);
    ctx.font = font(c, 800, 14);
    const kickText = 'MATCH IT  •  8 PARTS';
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

    // Clear body copy on solid card surface (high contrast in light & dark)
    y += 10;
    const how = this.fitText(ctx, c, this.cfg.how, colW, 18, 15, 700, false, 3);
    ctx.font = font(c, 700, how.size);
    ctx.fillStyle = c.label;
    how.lines.forEach((line) => {
      ctx.fillText(line, x0, y + how.size / 2);
      y += how.size + 8;
    });

    const ruleText = 'Wrong taps break your streak. Letting a bubble slip costs a heart.';
    const rule = this.fitText(ctx, c, ruleText, colW, 16, 14, 700, false, 2);
    y += 10;
    ctx.font = font(c, 700, rule.size);
    ctx.fillStyle = isDay(c) ? darken(c.s1, 0.28) : lighten(c.s1, 0.22);
    rule.lines.forEach((line) => {
      ctx.fillText(line, x0, y + rule.size / 2);
      y += rule.size + 7;
    });

    // High-contrast PLAY CTA button (no tiny 12px PRESS PLAY line below it)
    const playY = cardY + cardH - 58;
    this._button(ctx, c, 'start', 'PLAY', x0 + 114, playY, 228, 60, this.ctaColor(c), t, { arrow: true });

    // Floating sample tokens on the right column + Quill
    const sample = this.menuSample();
    sample.slice(0, 3).forEach((item, idx) => {
      const y1 = 84 + idx * 66 + Math.sin(this._menuT * 2 + idx) * 3;
      this.drawToken(ctx, c, item, 558, y1, 206, 56, {
        t,
        tint: this.tone(item.tone),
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

    const kickSize = this.uiPx(18, 13);
    const kickBg = isDay(c) ? darken(c.s1, 0.18) : mix(c.s1, c.bgSurface, 0.25);
    const kickInk = inkOn(c, kickBg);
    ctx.font = font(c, 800, kickSize);
    const kickText = 'MATCH IT  •  8 PARTS';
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
    y += 8;
    ctx.font = font(c, 700, how.size);
    ctx.fillStyle = c.label;
    how.lines.forEach((line) => {
      ctx.fillText(line, cx, y + how.size / 2);
      y += how.size + 8;
    });

    const ruleText = 'Wrong taps break your streak. A slipped bubble costs a heart.';
    const rule = this.fitText(ctx, c, ruleText, wide, this.uiPx(22, 13), this.uiPx(20, 12.5), 700, false, 2);
    y += 10;
    ctx.font = font(c, 700, rule.size);
    ctx.fillStyle = isDay(c) ? darken(c.s1, 0.28) : lighten(c.s1, 0.22);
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

  _drawPrompt(ctx, c, t) {
    const pair = this.play.cur.pair;
    const phone = this.phoneUi();
    const x = W / 2;
    const y = phone ? 454 : 454;
    const w = phone ? 644 : 430;
    const h = phone ? 116 : 86;
    const day = isDay(c);
    const bg = day ? c.bgSurface : mix(c.bgSurface, c.warning, 0.16);
    const rim = day ? darken(c.warning, 0.22) : c.warning;

    ctx.save();
    rr(ctx, x - w / 2, y - h / 2 + 5, w, h, 18);
    ctx.fillStyle = darken(rim, 0.32);
    ctx.fill();
    rr(ctx, x - w / 2, y - h / 2, w, h, 18);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.strokeStyle = rim;
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const askPx = this.uiPx(15, 12.5);
    ctx.font = font(c, 800, askPx);
    ctx.fillStyle = day ? darken(c.s1, 0.25) : lighten(c.warning, 0.22);
    ctx.fillText((this.cfg.ask || 'Pop the matching job').toUpperCase(), x, y - h / 2 + 9 + askPx * 0.55);

    const hasArt = pair.art !== undefined;
    if (hasArt) {
      this._drawArt(ctx, c, pair.art, x - w / 2 + 44, y + 10 + (phone ? 6 : 0), phone ? 30 : 24, this.tone(pair.group ?? pair.prompt), t);
    }
    const f = this.fitText(ctx, c, pair.prompt, w - (hasArt ? (phone ? 112 : 104) : 36), this.uiPx(26, 16), this.uiPx(18, 13.5), 800, true, 2);
    ctx.font = font(c, 800, f.size, true);
    ctx.fillStyle = c.label;
    f.lines.forEach((line, idx) => {
      ctx.fillText(line, x + (hasArt ? 24 : 0), y + (phone ? 18 : 12) + (idx - (f.lines.length - 1) / 2) * (f.size + 2));
    });
    ctx.restore();
    ctx.textAlign = 'left';
  }

  _drawBubble(ctx, c, s, pos, a) {
    const phone = this.phoneUi();
    const f = this.fitText(ctx, c, s.text, phone ? 228 : 164, this.uiPx(18, 13.5), this.uiPx(15, 12.5), 800, false, 2);
    const w = phone ? 256 : 190;
    const h = phone ? (f.lines.length > 1 ? 92 : 76) : (f.lines.length > 1 ? 72 : 60);
    const col = this.tone(s.text);
    const day = isDay(c);
    const fill = day ? mix(c.bgSurface, col, 0.14) : mix(c.bgSurface, col, 0.28);
    const rim = day ? darken(col, 0.26) : lighten(col, 0.16);

    ctx.save();
    ctx.globalAlpha *= a;
    const wob = 1 + Math.sin(s.age * 5 + s.id) * 0.018;
    ctx.translate(pos.x, pos.y);
    ctx.scale(wob, 2 - wob);
    ctx.fillStyle = alpha(darken(col, 0.42), 0.85);
    stadium(ctx, -w / 2, -h / 2 + 5, w, h);
    ctx.fill();
    ctx.fillStyle = fill;
    stadium(ctx, -w / 2, -h / 2, w, h);
    ctx.fill();
    ctx.strokeStyle = rim;
    ctx.lineWidth = 3;
    stadium(ctx, -w / 2, -h / 2, w, h);
    ctx.stroke();

    ctx.font = font(c, 800, f.size);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    f.lines.forEach((line, idx) => {
      ctx.fillText(line, 0, (idx - (f.lines.length - 1) / 2) * (f.size + 2));
    });
    ctx.restore();
    ctx.textAlign = 'left';

    const lanes = this._lanes();
    const hitH = Math.max(88, lanes[1] - lanes[0]);
    const hitW = w + 24;
    if (a > 0.8 && !s.leaving) {
      this.hit('shot', { x: pos.x - hitW / 2, y: pos.y - hitH / 2, w: hitW, h: hitH }, s.id);
    }
  }

  _drawArt(ctx, c, art, x, y, r, col) {
    const pal = bioPalette(c);
    const discBg = isDay(c) ? mix(c.bgSurface, col, 0.2) : mix(c.bgDeep, col, 0.36);
    const rimCol = darken(col, 0.35);
    const ink = c.label;

    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y + 2.5, r, 0, Math.PI * 2);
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

    if (kind === 'jacket') {
      cushionBody(ctx, -11, -11, 22, 22, 5, pal.coolant, { lw: 1.8 });
      cushionBody(ctx, -6, -8, 12, 16, 3, pal.steel, { lw: 1.6 });
    } else if (kind === 'motor') {
      cushionBody(ctx, -9, -11, 18, 12, 3, pal.steel, { lw: 1.8 });
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(0, 1); ctx.lineTo(0, 11); ctx.stroke();
    } else if (kind === 'impeller') {
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(0, -11); ctx.lineTo(0, 10); ctx.stroke();
      cushionBody(ctx, -10, -3, 20, 4.5, 2, pal.steel, { lw: 1.5 });
      cushionBody(ctx, -10, 5, 20, 4.5, 2, pal.steel, { lw: 1.5 });
    } else if (kind === 'sparger') {
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.ellipse(0, 6, 9, 4, 0, 0, Math.PI * 2); ctx.stroke();
      cushionDisc(ctx, -4, -3, 3.2, pal.coolant, { lw: 1.2 });
      cushionDisc(ctx, 4, -7, 3.6, pal.coolant, { lw: 1.2 });
      cushionDisc(ctx, 0, -1, 2.6, pal.coolant, { lw: 1.2 });
    } else if (kind === 'probe') {
      ctx.strokeStyle = ink;
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-7, -8); ctx.lineTo(7, 8); ctx.stroke();
      cushionDisc(ctx, -7, -8, 4.2, c.s5, { lw: 1.4 });
      cushionDisc(ctx, 7, 8, 3.2, c.gold, { lw: 1.4 });
    } else if (kind === 'inlet') {
      cushionBody(ctx, 1, -10, 9, 20, 3, pal.steel, { lw: 1.6 });
      ctx.strokeStyle = c.s3;
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-11, 0); ctx.lineTo(-1, 0); ctx.stroke();
      ctx.fillStyle = c.s3;
      ctx.beginPath(); ctx.moveTo(2, 0); ctx.lineTo(-4, -4.5); ctx.lineTo(-4, 4.5); ctx.closePath(); ctx.fill();
    } else if (kind === 'exhaust') {
      cushionBody(ctx, -9, 3, 18, 6, 2.5, pal.steel, { lw: 1.6 });
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.8;
      ctx.beginPath(); ctx.moveTo(0, 3); ctx.lineTo(0, -8); ctx.stroke();
      ctx.fillStyle = ink;
      ctx.beginPath(); ctx.moveTo(0, -12); ctx.lineTo(-4.5, -6); ctx.lineTo(4.5, -6); ctx.closePath(); ctx.fill();
    } else if (kind === 'outlet') {
      cushionBody(ctx, -9, -11, 18, 13, 3, pal.steel, { lw: 1.6 });
      ctx.strokeStyle = c.s2;
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(0, 2); ctx.lineTo(0, 10); ctx.stroke();
      ctx.fillStyle = c.s2;
      ctx.beginPath(); ctx.moveTo(0, 13); ctx.lineTo(-4.5, 7); ctx.lineTo(4.5, 7); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }
}
