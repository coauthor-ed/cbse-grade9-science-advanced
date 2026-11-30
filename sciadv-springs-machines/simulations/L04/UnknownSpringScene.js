// UnknownSpringScene - F = kx used both ways, springs drawn to one scale in a classroom.
// Beat 0: a soft spring (k = 30 N/m) under a 100 N sack stretches 3.3 m against a metre scale.
// Beat 1: a 2.1 m door beside it, same scale: the stretch is taller than the door; soft spring, large force.
// Beat 2: a stiffer spring stretches 5 cm under 10 N (a magnifier shows it on a cm ruler): k = 200 N/m.
import { SimScene } from 'simulations/base/kit/SimScene.js';
import { reducedMotion } from 'simulations/base/kit/SimAnim.js';
import { mix, alpha, darken, lighten, rr, pill, leader, drawBackdrop, drawFloor, drawCard, drawShadow, clamp01 } from 'simulations/base/kit/SimLook.js';
import { drawCoilSpring, drawPointerRuler, drawLoad, drawBob, drawMagnifier, woodCol, steelCol, toneCol } from '../shared/MachineKit.js';

const MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];
const FLOOR = 484, BEAM_Y = 18, BEAM_H = 26, TOP = BEAM_Y + BEAM_H, PX_PER_M = 80;   // one scale for the room
const XA = 200, NAT_A = 0.9, K_A = 30, F_A = 100;     // soft spring
const XB = 600, NAT_B = 0.8, K_B = 200, F_B = 10;     // stiff spring
const DOOR = { x: 470, w: 0.9, h: 2.1 };
const X_A = F_A / K_A, X_B = F_B / K_B;               // 3.33 m, 0.05 m
const ZOOM = 26;                                       // magnifier px per cm

const ease = (u) => { u = clamp01(u); return 1 - Math.pow(1 - u, 3); };

export class UnknownSpringScene extends SimScene {
  static BEAT_STEP_MAP = MAP;
  static NOTE_STAGE = -1;
  static ARIA_LABEL = 'A soft spring with k = 30 N/m hangs from a beam with a 100 N sack: it stretches x = 100 / 30 = 3.3 m against a metre scale. A 2.1 m classroom door drawn to the same scale is shorter than the stretch. A stiffer spring stretches only 5 cm under 10 N, shown through a magnifier on a centimetre ruler: k = 10 / 0.05 = 200 N/m.';

  _t() { return reducedMotion() ? 99 : this.age; }
  busy() { return this.age < 1.4; }
  _stretchA() { return this.stage === 0 ? X_A * ease(this._t() / 0.9) : X_A; }

  testState() {
    return { stage: this.stage, stretchPx: Math.round(this._stretchA() * PX_PER_M), doorPx: Math.round(DOOR.h * PX_PER_M), xB_px: +(X_B * PX_PER_M).toFixed(1), xA: +X_A.toFixed(2), kB: K_B };
  }

