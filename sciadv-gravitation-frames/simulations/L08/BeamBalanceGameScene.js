// BeamBalanceGameScene.js - L08 s07 mini-game@1 ("Level the Beam"):
// Indoor lab bench backdrop, 680x440 (PORTRAIT_HEIGHT 460) for fold-safe host Check placement,
// 3 escalating torque-balance rounds (+/-2.0 N m match band):
//   R1: left 200 N @ 1.5 m (300.0 N m); drag/tap a tray weight into right 0.5/1.0/1.5 m slot
//   R2: left 300 N @ 1.0 m (300.0 N m); right 600 N angled pull arrow @ 1.0 m (starts 60 deg, wins 30 deg)
//   R3: left 400 N @ 1.5 m (600.0 N m); right fixed 30 deg angled pull arrow @ 1.0 m (starts 200 N, wins 1200 N)
// Theme tokens ONLY. CONTINUOUS = false.
import { SimScene } from 'simulations/base/kit/SimScene.js';
import { withChallenge } from 'simulations/base/ChallengeMode.js';
import { drawLeverPlank } from 'simulations/base/kit/SimApparatus.js';
import { balanceTilt } from 'simulations/base/kit/SimBalance.js';
import { dragHandle } from 'simulations/base/kit/SimDrag.js';
import {
  drawBackdrop, drawFloor, drawBench, drawCard, drawVignette,
  rr, alpha, inkOn, font, darken, lighten, clamp,
} from 'simulations/base/kit/SimLook.js';
import { drawArrow, drawAngleArc, drawBadgePill } from '../shared/FramesArrows.js';

const W = 680;
const H = 395;
const PORTRAIT_H = 430;
const D2R = Math.PI / 180;
const TAU = Math.PI * 2;

const PX_PER_M = 136;
const SLOTS = [68, 136, 204]; // 0.5 / 1.0 / 1.5 m
const SLOT_LABELS = ['0.5 m', '1.0 m', '1.5 m'];
const FX = 340;
const FY = 168;
const TH = 12;
const PLANK_HALF = 220;
const BENCH_Y = 244;
const FLOOR_Y = 268;
const CHIP_Y = 298;
const TILT_OPTS = { max: 0.17, scale: 300 }; // + = right side down

const TRAY = { x: 80, y: 326, w: 520, h: 60 };
const TRAY_XS = [154, 278, 402, 526];
const TRAY_Y = 356;
const WEIGHTS = [100, 200, 300, 400];
const TONE_KEYS = ['s1', 's2', 's3', 's4'];

const HOOK_LEN = 14;
const BLOCK_W = 94;
const BLOCK_H = 40;
const HANG_W = 88;
const HANG_H = 36;

const BADGE_XS = [168, 210, 252];
const BADGE_Y = 26;
const MATCH_BAND = 2.0;
const FRAME = { x: 8, y: 4, w: W - 16, h: H - 8 };

const ROUND_PROMPTS = {
  1: 'Tap or drag a weight right',
  2: 'Set rope angle to balance',
  3: 'Find the pull force at 30\u00b0',
};

export class BeamBalanceGameScene extends withChallenge(SimScene) {
  static WIDTH = W;
  static HEIGHT = H;
  static PORTRAIT_HEIGHT = PORTRAIT_H;
  static CONTINUOUS = false;
  static CONTROLS_IN_SIGHT = true;
  static SETTING = 'lab';
  static IRIS = false;
  static NOTE_STAGE = -1;
  static BEAT_STEP_MAP = [[{ idx: 0, dwellMs: null }]];
  static ARIA_LABEL =
    'Level the Beam mini-game: balance a slotted lab beam across three rounds by placing a weight on a distance slot, dialing a rope angle, and finding the missing pull force at 30 degrees.';
  static CONTROLS = [
    { type: 'slider', id: 'angle', label: 'Rope angle', min: 0, max: 90, step: 15, value: 60, suffix: '\u00b0' },
    { type: 'slider', id: 'wfind', label: 'Pull force', min: 100, max: 1500, step: 50, value: 200, suffix: ' N' },
  ];
  static OBJECTIVE =
    'Win all 3 rounds by matching left and right torques: place a weight, set the rope angle, and find the missing pull.';

