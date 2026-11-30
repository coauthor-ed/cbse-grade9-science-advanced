// BaseUnitBuilderScene - blk-l03-s03 (3 beats, position below). A fraction-bar builder on a
// wooden board hung on the lab wall, built from the course rack's own unit blocks
// (shared/UnitRack.js drawUnitBlock, same colour per quantity). Every beat settles to a preset;
// the learner may tap a block to move it across the bar, tap its power chip to step 1 -> 2 -> 3,
// and in beat 1 turn the prefix dial. The result panel reads what is built, live.
// b0: m on top, s below -> m/s, speed. b1: the g block with the dial on milli -> mg = 1/1000 g;
// the small rack beside gains no slot. b2: kg and m on top, s below at power 2 -> N = kg m/s^2.
import { SimScene } from 'simulations/base/kit/SimScene.js';
import { alpha, mix, darken, lighten, inkOn, font, clamp01, rr, ellipse, pill, outBack, lerp } from 'simulations/base/kit/SimLook.js';
import { figureLook } from 'simulations/base/kit/SimFigure.js';
import { drawLabWall, drawRack, drawUnitBlock, RACK_W, RACK_H, RACK_QTY } from '../shared/UnitRack.js';
import { woodCol, steelCol, toneCol } from '../shared/MeasureKit.js';

const S_SPEED = 0, S_DOSE = 1, S_FORCE = 2;
const MAP = [S_SPEED, S_DOSE, S_FORCE].map((i) => [{ idx: i, dwellMs: null }]);
const SUP = { 2: String.fromCharCode(178), 3: String.fromCharCode(179) };
const MIDX = 218;                    // builder centre x
const TOP_Y = 150, BAR_Y = 236, BOT_Y = 322;
const BW = 104, BH = 76;
const BOARD = { x: 18, y: 26, w: 400, h: 432 };
const PANEL = { x: 434, y: 26, w: 230, h: 262 };
const MINI = { x: 444, y: 330, s: 0.33 };
const DIAL = { x: MIDX, y: 352, r: 46 };
const PREFIXES = ['milli', 'plain', 'kilo'];
const PRE_ANG = { milli: Math.PI * 1.17, plain: Math.PI * 1.5, kilo: Math.PI * 1.83 };
const PRE_SYM = { milli: 'm', plain: '', kilo: 'k' };
// unit -> rack slot (the block colour comes from that slot's quantity)
const SLOT = { m: 0, kg: 1, g: 1, s: 2 };
const TONE = { m: 1, kg: 2, g: 2, s: 3 };

function preset(stage) {
  if (stage === S_DOSE) return { items: [{ u: 'g', row: 0, pow: 1, at: 0.15 }], prefix: 'milli', dialAt: 0.75 };
  if (stage === S_FORCE) {
    return { items: [
      { u: 'kg', row: 0, pow: 1, at: 0.15 },
      { u: 'm', row: 0, pow: 1, at: 0.65 },
      { u: 's', row: 1, pow: 2, at: 1.15, powAt: 1.75 },
    ], prefix: 'plain' };
  }
  return { items: [{ u: 'm', row: 0, pow: 1, at: 0.15 }, { u: 's', row: 1, pow: 1, at: 0.7 }], prefix: 'plain' };
}
const RESULT_AT = [1.35, 1.45, 2.15];

export class BaseUnitBuilderScene extends SimScene {
  static BEAT_STEP_MAP = MAP;
  static NOTE_STAGE = -1;
  static ARIA_LABEL = 'A fraction-bar builder made of unit blocks from the rack. Metre over second builds m/s for speed. The gram block with the prefix dial on milli builds mg, a thousandth of a gram, and the rack gets no new slot. Kilogram and metre over second squared build the newton, N = kg m/s squared.';
  static CONTROLS = [];