  draw(ctx, c) {
    const st = this.stage, t = this._t();
    drawBackdrop(ctx, c, 'plain', { setting: 'lab' });
    drawFloor(ctx, c, FLOOR, { setting: 'lab' });
    this._beam(ctx, c);
    if (st === 1) this._door(ctx, c, ease(t / 0.45));
    // soft spring A, its metre scale, the sack
    const dimA = st === 2 ? 0.3 : 1, zeroA = TOP + NAT_A * PX_PER_M, xa = this._stretchA();
    ctx.save(); ctx.globalAlpha *= dimA;
    this._eyeBolt(ctx, c, XA);
    const sa = drawCoilSpring(ctx, c, { x: XA, top: TOP + 4, natural: NAT_A * PX_PER_M - 4, ext: xa * PX_PER_M, coils: 8, wire: 4, r: 16 });
    const ru = drawPointerRuler(ctx, c, { x: XA + 34, top: zeroA - 22, cm: 3.6, pxPerCm: PX_PER_M, zeroY: zeroA, w: 72, minor: 2, fmt: (i) => `${i} m`, pointer: xa, pointerFrom: XA + 4 });
    drawLoad(ctx, c, { x: XA, y: sa.hook.y - 2, kind: 'sack', w: 64 });
    ctx.restore();
    const land = st > 0 ? 1 : ease((t - 0.85) / 0.3), landed = land > 0;
    if (st < 2) {
      ctx.save(); ctx.globalAlpha *= land;
      if (landed) pill(ctx, c, '3.3 m', XA + 34 + 72 + 12, ru.pointerY, { size: 40, display: true, align: 'left', bg: mix(c.raised, c.accent, 0.3) });
      ctx.restore();
      const kTag = st === 1 ? 'k = 30 N/m (soft)' : 'k = 30 N/m', fTag = st === 1 ? '100 N (large)' : '100 N';
      pill(ctx, c, kTag, XA + 34 + 72 + 12, TOP + 66, { size: 28, align: 'left', bg: mix(c.raised, toneCol(c, 1), 0.3) });
      // the load chip beside the sack, tied to it by a short leader
      const fy = sa.hook.y + 70;
      leader(ctx, XA + 46, fy, XA + 26, fy, darken(toneCol(c, 6), 0.2), 1);
      pill(ctx, c, fTag, XA + 46, fy, { size: 28, align: 'left', bg: mix(c.raised, toneCol(c, 6), 0.3) });
    }
    if (st === 0 && landed) { ctx.save(); ctx.globalAlpha *= land; this._equation(ctx, c, ['x = 100 / 30 = ', '3.3 m'], 480, 236); ctx.restore(); }
    if (st === 2) this._stiff(ctx, c, t);
  }

  // The stiff spring at room scale (its 5 cm is 4 px) and a magnifier on its end.
  _stiff(ctx, c, t) {
    const zeroB = TOP + NAT_B * PX_PER_M;
    this._eyeBolt(ctx, c, XB);
    const sb = drawCoilSpring(ctx, c, { x: XB, top: TOP + 4, natural: NAT_B * PX_PER_M - 4, ext: X_B * PX_PER_M, coils: 7, wire: 6, r: 13 });
    const bob = drawBob(ctx, c, { x: XB, top: sb.hook.y - 2, mass: 1, metal: 'iron' });
    pill(ctx, c, '10 N', XB - 40, bob.centre.y + 12, { size: 28, align: 'right', bg: mix(c.raised, toneCol(c, 6), 0.3) });
    const u = ease(t / 0.4);
    if (u <= 0.02) return;
    const R = 120 * (0.6 + 0.4 * u), cx = 360, cy = 236;
    const mg = drawMagnifier(ctx, c, { x: cx, y: cy, r: R, from: [XB, zeroB] });
    mg.clip(() => {
      // zoomed: the end of the stiff spring, its zero mark and a cm ruler, 26 px per cm
      const z0 = cy - 70;
      const sp = drawCoilSpring(ctx, c, { x: cx - 30, top: z0 - 150, natural: 150, ext: X_B * 100 * ZOOM, coils: 6, wire: 'thick', r: 26 });
      ctx.save(); ctx.setLineDash([9, 7]); ctx.strokeStyle = alpha(c.label, 0.7); ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(cx - 80, z0); ctx.lineTo(cx + 20, z0); ctx.stroke(); ctx.restore();
      drawPointerRuler(ctx, c, { x: cx + 18, top: z0 - 22, cm: 6, pxPerCm: ZOOM, zeroY: z0, w: 56, minor: 2, numSize: 24, pointer: X_B * 100, pointerFrom: cx - 26 });
      drawBob(ctx, c, { x: cx - 30, top: sp.hook.y - 2, mass: 3, metal: 'iron' });
    });
    if (u > 0.9) pill(ctx, c, '5 cm', cx + R + 14, cy - 70 + 5 * ZOOM, { size: 34, display: true, align: 'left', bg: mix(c.raised, c.accent, 0.3) });
    if (u > 0.9) {
      this._equation(ctx, c, ['5 cm = 0.05 m'], 360, 410, 30);
      this._equation(ctx, c, ['k = 10 / 0.05 = ', '200 N/m'], 360, 462);
    }
  }

