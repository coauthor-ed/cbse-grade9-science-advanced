// SevenSlotsScene-fill - blk-l03-s02 (3 beats) and blk-l03-s02b (2 beats), keyed by BEAT_MAPS.
// The course unit rack (shared/UnitRack.js). s02 b0: the thermometer lifts off, the temperature
// plate lights and K drops in. b1: A and cd drop in, 0.5 s apart. b2: mol drops in, the rack is
// full, one glow along it and one celebrate. s02b b0: an SI header plate over the full rack, the
// m, kg, s cubbies ringed "from MKS". b1: the rack steps back and three units built from its
// blocks stand in front: m/s, km/h and mg.
import { SimScene } from 'simulations/base/kit/SimScene.js';
import { alpha, darken, lighten, inkOn, font, clamp01, rr, pill, outBack, lerp } from 'simulations/base/kit/SimLook.js';
import { drawLabWall, drawRack, drawPlate, drawUnitBlock, slotsBox, arrive, RACK_W, SI_UNITS } from '../shared/UnitRack.js';
import { drawThermometer } from '../shared/MeasureKit.js';

const S_TEMP = 0, S_CUR = 1, S_MOL = 2, S_SI = 3, S_WHY = 4;
const MAP_S02 = [S_TEMP, S_CUR, S_MOL].map((i) => [{ idx: i, dwellMs: null }]);
const MAP_S02B = [S_SI, S_WHY].map((i) => [{ idx: i, dwellMs: null }]);
const RACK = { x: 6, y: 120 };
const SMALL = { x: 123, y: 20, s: 0.65 };
const THERMO = { x: 74, y: 368, len: 560, angle: -0.13, reading: 37, thick: 30, numberSize: 26 };
// slot -> the stage it arrives in, and its delay inside that stage
const ARRIVE = { 3: [S_TEMP, 0.75], 4: [S_CUR, 0.2], 5: [S_CUR, 0.7], 6: [S_MOL, 0.2] };

export class SevenSlotsSceneFill extends SimScene {
  static BEAT_STEP_MAP = MAP_S02;
  static BEAT_MAPS = { 3: MAP_S02, 2: MAP_S02B };
  static NOTE_STAGE = -1;
  static ARIA_LABEL = 'The seven-slot unit rack fills: kelvin for temperature, ampere for electric current, candela for luminous intensity, mole for amount of substance. Then the full rack is named SI, and units built from it are shown: m/s, km/h and mg.';
  static CONTROLS = [];

  enter(stage) {
    this._cheered = false;
  }

  update() {
    if (this.stage === S_MOL && !this._cheered && this.age >= 0.9) {
      this._cheered = true;
      this.celebrate(340, RACK.y + 170, 16);
    }
  }

  busy() { return this.age < (this.stage === S_MOL ? 2.4 : 1.8); }

  _slots() {
    const st = this.stage, age = this.age;
    const out = [];
    for (let i = 0; i < 7; i++) {
      const s = { unit: SI_UNITS[i], named: true, lit: 1, dim: 0, empty: 'blank' };
      const arr = ARRIVE[i];
      if (arr) {
        const [as, delay] = arr;
        if (st < as) { s.unit = null; s.named = false; s.lit = 0; }
        else if (st === as) {
          s.drop = arrive(age, delay, 0.55);
          s.lit = clamp01((age - delay + 0.3) / 0.3);
          s.named = s.lit > 0;
          s.glow = clamp01((age - delay - 0.4) / 0.3) * 0.7;
        }
      }
      if (st <= S_MOL) {
        const current = arr && arr[0] === st;
        if (!current) s.dim = st === S_MOL ? 0.35 : 0.55;
      }
      if (st === S_SI) s.ring = i < 3 ? clamp01((age - 0.6) / 0.4) : 0;
      out.push(s);
    }
    return out;
  }

  _rackPose() {
    if (this.stage !== S_WHY) return { ...RACK, s: 1 };
    const u = outBack(clamp01(this.age / 0.6), 1.2);
    return { x: lerp(RACK.x, SMALL.x, u), y: lerp(RACK.y, SMALL.y, u), s: lerp(1, SMALL.s, u) };
  }

  draw(ctx, c) {
    drawLabWall(ctx, c, { tileTop: 310, benchY: 474 });
    const pose = this._rackPose();
    const glowAll = this.stage === S_MOL ? clamp01((this.age - 0.8) / 0.5) * 0.9 : 0;
    const slots = drawRack(ctx, c, { ...pose, slots: this._slots(), glowAll, plateText: this.stage === S_WHY ? 0 : 1 });
    if (this.stage === S_WHY) {
      // the rack steps back a little: dim it
      rr(ctx, pose.x - 4, pose.y - 4, RACK_W * pose.s + 8, 340 * pose.s + 12, 16);
      ctx.fillStyle = alpha(c.bgSurface, 0.3 * clamp01(this.age / 0.6)); ctx.fill();
    }
    if (this.stage === S_TEMP) this._drawThermoLift(ctx, c);
    if (this.stage === S_SI) this._drawSI(ctx, c, slots);
    if (this.stage === S_WHY) this._drawBuilt(ctx, c);
  }