  constructor(container, config) {
    super(container, config);
    this._round = 1;
    this._won = [false, false, false];
    this._tilt = 0;
    this._tiltTarget = 0;
    this._angle = 60;
    this._wfind = 200;
    this._tray = new Set(WEIGHTS);
    this._right = null;
    this._carry = null;
    this._carryHome = null;
    this._advancing = false;
    this._grab = null;
    this._grabN = null;
    this._grabFrom = null;
    this._dragPos = null;
  }

  async setup() {
    this._resetBoard(1);
    await super.setup();
  }

  enter() {
    this._resetBoard(1);
  }

  // ---- model ----------------------------------------------------------
  _moments() {
    if (this._round === 1) {
      return {
        left: 200 * 1.5,
        right: this._right ? this._right.n * (this._right.d / PX_PER_M) : 0,
      };
    }
    if (this._round === 2) {
      return { left: 300, right: 600 * Math.sin(this._angle * D2R) };
    }
    return { left: 600, right: this._wfind * Math.sin(30 * D2R) };
  }

  _updateTilt() {
    const m = this._moments();
    this._tiltTarget = balanceTilt(m.left, m.right, TILT_OPTS);
  }

  _resetBoard(round) {
    this._advancing = false;
    this._grab = null;
    this._carry = null;
    this._carryHome = null;
    this._dragPos = null;
    if (round === 1) {
      this._tray = new Set(WEIGHTS);
      this._right = null;
    }
    this._angle = 60;
    this._wfind = 200;
    this._updateTilt();
    this._tilt = this._tiltTarget;
  }

  _place(n, d) {
    if (this._right) this._tray.add(this._right.n);
    this._right = { n, d };
    this._tray.delete(n);
    this._updateTilt();
    this.animateFor(1000);
    this._checkWin();
    this.requestUiUpdate?.();
  }

  _checkWin() {
    if (this._advancing || this._won[this._round - 1]) return;
    const m = this._moments();
    if (Math.abs(m.left - m.right) > MATCH_BAND) return;
    this._won[this._round - 1] = true;
    this._advancing = true;
    this.celebrate(BADGE_XS[this._round - 1], BADGE_Y, 18);
    this.animateFor(1450);
    if (this._round === 3) this.requestCheck?.();
    this.after(1.1, () => this._advance());
  }

  _advance() {
    if (this._round < 3) {
      this._round += 1;
      this._resetBoard(this._round);
      this.animateFor(700);
    } else {
      this._advancing = false;
    }
    this.requestUiUpdate?.();
  }

  update(d) {
    const k = Math.min(1, d * 7);
    this._tilt += (this._tiltTarget - this._tilt) * k;
    if (Math.abs(this._tiltTarget - this._tilt) < 0.0005) this._tilt = this._tiltTarget;
  }

  busy() {
    return this._advancing || Math.abs(this._tiltTarget - this._tilt) > 0.002;
  }

  // ---- challenge contract ---------------------------------------------
  checkObjective() {
    return this._won[0] && this._won[1] && this._won[2] ? { ok: true } : null;
  }

  resetChallenge() {
    super.resetChallenge();
    this._round = 1;
    this._won = [false, false, false];
    this._resetBoard(1);
    this.requestUiUpdate?.();
  }

  // ---- controls: one live control per round ---------------------------
  isControlHidden(id) {
    if (this._round === 1) return true;
    if (this._round === 2) return id !== 'angle';
    return id !== 'wfind';
  }

  getControlValue(id) {
    if (id === 'angle') return this._angle;
    if (id === 'wfind') return this._wfind;
    return super.getControlValue(id);
  }

  onControlChange(id, v) {
    if (!this._guard(id)) return;
    if (id === 'angle') this._angle = Number(v);
    else if (id === 'wfind') this._wfind = Number(v);
    else return;
    this._updateTilt();
    this.animateFor(900);
    this._checkWin();
    this.requestUiUpdate?.();
  }

  // ---- geometry helpers -----------------------------------------------
  _tone(n) {
    return this.colors[TONE_KEYS[WEIGHTS.indexOf(n)]];
  }

  _slotCenter(d) {
    const cs = Math.cos(this._tilt);
    const sn = Math.sin(this._tilt);
    return { x: FX + cs * d, y: FY + sn * d };
  }