  enter(stage) {
    const p = preset(stage);
    this.build = p.items.map((it) => ({ ...it, from: it.row, movedAt: -9, powFrom: it.powAt ? 1 : it.pow }));
    this.prefix = p.prefix;
    this.prefixFrom = p.dialAt != null ? 'plain' : p.prefix;
    this.dialAt = p.dialAt ?? -9;
    this.touchAt = -9;
    this.lastHit = null;
  }

  update() {}

  busy() {
    return this.age < RESULT_AT[this.stage] + 1.0 || this.age - this.touchAt < 0.8;
  }

  // ---- model -------------------------------------------------------------
  _sym(it) { return it.u === 'g' ? PRE_SYM[this.prefix] + 'g' : it.u; }

  _side(row) {
    return this.build.filter((it) => it.row === row).map((it) => this._sym(it) + (it.pow > 1 ? SUP[it.pow] : '')).join(' ');
  }

  /** What the result panel reads for the current build. */
  _result() {
    const top = this._side(0), bot = this._side(1);
    const raw = !top && !bot ? '?' : (top || '1') + (bot ? '/' + bot : '');
    const sq = 's' + SUP[2];
    if (raw === 'm/s') return { big: 'm/s', eq: 'metre / second', word: 'speed', icon: 'speedo', key: 'speed' };
    if (raw === 'mg') return { big: 'mg', eq: '= 1/1000 g', word: 'dose', icon: 'tablet', key: 'dose' };
    if (raw === 'kg') return { big: 'kg', eq: '= 1000 g', word: '', icon: '', key: 'kilo' };
    if ((raw === 'kg m/' + sq || raw === 'm kg/' + sq)) return { big: 'N', eq: '= kg m/' + sq, word: 'force', icon: 'push', key: 'force' };
    return { big: raw, eq: '', word: '', icon: '', key: 'raw' };
  }

  // ---- layout ------------------------------------------------------------
  _rowY(row) { return row === 0 ? TOP_Y : BOT_Y; }

  /** Block centres for the current build: each row centred under the bar. */
  _layout() {
    const out = new Map();
    const dose = this.stage === S_DOSE;
    for (const row of [0, 1]) {
      const its = this.build.filter((it) => it.row === row);
      const slotW = BW + 44;
      const total = its.length * slotW - 44;
      let x = MIDX - total / 2 + BW / 2 + (dose ? 28 : 0);
      for (const it of its) { out.set(it, { x, y: this._rowY(row) }); x += slotW; }
    }
    return out;
  }

  _chipPos(pos) { return { x: pos.x + BW / 2 + 8, y: pos.y - BH / 2 - 4 }; }