  _equation(ctx, c, parts, cx, cy, size = 36) {
    ctx.save(); ctx.font = `700 ${size}px ${c.fontDisplay || c.fontBody}`;
    const ws = parts.map((p) => ctx.measureText(p).width), w = ws.reduce((a, b) => a + b, 0) + 36, h = size + 22;
    drawCard(ctx, c, cx - w / 2, cy - h / 2, w, h);
    let x = cx - w / 2 + 18;
    ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    parts.forEach((p, i) => {
      ctx.fillStyle = i === 1 ? mix(c.accent, c.label, 0.25) : c.label;
      ctx.fillText(p, x, cy + 2); x += ws[i];
    });
    ctx.restore();
  }

  _beam(ctx, c) {
    const col = woodCol(c), x0 = 20, x1 = 660;
    rr(ctx, x0, BEAM_Y, x1 - x0, BEAM_H, 6); ctx.fillStyle = col; ctx.fill();
    ctx.fillStyle = darken(col, 0.2); ctx.fillRect(x0 + 2, BEAM_Y + BEAM_H * 0.62, x1 - x0 - 4, BEAM_H * 0.38 - 2);
    ctx.fillStyle = alpha(lighten(col, 0.45), 0.8); ctx.fillRect(x0 + 8, BEAM_Y + 4, x1 - x0 - 16, 3);
    rr(ctx, x0, BEAM_Y, x1 - x0, BEAM_H, 6); ctx.strokeStyle = darken(col, 0.45); ctx.lineWidth = 2.5; ctx.stroke();
    for (const bx of [60, 300, 560]) {
      ctx.beginPath(); ctx.arc(bx, BEAM_Y + BEAM_H / 2, 5, 0, Math.PI * 2);
      ctx.fillStyle = steelCol(c); ctx.fill(); ctx.strokeStyle = darken(steelCol(c), 0.5); ctx.lineWidth = 2; ctx.stroke();
    }
  }
  _eyeBolt(ctx, c, x) {
    ctx.fillStyle = steelCol(c); ctx.strokeStyle = darken(steelCol(c), 0.5); ctx.lineWidth = 2;
    rr(ctx, x - 9, TOP - 2, 18, 6, 3); ctx.fill(); ctx.stroke();
  }

  // A classroom door, 2.1 m by 0.9 m at the room scale, with a height bracket.
  _door(ctx, c, u) {
    const w = DOOR.w * PX_PER_M, h = DOOR.h * PX_PER_M * (0.6 + 0.4 * u), x = DOOR.x, y = FLOOR - h;
    ctx.save(); ctx.globalAlpha *= u;
    const frame = darken(woodCol(c), 0.15), leaf = mix(woodCol(c), toneCol(c, 3), 0.25);
    drawShadow(ctx, c, x + w / 2, FLOOR + 2, w * 0.7, 6);
    rr(ctx, x - 8, y - 8, w + 16, h + 8, 4); ctx.fillStyle = frame; ctx.fill();
    ctx.strokeStyle = darken(frame, 0.45); ctx.lineWidth = 2.5; ctx.stroke();
    rr(ctx, x, y, w, h, 3); ctx.fillStyle = leaf; ctx.fill();
    ctx.fillStyle = darken(leaf, 0.14); ctx.fillRect(x + w * 0.62, y, w * 0.38, h);
    for (const [py, ph] of [[0.08, 0.38], [0.54, 0.38]]) {
      rr(ctx, x + w * 0.16, y + h * py, w * 0.68, h * ph, 4); ctx.strokeStyle = darken(leaf, 0.3); ctx.lineWidth = 3; ctx.stroke();
    }
    ctx.beginPath(); ctx.arc(x + w * 0.84, y + h * 0.5, 5, 0, Math.PI * 2); ctx.fillStyle = c.gold; ctx.fill();
    ctx.strokeStyle = darken(c.gold, 0.4); ctx.lineWidth = 2; ctx.stroke();
    rr(ctx, x, y, w, h, 3); ctx.strokeStyle = darken(leaf, 0.45); ctx.lineWidth = 2.5; ctx.stroke();
    // height bracket on the right
    const bx = x + w + 22;
    ctx.strokeStyle = c.label; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(bx - 7, y); ctx.lineTo(bx, y); ctx.lineTo(bx, FLOOR); ctx.lineTo(bx - 7, FLOOR); ctx.stroke();
    ctx.restore();
    if (u > 0.9) pill(ctx, c, '2.1 m', bx + 10, y + h / 2, { size: 34, display: true, align: 'left', bg: c.raised });
  }
}