  _under(d) {
    const cs = Math.cos(this._tilt);
    const sn = Math.sin(this._tilt);
    return { x: FX + cs * d - sn * TH, y: FY + sn * d + cs * TH };
  }

  _top(d) {
    const cs = Math.cos(this._tilt);
    const sn = Math.sin(this._tilt);
    return { x: FX + cs * d + sn * TH, y: FY + sn * d - cs * TH };
  }

  _blockCentre(d) {
    const u = this._under(d);
    return { x: u.x, y: u.y + HOOK_LEN + HANG_H / 2 };
  }

  _leftHang() {
    if (this._round === 2) return { n: 300, d: -SLOTS[1] };
    return { n: this._round === 1 ? 200 : 400, d: -SLOTS[2] };
  }

  _hitWeight(p) {
    if (this._right) {
      const b = this._blockCentre(this._right.d);
      if (Math.hypot(p.x - b.x, p.y - b.y) <= 40) return { kind: 'hung', n: this._right.n, pos: b };
    }
    for (let i = 0; i < WEIGHTS.length; i++) {
      const n = WEIGHTS[i];
      if (!this._tray.has(n)) continue;
      const b = { x: TRAY_XS[i], y: TRAY_Y };
      if (Math.hypot(p.x - b.x, p.y - b.y) <= 44) return { kind: 'tray', n, pos: b };
    }
    return null;
  }

  _slotAt(p) {
    let best = null;
    let bd = 42;
    for (const d of SLOTS) {
      const t = this._slotCenter(d);
      const dist = Math.hypot(p.x - t.x, p.y - t.y);
      if (dist < bd) {
        bd = dist;
        best = d;
      }
    }
    return best;
  }

  // ---- pointer: drag or tap-tap placement -----------------------------
  pointerDown(p) {
    if (this._grab || this._advancing || this._round !== 1) return;
    if (this._carry != null) {
      const slot = this._slotAt(p);
      if (slot != null) {
        const n = this._carry;
        this._carry = null;
        this._carryHome = null;
        this._place(n, slot);
        return;
      }
      if (p.x >= TRAY.x && p.x <= TRAY.x + TRAY.w && p.y >= TRAY.y - 16 && p.y <= TRAY.y + TRAY.h + 8) {
        this._tray.add(this._carry);
        this._carry = null;
        this._carryHome = null;
        this._updateTilt();
        this.animateFor(600);
        this.requestUiUpdate?.();
        return;
      }
      const hit = this._hitWeight(p);
      if (hit && hit.kind === 'tray' && hit.n !== this._carry) {
        this._tray.add(this._carry);
        this._carry = hit.n;
        this._carryHome = hit.pos;
        this._tray.delete(hit.n);
        this.animateFor(400);
      }
      return;
    }

    const hit = this._hitWeight(p);
    if (!hit) return;
    this._grabN = hit.n;
    this._grabFrom = hit.pos;
    this._dragPos = hit.pos;
    this._grab = dragHandle({
      at: () => this._dragPos || this._grabFrom,
      radius: 40,
      onMove: (q) => { this._dragPos = q; },
      onCommit: (q) => this._dropGrab(q),
    });
    this._grab.down(p);
    this.animateFor(1200);
  }

  _dropGrab(q) {
    const n = this._grabN;
    this._grab = null;
    const moved = Math.hypot(q.x - this._grabFrom.x, q.y - this._grabFrom.y);
    if (moved < 8) {
      this._carry = n;
      this._carryHome = this._dragPos;
      if (this._right && this._right.n === n) this._right = null;
      else this._tray.delete(n);
      this._updateTilt();
      this.animateFor(600);
      this.requestUiUpdate?.();
      return;
    }
    const slot = this._slotAt(q);
    if (slot != null) {
      this._carry = null;
      this._place(n, slot);
      return;
    }
    if (!(this._right && this._right.n === n)) this._tray.add(n);
    this._updateTilt();
    this.animateFor(600);
    this.requestUiUpdate?.();
  }

  pointerMove(p) {
    if (!this._grab) return false;
    const r = this._grab.move(p);
    if (r) this.animateFor(400);
    return r;
  }

  pointerUp() {
    if (!this._grab) return;
    this._grab.up();
    this._grab = null;
  }