  // ---- input -------------------------------------------------------------
  pointerDown(p) {
    const lay = this._layout();
    const d2 = (a, b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
    // power chips first (their hit circle reaches past the drawn chip)
    for (const it of this.build) {
      const pos = lay.get(it);
      if (d2(p, this._chipPos(pos)) < 44 * 44) {
        it.powFrom = it.pow; it.powAt = this.age; it.pow = it.pow % 3 + 1;
        return this._touched();
      }
    }
    if (this.stage === S_DOSE) {
      for (const pre of PREFIXES) {
        const lp = this._labelPos(pre);
        if (d2(p, lp) < 48 * 48) return this._setPrefix(pre);
      }
      if (d2(p, DIAL) < 64 * 64) return this._setPrefix(PREFIXES[(PREFIXES.indexOf(this.prefix) + 1) % 3]);
      return;
    }
    for (const it of this.build) {
      const pos = lay.get(it);
      if (Math.abs(p.x - pos.x) < BW / 2 + 6 && Math.abs(p.y - pos.y) < BH / 2 + 10) {
        const before = new Map([...lay].map(([k, v]) => [k, v]));
        it.from = it.row; it.row = 1 - it.row; it.movedAt = this.age;
        this._movedFrom = before;
        return this._touched();
      }
    }
  }

  _setPrefix(pre) {
    if (pre === this.prefix) return;
    this.prefixFrom = this.prefix; this.prefix = pre; this.dialAt = this.age;
    this._touched();
  }

  _touched() { this.touchAt = this.age; this.animateFor(900); }

  // ---- drawing -----------------------------------------------------------
  draw(ctx, c) {
    drawLabWall(ctx, c, { tileTop: 300, benchY: 470 });
    this._board(ctx, c);
    if (this.stage !== S_DOSE) this._bar(ctx, c);
    if (this.stage === S_DOSE) this._dial(ctx, c);
    this._blocks(ctx, c);
    this._panel(ctx, c);
    this._mini(ctx, c);
  }

  _board(ctx, c) {
    const { x, y, w, h } = BOARD;
    const wood = woodCol(c);
    rr(ctx, x, y + 7, w, h, 20); ctx.fillStyle = darken(wood, 0.45); ctx.fill();
    rr(ctx, x, y, w, h, 20); ctx.fillStyle = wood; ctx.fill();
    rr(ctx, x + 10, y + 4, w - 20, 7, 3); ctx.fillStyle = alpha(lighten(wood, 0.4), 0.8); ctx.fill();
    // painted board inside the frame, one cushion shade, one light corner
    const face = mix(c.raised, c.bgSurface, 0.35);
    rr(ctx, x + 16, y + 16, w - 32, h - 32, 12); ctx.fillStyle = darken(face, 0.12); ctx.fill();
    rr(ctx, x + 16, y + 16, w - 32, h - 38, 12); ctx.fillStyle = face; ctx.fill();
    const g = ctx.createRadialGradient(x + 60, y + 50, 4, x + 60, y + 50, 260);
    g.addColorStop(0, alpha(lighten(face, 0.35), 0.5)); g.addColorStop(1, alpha(face, 0));
    rr(ctx, x + 16, y + 16, w - 32, h - 38, 12); ctx.fillStyle = g; ctx.fill();
    rr(ctx, x, y, w, h, 20); ctx.lineWidth = 3; ctx.strokeStyle = darken(wood, 0.55); ctx.stroke();
    // grain on the frame
    ctx.strokeStyle = alpha(darken(wood, 0.3), 0.45); ctx.lineWidth = 2;
    for (const yy of [y + 9, y + h - 9]) { ctx.beginPath(); ctx.moveTo(x + 40, yy); ctx.lineTo(x + w - 60, yy); ctx.stroke(); }
    // hanging pegs
    for (const px of [x + 70, x + w - 70]) {
      ellipse(ctx, px, y - 2, 9, 9); ctx.fillStyle = darken(steelCol(c), 0.3); ctx.fill();
      ellipse(ctx, px - 2, y - 4, 3, 3); ctx.fillStyle = lighten(steelCol(c), 0.4); ctx.fill();
    }
  }

  _bar(ctx, c) {
    const st = steelCol(c);
    const w = 320, x = MIDX - w / 2;
    const k = outBack(clamp01(this.age / 0.4));
    const ww = w * k;
    rr(ctx, MIDX - ww / 2, BAR_Y - 6, ww, 16, 8); ctx.fillStyle = darken(st, 0.45); ctx.fill();
    rr(ctx, MIDX - ww / 2, BAR_Y - 9, ww, 15, 7); ctx.fillStyle = st; ctx.fill();
    rr(ctx, MIDX - ww / 2 + 8, BAR_Y - 7, Math.max(0, ww - 16), 4, 2); ctx.fillStyle = alpha(lighten(st, 0.55), 0.85); ctx.fill();
    if (k > 0.98) {
      for (const ex of [x, x + w]) {
        ellipse(ctx, ex, BAR_Y - 1, 11, 11); ctx.fillStyle = darken(st, 0.25); ctx.fill();
        ellipse(ctx, ex - 2, BAR_Y - 4, 4, 4); ctx.fillStyle = lighten(st, 0.5); ctx.fill();
      }
    }
  }

  _blocks(ctx, c) {
    const lay = this._layout();
    const prev = this._movedFrom;
    for (const it of this.build) {
      const pos = lay.get(it);
      const u = clamp01((this.age - it.at) / 0.55);
      if (u <= 0) continue;
      let x = pos.x, y = pos.y - (1 - outBack(u)) * 80;
      const mv = clamp01((this.age - it.movedAt) / 0.55);
      if (mv < 1 && prev && prev.get(it)) {
        const e = outBack(mv);
        x = lerp(prev.get(it).x, pos.x, e); y = lerp(prev.get(it).y, pos.y, e);
      }
      const col = toneCol(c, TONE[it.u]);
      const a = clamp01(u * 3);
      if (it.u === 'g') this._prefixTab(ctx, c, x - BW / 2 - 22, y, a);
      drawUnitBlock(ctx, c, it.u, x, y, { col, w: BW, h: BH, size: 46, a });
      this._powChip(ctx, c, it, this._chipPos({ x, y }), a);
    }
  }

  // A brass prefix tab glued to the left of the g block: m (milli), k (kilo), none (plain).
  _prefixTab(ctx, c, x, y, a) {
    const sym = PRE_SYM[this.prefix];
    const pop = clamp01((this.age - this.dialAt - 0.3) / 0.4);
    if (!sym) return;
    const s = outBack(pop) * a;
    if (s <= 0.01) return;
    const w = 50 * s, h = 62 * s;
    ctx.save();
    rr(ctx, x - w / 2, y - h / 2 + 5, w, h, 10); ctx.fillStyle = darken(c.gold, 0.45); ctx.fill();
    rr(ctx, x - w / 2, y - h / 2, w, h, 10); ctx.fillStyle = c.gold; ctx.fill();
    rr(ctx, x - w / 2 + 6, y - h / 2 + 4, Math.max(0, w - 12), 5, 2); ctx.fillStyle = alpha(lighten(c.gold, 0.45), 0.8); ctx.fill();
    rr(ctx, x - w / 2, y - h / 2, w, h, 10); ctx.lineWidth = 3; ctx.strokeStyle = darken(c.gold, 0.55); ctx.stroke();
    ctx.font = font(c, 700, 40 * s, true);
    ctx.fillStyle = inkOn(c, c.gold);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(sym, x, y + 2);
    ctx.restore();
  }

  // The power stepper on a block: a round chip at its top-right corner showing the power.
  _powChip(ctx, c, it, p, a) {
    const pu = it.powAt != null ? clamp01((this.age - it.powAt) / 0.45) : 1;
    const pow = pu < 0.35 ? it.powFrom : it.pow;
    const on = pow > 1;
    const r = 26 * (pu < 1 ? 1 + 0.25 * Math.sin(pu * Math.PI) : 1);
    const bg = on ? c.gold : mix(c.raised, c.bgSurface, 0.2);
    ctx.save();
    ctx.globalAlpha *= a;
    ellipse(ctx, p.x, p.y + 4, r, r); ctx.fillStyle = darken(bg, 0.4); ctx.fill();
    ellipse(ctx, p.x, p.y, r, r); ctx.fillStyle = bg; ctx.fill();
    ellipse(ctx, p.x - r * 0.5, p.y - r * 0.55, r * 0.22, r * 0.1); ctx.fillStyle = alpha(lighten(bg, 0.5), 0.7); ctx.fill();
    ellipse(ctx, p.x, p.y, r, r); ctx.lineWidth = 3; ctx.strokeStyle = on ? darken(c.gold, 0.5) : alpha(c.stroke, 0.8); ctx.stroke();
    ctx.font = font(c, 700, 32, true);
    ctx.fillStyle = on ? inkOn(c, c.gold) : c.labelMuted;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(pow), p.x, p.y + 2);
    ctx.restore();
  }