  _drawThermoLift(ctx, c) {
    const u = clamp01(this.age / 0.7);
    if (u >= 1) return;
    const e = u * u;
    ctx.save();
    ctx.globalAlpha *= 1 - u;
    drawThermometer(ctx, c, { ...THERMO, x: THERMO.x + e * 60, y: THERMO.y - e * 260 });
    ctx.restore();
  }

  _drawSI(ctx, c, slots) {
    const k = outBack(clamp01((this.age - 0.1) / 0.5));
    const a = clamp01((this.age - 0.1) / 0.2);
    // header plate: SI, centred over the rack
    const w = 170, h = 82, x = 430, y = 14 - (1 - k) * 30;
    ctx.save(); ctx.globalAlpha *= a;
    rr(ctx, x + w / 2 - 3, y + h, 6, 120 - y - h, 3); ctx.fillStyle = darken(c.stroke, 0.2); ctx.fill();
    drawPlate(ctx, c, { x, y, w, h }, ['SI'], { lit: 1, size: 54, display: true });
    ctx.restore();
    // bracket over the three MKS cubbies, with its tag
    const b = slotsBox(slots, 0, 2);
    const kb = clamp01((this.age - 0.6) / 0.4);
    const by = b.y0 - 14;
    ctx.save(); ctx.globalAlpha *= kb;
    ctx.strokeStyle = c.gold; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(b.x0 + 8, by + 8); ctx.lineTo(b.x0 + 8, by); ctx.lineTo(b.x1 - 8, by); ctx.lineTo(b.x1 - 8, by + 8);
    ctx.moveTo(b.x0 + 94, by); ctx.lineTo(b.x0 + 94, by - 10); ctx.stroke();
    ctx.restore();
    pill(ctx, c, 'from MKS', b.x0 + 94, 70, { size: 30, bg: c.gold, display: true, alpha: kb });
  }

  // Three units built from rack blocks: m/s, km/h and mg.
  _drawBuilt(ctx, c) {
    const base = 420;
    const items = [
      { x: 120, at: 0.5, kind: 'frac', top: ['m', c.s1], bot: ['s', c.s3] },
      { x: 340, at: 0.8, kind: 'frac', pre: 'k', top: ['m', c.s1], bot: ['h', c.s3] },
      { x: 560, at: 1.1, kind: 'pre', pre: 'm', main: ['g', c.s2] },
    ];
    for (const it of items) {
      const u = clamp01((this.age - it.at) / 0.55);
      if (u <= 0) continue;
      const e = outBack(u);
      ctx.save();
      ctx.globalAlpha *= clamp01(u * 3);
      ctx.translate(it.x, base + (1 - e) * 60);
      // stand: a small wooden base
      rr(ctx, -95, 34, 190, 18, 8); ctx.fillStyle = darken(c.gold, 0.45); ctx.fill();
      rr(ctx, -95, 30, 190, 16, 8); ctx.fillStyle = darken(c.gold, 0.25); ctx.fill();
      if (it.kind === 'frac') {
        const tx = it.pre ? 18 : 0;
        if (it.pre) this._prefix(ctx, c, it.pre, tx - 64, -96);
        drawUnitBlock(ctx, c, it.top[0], tx, -96, { col: it.top[1], w: 76, h: 58, size: 38 });
        rr(ctx, -70, -58, 140, 8, 4); ctx.fillStyle = darken(c.stroke, 0.3); ctx.fill();
        drawUnitBlock(ctx, c, it.bot[0], 0, -10, { col: it.bot[1], w: 76, h: 58, size: 38 });
      } else {
        this._prefix(ctx, c, it.pre, -46, -40);
        drawUnitBlock(ctx, c, it.main[0], 20, -40, { col: it.main[1], w: 76, h: 58, size: 38 });
      }
      ctx.restore();
    }
    // what they are for: one label under each pair
    const k = clamp01((this.age - 1.4) / 0.4);
    pill(ctx, c, 'speed of a car', 230, 492, { size: 26, bg: c.raised, ink: c.label, alpha: k });
    pill(ctx, c, 'medicine dose', 560, 492, { size: 26, bg: c.raised, ink: c.label, alpha: k });
  }

  // A prefix tab (k, m): a brass tab glued to the left of a block.
  _prefix(ctx, c, t, x, y) {
    const w = 46, h = 50;
    rr(ctx, x - w / 2, y - h / 2 + 4, w, h, 10); ctx.fillStyle = darken(c.gold, 0.45); ctx.fill();
    rr(ctx, x - w / 2, y - h / 2, w, h, 10); ctx.fillStyle = c.gold; ctx.fill();
    rr(ctx, x - w / 2 + 6, y - h / 2 + 4, w - 12, 5, 2); ctx.fillStyle = alpha(lighten(c.gold, 0.45), 0.8); ctx.fill();
    ctx.font = font(c, 700, 34, true);
    ctx.fillStyle = inkOn(c, c.gold);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(t, x, y + 2);
  }

  testState() {
    const st = this.stage;
    const filled = st >= S_MOL ? 7 : st === S_CUR ? 6 : 4;
    return { stage: st, filled, si: st >= S_SI, built: st === S_WHY ? ['m/s', 'km/h', 'mg'] : [] };
  }
}