  // ---- drawing helpers ------------------------------------------------
  _drawBlock(ctx, c, x, y, n, tone, bw = BLOCK_W, bh = BLOCK_H, sz = 26) {
    const x0 = x - bw / 2;
    const y0 = y - bh / 2;
    ctx.save();
    rr(ctx, x0, y0 + 3, bw, bh, 9);
    ctx.fillStyle = darken(tone, 0.45);
    ctx.fill();

    rr(ctx, x0, y0, bw, bh, 9);
    ctx.fillStyle = tone;
    ctx.fill();

    ctx.save();
    rr(ctx, x0, y0, bw, bh, 9);
    ctx.clip();
    ctx.fillStyle = alpha(lighten(tone, 0.45), 0.32);
    ctx.fillRect(x0 + 4, y0 + 2, bw - 8, bh * 0.24);
    ctx.restore();

    rr(ctx, x0, y0, bw, bh, 9);
    ctx.strokeStyle = darken(tone, 0.45);
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.font = font(c, 800, sz, true);
    ctx.fillStyle = inkOn(c, tone);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${n} N`, x, y + 1);
    ctx.restore();
  }

  _drawHung(ctx, c, d, n) {
    const u = this._under(d);
    const b = this._blockCentre(d);
    ctx.save();
    ctx.strokeStyle = c.label;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(u.x, u.y);
    ctx.lineTo(u.x, u.y + HOOK_LEN);
    ctx.stroke();
    ctx.restore();
    this._drawBlock(ctx, c, b.x, b.y, n, this._tone(n), HANG_W, HANG_H, 26);
  }

  _drawSlotsAndLabels(ctx, c) {
    const cs = Math.cos(this._tilt);
    const sn = Math.sin(this._tilt);
    const highlightRight = this._round === 1 && (this._carry != null || this._grab != null);

    ctx.save();
    ctx.font = font(c, 800, 26, true);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    for (let i = 0; i < SLOTS.length; i++) {
      const dist = SLOTS[i];
      const lbl = SLOT_LABELS[i];

      for (const side of [-1, 1]) {
        const d = side * dist;
        const sc = this._slotCenter(d);
        const top = this._top(d);

        // Slot pin notch on plank
        ctx.beginPath();
        ctx.arc(sc.x, sc.y, 4.5, 0, TAU);
        ctx.fillStyle = c.bgSurface;
        ctx.fill();
        ctx.strokeStyle = c.label;
        ctx.lineWidth = 2;
        ctx.stroke();

        // Target ring on right slots in Round 1
        if (side > 0 && this._round === 1) {
          ctx.save();
          if (highlightRight) ctx.setLineDash([5, 4]);
          ctx.beginPath();
          ctx.arc(sc.x, sc.y, highlightRight ? 15 : 10, 0, TAU);
          ctx.strokeStyle = highlightRight ? c.accent : alpha(c.accent, 0.55);
          ctx.lineWidth = highlightRight ? 3 : 2;
          ctx.stroke();
          ctx.restore();
        }

        // Explicit 0.5 m / 1.0 m / 1.5 m label clearly above the plank surface (>= 26 design px)
        const lx = top.x + sn * 24;
        const ly = top.y - cs * 24;
        const tw = ctx.measureText(lbl).width + 6;
        rr(ctx, lx - tw / 2, ly - 15, tw, 30, 8);
        ctx.fillStyle = alpha(c.bgSurface, 0.9);
        ctx.fill();
        ctx.fillStyle = c.label;
        ctx.fillText(lbl, lx, ly + 1);
      }
    }
    ctx.restore();
  }

  _drawRoundStrip(ctx, c) {
    drawBadgePill(ctx, c, `Round ${this._round}/3`, 78, BADGE_Y, {
      bg: c.raised, size: 26, frame: FRAME,
    });

    ctx.save();
    for (let i = 0; i < 3; i++) {
      const bx = BADGE_XS[i];
      const won = this._won[i];
      const current = this._round === i + 1;
      const bg = won ? c.good : (current ? c.accent : c.raised);
      const rim = won ? darken(c.good, 0.42) : (current ? darken(c.accent, 0.42) : c.stroke);

      ctx.beginPath();
      ctx.arc(bx, BADGE_Y, 17, 0, TAU);
      ctx.fillStyle = bg;
      ctx.fill();
      ctx.strokeStyle = rim;
      ctx.lineWidth = 2.5;
      ctx.stroke();

      const ink = inkOn(c, bg);
      if (won) {
        // Crisp vector check mark (zero font glyph/tofu risk)
        ctx.strokeStyle = ink;
        ctx.lineWidth = 3.2;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(bx - 7, BADGE_Y + 0.5);
        ctx.lineTo(bx - 1.5, BADGE_Y + 6);
        ctx.lineTo(bx + 7.5, BADGE_Y - 5);
        ctx.stroke();
      } else {
        ctx.font = font(c, 800, 26, true);
        ctx.fillStyle = ink;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(i + 1), bx, BADGE_Y + 1);
      }
    }
    ctx.restore();

    const prompt = this._carry != null ? 'Tap a right slot to hang it' : ROUND_PROMPTS[this._round];
    drawBadgePill(ctx, c, prompt, 474, BADGE_Y, {
      bg: c.raised, size: 26, frame: FRAME,
    });
  }

  draw(ctx, c) {
    // 1. Indoor lab bench backdrop (zero outdoor sky/grass)
    drawBackdrop(ctx, c, 'lab', { t: 0 });
    drawFloor(ctx, c, FLOOR_Y);
    drawBench(ctx, c, 28, W - 28, BENCH_Y);

    // 2. Slotted beam on fulcrum stand
    drawLeverPlank(ctx, c, {
      x: FX,
      y: FY,
      angle: this._tilt,
      left: PLANK_HALF,
      right: PLANK_HALF,
      groundY: BENCH_Y,
      tone: 'gold',
    });
    this._drawSlotsAndLabels(ctx, c);

    // 3. Left hanging weight
    const lw = this._leftHang();
    this._drawHung(ctx, c, lw.d, lw.n);

    const avoid = [];

    // 4. Right side: Round 1 hung/dragged weight OR Rounds 2-3 taut angled pull arrow + true theta arc
    if (this._round === 1) {
      const draggingHung = this._grab && this._grabN === (this._right && this._right.n);
      if (this._right && !draggingHung) this._drawHung(ctx, c, this._right.d, this._right.n);

      if (this._carry != null && this._carryHome) {
        this._drawBlock(ctx, c, this._carryHome.x, this._carryHome.y - 12, this._carry, this._tone(this._carry));
        ctx.save();
        ctx.strokeStyle = c.accent;
        ctx.lineWidth = 3;
        rr(
          ctx,
          this._carryHome.x - BLOCK_W / 2 - 5,
          this._carryHome.y - 12 - BLOCK_H / 2 - 5,
          BLOCK_W + 10,
          BLOCK_H + 10,
          12,
        );
        ctx.stroke();
        ctx.restore();
      }

      if (this._grab && this._dragPos) {
        const slot = this._slotAt(this._dragPos);
        if (slot != null) {
          const sc = this._slotCenter(slot);
          ctx.save();
          ctx.strokeStyle = c.accent;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(sc.x, sc.y, 16, 0, TAU);
          ctx.stroke();
          ctx.restore();
        }
        this._drawBlock(ctx, c, this._dragPos.x, this._dragPos.y, this._grabN, this._tone(this._grabN));
      }
    } else {
      const thetaDeg = this._round === 2 ? this._angle : 30;
      const forceN = this._round === 2 ? 600 : this._wfind;
      const anchor = this._slotCenter(SLOTS[1]); // right 1.0 m slot
      const armAng = this._tilt;
      const pullAng = this._tilt + thetaDeg * D2R;

      // Dashed outward right arm reference ray so theta angle arc reads clearly
      ctx.save();
      ctx.setLineDash([6, 5]);
      ctx.strokeStyle = alpha(c.labelMuted, 0.72);
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(anchor.x, anchor.y);
      ctx.lineTo(anchor.x + Math.cos(armAng) * 76, anchor.y + Math.sin(armAng) * 76);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // True theta angle arc between right beam arm and pull rope (both R2 and R3 with explicit 30 deg!)
      if (thetaDeg > 1) {
        drawAngleArc(ctx, c, {
          cx: anchor.x,
          cy: anchor.y,
          r: 40,
          startAngle: armAng,
          endAngle: pullAng,
          shortest: false,
          col: c.accent,
          label: '',
        });
      }

      // Chunky angled pull force arrow (NO sideways hanging block!)
      const arrowLen = this._round === 2
        ? 72
        : clamp(46 + (this._wfind / 1500) * 38, 46, 84);
      const arr = drawArrow(ctx, c, {
        x: anchor.x,
        y: anchor.y,
        angle: pullAng,
        length: arrowLen,
        kind: 'force',
        col: c.bad,
        width: 13,
        label: '',
      });
      avoid.push({
        x0: Math.min(anchor.x, arr.tip.x) - 10,
        y0: Math.min(anchor.y, arr.tip.y) - 10,
        w: Math.abs(arr.tip.x - anchor.x) + 20,
        h: Math.abs(arr.tip.y - anchor.y) + 20,
      });

      // Reserve bottom torque chip band & slot label band so theta & force pills never touch Right readout or 1.5 m
      avoid.push(
        { x0: 44, y0: CHIP_Y - 28, w: 260, h: 56 },
        { x0: 374, y0: CHIP_Y - 28, w: 264, h: 56 },
      );

      // Clean non-overlapping theta degree pill + force pill well clear of arrow & Right: 600.0 N m!
      const thetaPillX = clamp(anchor.x + 148, 120, W - 44);
      const thetaPillY = clamp(anchor.y - 6, 88, 184);
      const tBox = drawBadgePill(ctx, c, `${Math.round(thetaDeg)}\u00b0`, thetaPillX, thetaPillY, {
        bg: c.accent, size: 26, frame: FRAME, avoid,
      });
      if (tBox) avoid.push(tBox);

      const forcePillX = clamp(Math.max(arr.tip.x + 62, 604), 96, W - 64);
      const forcePillY = clamp(thetaPillY + 64, 152, CHIP_Y - 62);
      const fBox = drawBadgePill(ctx, c, `${forceN} N`, forcePillX, forcePillY, {
        bg: c.bad, size: 26, frame: FRAME, avoid,
      });
      if (fBox) avoid.push(fBox);
    }

    // 5. Live left & right torque reading chips
    const m = this._moments();
    const matched = Math.abs(m.left - m.right) <= MATCH_BAND;
    drawBadgePill(ctx, c, `Left: ${m.left.toFixed(1)} N m`, 174, CHIP_Y, {
      bg: matched ? c.good : c.raised,
      size: 26,
      frame: FRAME,
    });
    drawBadgePill(ctx, c, `Right: ${m.right.toFixed(1)} N m`, 506, CHIP_Y, {
      bg: matched ? c.good : c.raised,
      size: 26,
      frame: FRAME,
    });

    // 6. Round 1 weight tray (cleanly inside 395 px stage, high dark & light contrast)
    if (this._round === 1) {
      drawCard(ctx, c, TRAY.x, TRAY.y, TRAY.w, TRAY.h);
      for (let i = 0; i < WEIGHTS.length; i++) {
        const n = WEIGHTS[i];
        if (!this._tray.has(n) || n === this._carry || (this._grab && this._grabN === n)) continue;
        this._drawBlock(ctx, c, TRAY_XS[i], TRAY_Y, n, this._tone(n));
      }
    } else if (this._won[2] && !this._advancing) {
      drawBadgePill(ctx, c, 'All 3 rounds balanced!', 340, 358, {
        bg: c.good, size: 26, frame: FRAME,
      });
    } else {
      const hint = this._round === 2
        ? '600 N at 1.0 m \u00b7 Set Rope angle below'
        : 'Fixed 30\u00b0 at 1.0 m \u00b7 Set Pull force';
      drawBadgePill(ctx, c, hint, 340, 358, {
        bg: c.raised, size: 26, frame: FRAME,
      });
    }

    // 7. Top round strip & prompt
    this._drawRoundStrip(ctx, c);
    drawVignette(ctx, c, 0.55);
  }

  testState() {
    const m = this._moments();
    const r1 = (x) => Math.round(x * 10) / 10;
    return {
      round: this._round,
      leftM: r1(m.left),
      rightM: r1(m.right),
      won1: this._won[0],
      won2: this._won[1],
      won3: this._won[2],
      live: this._round === 1 ? 'tray' : (this._round === 2 ? 'angle' : 'wfind'),
      angle: this._angle,
      wfind: this._wfind,
      rightW: this._right ? this._right.n : null,
      objectiveOk: !!this.checkObjective()?.ok,
    };
  }
}