  _labelPos(pre) {
    const a = PRE_ANG[pre];
    const rr2 = pre === 'plain' ? 76 : 112;
    return { x: DIAL.x + Math.cos(a) * rr2, y: DIAL.y + Math.sin(a) * rr2 * 0.8 };
  }

  // The prefix dial: a steel knob with three marks, one needle; the chosen word is a gold chip.
  _dial(ctx, c) {
    const st = steelCol(c);
    const { x, y, r } = DIAL;
    ellipse(ctx, x, y + 6, r + 8, r + 8); ctx.fillStyle = darken(st, 0.5); ctx.fill();
    ellipse(ctx, x, y, r + 8, r + 8); ctx.fillStyle = st; ctx.fill();
    ellipse(ctx, x, y, r - 4, r - 4); ctx.fillStyle = mix(c.raised, c.bgSurface, 0.1); ctx.fill();
    ellipse(ctx, x - r * 0.3, y - r * 0.55, r * 0.35, r * 0.14); ctx.fillStyle = alpha(lighten(st, 0.6), 0.7); ctx.fill();
    ellipse(ctx, x, y, r + 8, r + 8); ctx.lineWidth = 3; ctx.strokeStyle = darken(st, 0.55); ctx.stroke();
    ctx.lineCap = 'round';
    for (const pre of PREFIXES) {
      const a = PRE_ANG[pre];
      ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * (r - 2), y + Math.sin(a) * (r - 2)); ctx.lineTo(x + Math.cos(a) * (r + 6), y + Math.sin(a) * (r + 6));
      ctx.lineWidth = 5; ctx.strokeStyle = darken(st, 0.5); ctx.stroke();
    }
    const u = outBack(clamp01((this.age - this.dialAt) / 0.6));
    const ang = lerp(PRE_ANG[this.prefixFrom], PRE_ANG[this.prefix], u);
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(ang) * (r - 10), y + Math.sin(ang) * (r - 10));
    ctx.lineWidth = 9; ctx.strokeStyle = darken(c.gold, 0.35); ctx.stroke();
    ctx.lineWidth = 6; ctx.strokeStyle = c.gold; ctx.stroke();
    ellipse(ctx, x, y, 11, 11); ctx.fillStyle = darken(st, 0.35); ctx.fill();
    const settled = u >= 0.6;
    for (const pre of PREFIXES) {
      const lp = this._labelPos(pre);
      const on = settled ? pre === this.prefix : pre === this.prefixFrom;
      if (on) pill(ctx, c, pre, lp.x, lp.y, { size: 28, bg: c.gold, display: true });
      else {
        ctx.font = font(c, 700, 27);
        ctx.fillStyle = c.labelMuted;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(pre, lp.x, lp.y);
      }
    }
  }

  _panel(ctx, c) {
    const { x, y, w, h } = PANEL;
    const res = this._result();
    const k = clamp01((this.age - RESULT_AT[this.stage]) / 0.5);
    const live = this.age - this.touchAt < 0.6 ? clamp01((this.age - this.touchAt) / 0.5) : 1;
    const named = res.key === 'speed' || res.key === 'dose' || res.key === 'force';
    // a rimmed panel with a lip
    rr(ctx, x, y + 6, w, h, 18); ctx.fillStyle = darken(c.raised, 0.35); ctx.fill();
    rr(ctx, x, y, w, h, 18); ctx.fillStyle = c.raised; ctx.fill();
    rr(ctx, x, y + h * 0.55, w, h * 0.45, 18); ctx.fillStyle = alpha(darken(c.raised, 0.06), 0.7); ctx.fill();
    rr(ctx, x + 14, y + 6, w - 28, 6, 3); ctx.fillStyle = alpha(lighten(c.raised, 0.5), 0.7); ctx.fill();
    if (named && k > 0) {
      ctx.save(); ctx.shadowColor = alpha(c.gold, 0.6 * k); ctx.shadowBlur = 22 * k;
      rr(ctx, x, y, w, h, 18); ctx.lineWidth = 4; ctx.strokeStyle = alpha(c.gold, k); ctx.stroke(); ctx.restore();
    } else { rr(ctx, x, y, w, h, 18); ctx.lineWidth = 3; ctx.strokeStyle = alpha(c.stroke, 0.9); ctx.stroke(); }
    if (k <= 0) {
      ctx.font = font(c, 700, 84, true); ctx.fillStyle = alpha(c.labelMuted, 0.5);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('?', x + w / 2, y + 140);
      return;
    }
    const pop = outBack(k) * (0.9 + 0.1 * outBack(live));
    // icon + word
    const ka = clamp01((this.age - RESULT_AT[this.stage] - 0.2) / 0.4);
    if (res.icon) {
      ctx.save(); ctx.globalAlpha *= ka;
      const ix = res.word.length > 6 ? x + 40 : x + 64;
      this._icon(ctx, c, res.icon, ix, y + 56, 26);
      ctx.font = font(c, 800, 30); ctx.fillStyle = c.label;
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText(res.word, ix + 36, y + 58);
      ctx.restore();
    }
    // the reading
    ctx.save();
    ctx.translate(x + w / 2, y + 146);
    ctx.scale(pop, pop);
    let size = 88;
    ctx.font = font(c, 700, size, true);
    const mw = ctx.measureText(res.big).width;
    if (mw > w - 28) { size = Math.max(40, size * (w - 28) / mw); ctx.font = font(c, 700, size, true); }
    ctx.fillStyle = named ? c.label : c.labelMuted;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(res.big, 0, 0);
    ctx.restore();
    if (res.eq) {
      const ke = clamp01((this.age - RESULT_AT[this.stage] - 0.35) / 0.4);
      ctx.save(); ctx.globalAlpha *= ke;
      const long = res.eq.length > 12;
      ctx.font = font(c, 700, long ? 27 : 34, !long);
      ctx.fillStyle = long ? c.labelMuted : c.label;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(res.eq, x + w / 2, y + 226);
      ctx.restore();
    }
  }

  // The small rack beside the board: the slots the blocks came from glow; there is never an eighth.
  _mini(ctx, c) {
    const used = new Set(this.build.map((it) => SLOT[it.u]));
    // the rack outline: every cubby holds its block (letters would draw under 14 px here, so none)
    const slots = RACK_QTY.map((q, i) => ({ unit: null, named: true, lit: used.has(i) ? 1 : 0.4, dim: used.has(i) ? 0 : 0.5, empty: 'blank' }));
    const at = drawRack(ctx, c, { x: MINI.x, y: MINI.y, s: MINI.s, slots, plateText: 0 });
    at.forEach((sl, i) => drawUnitBlock(ctx, c, '', sl.bx, sl.by, { s: MINI.s, w: i < 4 ? 70 : 90, col: c['s' + RACK_QTY[i].tone], a: used.has(i) ? 1 : 0.4, glow: used.has(i) ? 0.7 : 0 }));
    if (this.stage === S_DOSE) {
      const k = clamp01((this.age - 1.9) / 0.45);
      const cx = MINI.x + RACK_W * MINI.s / 2;
      pill(ctx, c, 'no new slot', cx, MINI.y + RACK_H * MINI.s + 26, { size: 27, bg: c.gold, display: true, alpha: k, scale: 0.85 + 0.15 * outBack(k) });
    }
  }

  _icon(ctx, c, kind, x, y, r) {
    ctx.save();
    ctx.translate(x, y);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const ink = darken(c.stroke, 0.3);
    const st = steelCol(c);
    if (kind === 'speedo') {
      ctx.beginPath(); ctx.arc(0, r * 0.35, r * 1.05, Math.PI, 0); ctx.closePath();
      ctx.fillStyle = st; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = ink; ctx.stroke();
      ctx.beginPath(); ctx.arc(0, r * 0.35, r * 0.82, Math.PI, 0); ctx.closePath();
      ctx.fillStyle = lighten(c.glass, 0.75); ctx.fill();
      ctx.lineWidth = 2.5; ctx.strokeStyle = ink;
      for (let k = 0; k <= 4; k++) {
        const a = Math.PI + k * Math.PI / 4;
        ctx.beginPath(); ctx.moveTo(Math.cos(a) * r * 0.78, r * 0.35 + Math.sin(a) * r * 0.78); ctx.lineTo(Math.cos(a) * r * 0.56, r * 0.35 + Math.sin(a) * r * 0.56); ctx.stroke();
      }
      ctx.beginPath(); ctx.moveTo(0, r * 0.35); ctx.lineTo(Math.cos(-0.7) * r * 0.7, r * 0.35 + Math.sin(-0.7) * r * 0.7);
      ctx.lineWidth = 4; ctx.strokeStyle = c.bad; ctx.stroke();
      ellipse(ctx, 0, r * 0.35, 4, 4); ctx.fillStyle = ink; ctx.fill();
    } else if (kind === 'tablet') {
      const face = lighten(c.glass, 0.8);
      ellipse(ctx, 0, r * 0.18, r * 0.95, r * 0.62); ctx.fillStyle = darken(face, 0.3); ctx.fill();
      ellipse(ctx, 0, 0, r * 0.95, r * 0.62); ctx.fillStyle = face; ctx.fill();
      ctx.lineWidth = 2.5; ctx.strokeStyle = ink; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-r * 0.6, 0); ctx.lineTo(r * 0.6, 0); ctx.lineWidth = 3; ctx.strokeStyle = alpha(ink, 0.6); ctx.stroke();
      ellipse(ctx, -r * 0.35, -r * 0.3, r * 0.25, r * 0.1); ctx.fillStyle = alpha(lighten(face, 0.6), 0.9); ctx.fill();
    } else if (kind === 'push') {
      // a wooden box pushed by a hand from the left
      const wood = woodCol(c);
      rr(ctx, -r * 0.05, -r * 0.62, r * 1.15, r * 1.12, 4); ctx.fillStyle = wood; ctx.fill();
      ctx.lineWidth = 2.5; ctx.strokeStyle = darken(wood, 0.55); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-r * 0.05, -r * 0.06); ctx.lineTo(r * 1.1, -r * 0.06); ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = alpha(lighten(wood, 0.4), 0.8); ctx.fillRect(r * 0.05, -r * 0.55, r * 0.9, 3);
      const skin = figureLook(c).skin;
      rr(ctx, -r * 1.35, -r * 0.18, r * 0.8, r * 0.42, r * 0.18); ctx.fillStyle = toneCol(c, 5); ctx.fill();
      ctx.lineWidth = 2; ctx.strokeStyle = darken(toneCol(c, 5), 0.5); ctx.stroke();
      rr(ctx, -r * 0.62, -r * 0.3, r * 0.56, r * 0.58, r * 0.2); ctx.fillStyle = skin; ctx.fill();
      ctx.lineWidth = 2; ctx.strokeStyle = darken(skin, 0.45); ctx.stroke();
      rr(ctx, -r * 0.5, -r * 0.48, r * 0.26, r * 0.26, r * 0.12); ctx.fillStyle = skin; ctx.fill(); ctx.stroke();
      // push arrow above
      ctx.beginPath(); ctx.moveTo(-r * 0.9, -r * 0.95); ctx.lineTo(r * 0.3, -r * 0.95);
      ctx.lineWidth = 3.5; ctx.strokeStyle = c.accent; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(r * 0.45, -r * 0.95); ctx.lineTo(r * 0.18, -r * 1.12); ctx.lineTo(r * 0.18, -r * 0.78); ctx.closePath(); ctx.fillStyle = c.accent; ctx.fill();
    }
    ctx.restore();
  }

  testState() {
    const res = this._result();
    return {
      stage: this.stage,
      top: this.build.filter((it) => it.row === 0).map((it) => this._sym(it) + (it.pow > 1 ? '^' + it.pow : '')),
      bottom: this.build.filter((it) => it.row === 1).map((it) => this._sym(it) + (it.pow > 1 ? '^' + it.pow : '')),
      prefix: this.prefix,
      result: res.big.replace(SUP[2], '2').replace(SUP[3], '3'),
      named: res.key,
      rackSlots: 7,
    };
  }
}
