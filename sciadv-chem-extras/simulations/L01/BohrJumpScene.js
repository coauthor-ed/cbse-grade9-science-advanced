// BohrJumpScene.js - Absorption (photon in, stays in n=4), Emission (n=4->2 photon out
// onto mini spectrum bar), and true-proportion 1 - 1/n^2 Energy Staircase (Lyman & Balmer falls).
// Shared cast: LabBackdrop('field') + BohrAtom (drawBohrAtom, drawEnergyLadder, drawPhotonWave)
// + SpectrumApparatus (drawSpectrumStrip, wavelengthColor).
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  mix, alpha, lighten, darken, rr, font, inkOn, clamp01, inOutSine, drawCard,
} from 'simulations/base/kit/SimLook.js';
import { drawLabBackdrop, isLightLab } from '../shared/LabBackdrop.js';
import { drawBohrAtom, drawEnergyLadder, drawPhotonWave } from '../shared/BohrAtom.js';
import { drawSpectrumStrip, wavelengthColor } from '../shared/SpectrumApparatus.js';

const W = 680;
const H = 480;
const TAU = Math.PI * 2;

const S_ABSORB = 0;
const S_EMIT = 1;
const S_STAIRCASE = 2;

// Layout rectangles (680 x 480)
const GAUGE_RECT = { x: 20, y: 14, w: 316, h: 48 };
const ATOM_RECT = { x: 18, y: 74, w: 326, h: 326 };
const RIGHT_CARD = { x: 364, y: 18, w: 298, h: 444 };
const LADDER_RECT_SMALL = { x: 376, y: 56, w: 274, h: 266 };
const LADDER_RECT_FULL = { x: 376, y: 56, w: 274, h: 386 };
const SPEC_RECT = { x: 382, y: 366, w: 262, h: 52 };

const ENERGY_SPEC = {
  Less:  { fillFrac: 0.56, nm: 550.0, amp: 4.5, cycles: 3.6 },
  Exact: { fillFrac: 0.78, nm: 486.3, amp: 6.5, cycles: 4.5 },
  More:  { fillFrac: 0.96, nm: 405.0, amp: 8.2, cycles: 6.2 },
};

const ABSORB_IN_DUR = 0.55;
const ABSORB_HOP_DUR = 0.30;
const PASS_DUR = 0.75;
const EMIT_FALL_DUR = 0.35;
const EMIT_OUT_DUR = 0.50;
const SERIES_DUR = 0.95;

const SERIES_ARROWS = [
  { group: 'Lyman',  from: 4, to: 1, xFrac: 0.22, start: 0.00, dur: 0.22, nm: null, token: 's5' },
  { group: 'Lyman',  from: 3, to: 1, xFrac: 0.35, start: 0.12, dur: 0.22, nm: null, token: 's5' },
  { group: 'Lyman',  from: 2, to: 1, xFrac: 0.48, start: 0.24, dur: 0.22, nm: null, token: 's5' },
  { group: 'Balmer', from: 4, to: 2, xFrac: 0.68, start: 0.40, dur: 0.22, nm: 486.3, token: 's7' },
  { group: 'Balmer', from: 3, to: 2, xFrac: 0.82, start: 0.52, dur: 0.22, nm: 656.5, token: 's6' },
];

export class BohrJumpScene extends SimScene {
  static WIDTH = W;
  static HEIGHT = H;
  static CONTINUOUS = false;
  static NOTE_STAGE = -1;
  static CONTROLS_IN_SIGHT = true;
  static ARIA_LABEL = 'Bohr hydrogen atom with four orbits beside a true-proportion energy staircase. Beat 0 shows absorption of an exact photon lifting the electron from n=2 to n=4 where it stays; less or more passes through. Beat 1 shows emission from n=4 to n=2 sending a cyan photon onto a spectrum bar. Beat 2 animates Lyman and Balmer falls on the energy staircase.';
  static BEAT_STEP_MAP = [
    [{ idx: S_ABSORB, dwellMs: null }],
    [{ idx: S_EMIT, dwellMs: null }],
    [{ idx: S_STAIRCASE, dwellMs: null }],
  ];
  static CONTROLS = [
    { type: 'segmented', id: 'energy', label: 'Photon energy:', options: ['Less', 'Exact', 'More'], value: 'Exact' },
    { type: 'button', id: 'replay', label: 'Replay' },
  ];

  constructor(container, config) {
    super(container, config);
    this._energy = 'Exact';
    this._anim = null;      // { kind: 'absorb'|'pass'|'emit'|'series', t, dur }
    this._orbitN = 4;       // current settled orbit on b0/b1
    this._pickRung = 0;     // optional rung-tap exploration in b2
    this._customJump = null;
    this._rungY = { 1: 400, 2: 180, 3: 130, 4: 105 };
    this._orbitRadii = { 1: 42, 2: 78, 3: 112, 4: 144 };
    this._atomCx = ATOM_RECT.x + ATOM_RECT.w * 0.5;
    this._atomCy = ATOM_RECT.y + ATOM_RECT.h * 0.5;
  }

  enter(stage) {
    this._pickRung = 0;
    this._customJump = null;
    if (stage === S_ABSORB) {
      this._energy = 'Exact';
      this._startAbsorb('Exact');
    } else if (stage === S_EMIT) {
      this._startEmit();
    } else {
      this._startSeries();
    }
    this.requestUiUpdate?.();
  }

  _startAbsorb(kind) {
    this._energy = kind;
    if (kind === 'Exact') {
      this._orbitN = 2;
      this._anim = { kind: 'absorb', t: 0, dur: ABSORB_IN_DUR + ABSORB_HOP_DUR };
      this.animateFor(1100);
    } else {
      this._orbitN = 2;
      this._anim = { kind: 'pass', t: 0, dur: PASS_DUR };
      this.animateFor(950);
    }
  }

  _startEmit() {
    this._orbitN = 4;
    this._anim = { kind: 'emit', t: 0, dur: EMIT_FALL_DUR + EMIT_OUT_DUR };
    this.animateFor(1100);
  }

  _startSeries() {
    this._orbitN = 2;
    this._anim = { kind: 'series', t: 0, dur: SERIES_DUR };
    this.animateFor(1200);
  }

  busy() {
    return !!this._anim && this._anim.t < this._anim.dur;
  }

  update(d) {
    const a = this._anim;
    if (!a || a.t >= a.dur) return;
    a.t = Math.min(a.dur, a.t + d);
    if (a.t >= a.dur) {
      if (a.kind === 'absorb') this._orbitN = 4;
      else if (a.kind === 'pass') this._orbitN = 2;
      else if (a.kind === 'emit') this._orbitN = 2;
    }
  }

  isControlDisabled(id) {
    if (id === 'energy') return this.stage !== S_ABSORB;
    return false;
  }

  getControlValue(id) {
    if (id === 'energy') return this._energy;
    return super.getControlValue(id);
  }

  onControlChange(id, v) {
    if (!this._guard(id)) return;
    if (id === 'energy') {
      const val = String(v);
      if (ENERGY_SPEC[val]) this._startAbsorb(val);
    } else if (id === 'replay') {
      if (this.stage === S_ABSORB) this._startAbsorb(this._energy);
      else if (this.stage === S_EMIT) this._startEmit();
      else {
        this._customJump = null;
        this._pickRung = 0;
        this._startSeries();
      }
    }
    this.requestUiUpdate?.();
  }

  pointerDown(p) {
    if (this.stage !== S_STAIRCASE) return false;
    if (p.x < RIGHT_CARD.x || p.x > RIGHT_CARD.x + RIGHT_CARD.w) return false;
    let hit = 0;
    let bestDist = 24;
    for (let n = 1; n <= 4; n++) {
      const dist = Math.abs(p.y - this._rungY[n]);
      if (dist < bestDist) {
        bestDist = dist;
        hit = n;
      }
    }
    if (!hit) return false;
    if (this._pickRung === hit) {
      this._pickRung = 0;
    } else if (!this._pickRung) {
      this._pickRung = hit;
    } else {
      const from = Math.max(this._pickRung, hit);
      const to = Math.min(this._pickRung, hit);
      this._customJump = { from, to };
      this._pickRung = 0;
      this.animateFor(400);
    }
    return true;
  }

  narrParts() {
    const cx = this._atomCx;
    const cy = this._atomCy;
    const r2 = this._orbitRadii[2] ?? 78;
    const r4 = this._orbitRadii[4] ?? 144;
    return {
      'energy-picker': [GAUGE_RECT.x - 4, GAUGE_RECT.y - 4, GAUGE_RECT.w + 8, GAUGE_RECT.h + 8],
      'orbit-two': [Math.round(cx - r2 - 14), Math.round(cy - r2 - 14), Math.round((r2 + 14) * 2), Math.round((r2 + 14) * 2)],
      'orbit-four': [Math.round(cx - r4 - 12), Math.round(cy - r4 - 12), Math.round((r4 + 12) * 2), Math.round((r4 + 12) * 2)],
      'photon-in': [12, Math.round(cy - 68), Math.round(cx - 12 + 24), 116],
      'photon-out': [Math.round(cx + 26), Math.round(cy - 78), 166, 114],
      'energy-staircase': [RIGHT_CARD.x - 4, RIGHT_CARD.y - 4, RIGHT_CARD.w + 8, RIGHT_CARD.h + 8],
      'series-falls': [LADDER_RECT_FULL.x + 56, LADDER_RECT_FULL.y + 10, LADDER_RECT_FULL.w - 64, LADDER_RECT_FULL.h - 24],
    };
  }

  _drawEnergyGauge(ctx, t) {
    // Visual photon energy match meter (b0) or beat title chip (b1/b2)
    const { x, y, w, h } = GAUGE_RECT;
    drawCard(ctx, t, x, y, w, h, 1, {});

    if (this.stage === S_ABSORB) {
      const spec = ENERGY_SPEC[this._energy] ?? ENERGY_SPEC.Exact;
      const col = wavelengthColor(t, spec.nm);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.font = font(t, 700, 25, true);
      ctx.fillStyle = t.label;
      ctx.fillText(this._energy, x + 14, y + h / 2 + 1);

      // Bar track + target match notch (at 0.78)
      const tx = x + 106;
      const tw = w - 122;
      const ty = y + 14;
      const th = 20;
      rr(ctx, tx, ty, tw, th, 8);
      ctx.fillStyle = mix(t.bgDeep, t.stroke, 0.3);
      ctx.fill();

      rr(ctx, tx, ty, Math.max(12, tw * spec.fillFrac), th, 8);
      ctx.fillStyle = col;
      ctx.fill();

      // Target gap notch
      const notchX = tx + tw * ENERGY_SPEC.Exact.fillFrac;
      ctx.strokeStyle = t.label;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(notchX, ty - 4);
      ctx.lineTo(notchX, ty + th + 4);
      ctx.stroke();
    } else if (this.stage === S_EMIT) {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = font(t, 700, 25, true);
      ctx.fillStyle = wavelengthColor(t, 486.3);
      ctx.fillText('Emission: n=4 \u2192 n=2', x + w / 2, y + h / 2 + 1);
    } else {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = font(t, 700, 25, true);
      ctx.fillStyle = t.accent;
      ctx.fillText('Allowed orbits only', x + w / 2, y + h / 2 + 1);
    }
  }

  _drawVerdictPill(ctx, t, text, bg) {
    ctx.save();
    ctx.font = font(t, 700, 25, true);
    const bw = Math.min(286, ctx.measureText(text).width + 28);
    const bh = 38;
    const bx = ATOM_RECT.x + Math.round((ATOM_RECT.w - bw) / 2);
    const by = 408;

    rr(ctx, bx, by + 2.5, bw, bh, 10);
    ctx.fillStyle = darken(bg, 0.35);
    ctx.fill();
    rr(ctx, bx, by, bw, bh, 10);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.strokeStyle = darken(bg, 0.3);
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = bg === t.bgSurface ? t.label : inkOn(t, bg);
    ctx.fillText(text, bx + bw / 2, by + bh / 2 + 1);
    ctx.restore();
  }

  _drawSeriesArrows(ctx, t, ladderRect, rungY, prog) {
    const labelColW = Math.max(52, Math.round(26 * 2.55));
    const x0 = ladderRect.x + labelColW + 10;
    const spanW = ladderRect.w - labelColW - 18;

    for (const ar of SERIES_ARROWS) {
      const localU = clamp01((prog - ar.start) / ar.dur);
      if (localU <= 0.01) continue;
      const u = inOutSine(localU);
      const ax = x0 + spanW * ar.xFrac;
      const y0 = rungY[ar.from];
      const y1 = rungY[ar.to];
      const curY = y0 + (y1 - y0) * u;
      const col = ar.nm != null ? wavelengthColor(t, ar.nm) : (t[ar.token] ?? t.s5);

      ctx.save();
      ctx.strokeStyle = alpha(col, 0.3);
      ctx.lineWidth = 9;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ax, y0);
      ctx.lineTo(ax, curY);
      ctx.stroke();

      ctx.strokeStyle = col;
      ctx.lineWidth = 3.6;
      ctx.stroke();

      if (curY - y0 > 8) {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.moveTo(ax, curY);
        ctx.lineTo(ax - 6, curY - 10);
        ctx.lineTo(ax + 6, curY - 10);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    // Series family tags cleanly placed with opaque backing so text never clashes with arrow strokes
    if (prog > 0.35) {
      const lx = x0 + spanW * 0.35;
      const ly = rungY[1] - 46;
      ctx.save();
      ctx.font = font(t, 700, 25, true);
      const lw = ctx.measureText('Lyman').width + 18;
      const lh = 34;
      rr(ctx, lx - lw / 2, ly - lh / 2, lw, lh, 8);
      ctx.fillStyle = alpha(t.bgSurface, 0.95);
      ctx.fill();
      ctx.strokeStyle = alpha(t.s5, 0.75);
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = t.s5;
      ctx.fillText('Lyman', lx, ly + 1);
      ctx.restore();
    }
    if (prog > 0.6) {
      ctx.save();
      ctx.font = font(t, 700, 25, true);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = t.s6;
      ctx.fillText('Balmer', x0 + spanW * 0.75, rungY[2] + 34);
      ctx.restore();
    }

    // Faint mid-rung bounce ("no rung") between n=1 and n=2
    const bounceU = clamp01((prog - 0.65) / 0.32);
    if (bounceU > 0.01) {
      const midY = (rungY[1] + rungY[2]) * 0.52;
      const bx = x0 + spanW * 0.72;
      const bounceOff = Math.sin(bounceU * Math.PI) * 10;

      ctx.save();
      ctx.strokeStyle = alpha(t.labelMuted, 0.75 * bounceU);
      ctx.lineWidth = 2.4;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(bx - 36, midY);
      ctx.lineTo(bx + 36, midY);
      ctx.stroke();
      ctx.setLineDash([]);

      // Small curved bounce-off mark
      ctx.strokeStyle = alpha(t.warning ?? t.s8, 0.85 * bounceU);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(bx - 10, midY - 10 - bounceOff);
      ctx.lineTo(bx + 10, midY + 10 - bounceOff);
      ctx.moveTo(bx + 10, midY - 10 - bounceOff);
      ctx.lineTo(bx - 10, midY + 10 - bounceOff);
      ctx.stroke();

      ctx.font = font(t, 700, 25, true);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = alpha(t.labelMuted, 0.9 * bounceU);
      ctx.fillText('no rung', bx, midY + 26);
      ctx.restore();
    }
  }

  draw(ctx, t) {
    const light = isLightLab(t);
    drawLabBackdrop(ctx, W, H, t, {
      mode: 'field',
      cx: ATOM_RECT.x + ATOM_RECT.w * 0.5,
      cy: ATOM_RECT.y + ATOM_RECT.h * 0.5,
      seed: 41,
    });

    this._drawEnergyGauge(ctx, t);

    const a = this._anim;
    const atomAngle = -0.52;
    let atomOpts = {
      mode: 'bohr',
      maxN: 4,
      radiusScale: 'schematic',
      shellLabels: 'n',
      orbitN: 2,
      angle: atomAngle,
      labelSize: 26,
    };

    let incomingPhoton = null; // { x0, y0, x1, y1, nm, amp, cycles, phase, alpha }
    let outgoingPhoton = null;
    let ladderJump = null;
    let spectrumHighlight = false;
    let verdict = null;

    if (this.stage === S_ABSORB) {
      if (a && a.kind === 'absorb') {
        const at = a.t;
        if (at < ABSORB_IN_DUR) {
          // Photon flies in from left to hit electron at n=2
          const u = clamp01(at / ABSORB_IN_DUR);
          atomOpts.orbitN = 2;
          incomingPhoton = { u, pass: false, spec: ENERGY_SPEC.Exact };
          ladderJump = { from: 2, to: 4, progress: 0, nm: 486.3 };
        } else {
          // Photon absorbed! Electron jumps n=2 -> n=4 and STAYS at rest in n=4
          const hopU = clamp01((at - ABSORB_IN_DUR) / ABSORB_HOP_DUR);
          atomOpts.jumpFrom = 2;
          atomOpts.jumpTo = 4;
          atomOpts.jumpT = hopU;
          ladderJump = { from: 2, to: 4, progress: hopU, nm: 486.3, badgeText: 'Exact' };
          if (hopU >= 0.98) {
            verdict = { text: 'Absorbed (n=4)', bg: t.good ?? t.s3 };
          }
        }
      } else if (a && a.kind === 'pass') {
        const u = clamp01(a.t / PASS_DUR);
        const spec = ENERGY_SPEC[this._energy] ?? ENERGY_SPEC.Less;
        atomOpts.orbitN = 2;
        incomingPhoton = { u, pass: true, spec };
        if (u >= 0.95) {
          verdict = { text: 'Passes through', bg: t.bgSurface };
        }
      } else {
        atomOpts.orbitN = this._orbitN;
      }
    } else if (this.stage === S_EMIT) {
      const at = a ? a.t : EMIT_FALL_DUR + EMIT_OUT_DUR;
      const fallU = clamp01(at / EMIT_FALL_DUR);
      const outU = clamp01((at - EMIT_FALL_DUR * 0.7) / EMIT_OUT_DUR);
      atomOpts.jumpFrom = 4;
      atomOpts.jumpTo = 2;
      atomOpts.jumpT = fallU;
      ladderJump = { from: 4, to: 2, progress: fallU, nm: 486.3, badgeText: '486 nm' };
      if (outU > 0.01) {
        outgoingPhoton = { u: outU, nm: 486.3 };
      }
      spectrumHighlight = outU > 0.65;
      if (outU >= 0.98) {
        verdict = { text: 'Photon emitted', bg: wavelengthColor(t, 486.3) };
      }
    } else {
      // S_STAIRCASE: calm Bohr atom beside highlighted staircase
      atomOpts.orbitN = 2;
      if (this._customJump) {
        const { from, to } = this._customJump;
        const nm = to === 2 && from === 3 ? 656.5 : (to === 2 && from === 4 ? 486.3 : null);
        ladderJump = { from, to, progress: 1, nm, colorToken: to === 1 ? 's5' : 's7', badgeText: `${from}\u2192${to}` };
      }
    }

    // Draw shared Quill Bohr atom
    const atom = drawBohrAtom(ctx, ATOM_RECT, t, atomOpts);
    this._atomCx = atom.cx;
    this._atomCy = atom.cy;
    this._orbitRadii = atom.orbitRadii;

    // Incoming photon (b0 Absorption: flies in from left -> electron at n=2, or passes straight through)
    if (incomingPhoton) {
      const spec = incomingPhoton.spec;
      const e2x = atom.cx + Math.cos(atomAngle) * atom.orbitRadii[2];
      const e2y = atom.cy + Math.sin(atomAngle) * atom.orbitRadii[2];
      const startX = 16;
      const startY = e2y + 44;
      if (!incomingPhoton.pass) {
        const u = inOutSine(incomingPhoton.u);
        const tailU = Math.max(0, u - 0.56);
        const x0 = startX + (e2x - 12 - startX) * tailU;
        const y0 = startY + (e2y + 4 - startY) * tailU;
        const x1 = startX + (e2x - 12 - startX) * u;
        const y1 = startY + (e2y + 4 - startY) * u;
        const hitFade = incomingPhoton.u > 0.8 ? clamp01((1 - incomingPhoton.u) / 0.2) : 1;
        drawPhotonWave(ctx, t, x0, y0, x1, y1, {
          nm: spec.nm,
          amp: spec.amp,
          cycles: spec.cycles,
          phase: u * TAU * 1.8,
          width: 3.6,
          alpha: hitFade,
        });
      } else {
        // Passes straight through untouched past the atom
        const endX = ATOM_RECT.x + ATOM_RECT.w + 10;
        const endY = e2y - 36;
        const u = inOutSine(incomingPhoton.u);
        const headU = Math.min(1, 0.25 + u * 0.75);
        const tailU = Math.max(0, headU - 0.34);
        const x0 = startX + (endX - startX) * tailU;
        const y0 = startY + (endY - startY) * tailU;
        const x1 = startX + (endX - startX) * headU;
        const y1 = startY + (endY - startY) * headU;
        const vis = incomingPhoton.u >= 0.95 ? 0.5 : 0.95;
        drawPhotonWave(ctx, t, x0, y0, x1, y1, {
          nm: spec.nm,
          amp: spec.amp,
          cycles: spec.cycles,
          phase: u * TAU * 2.2,
          width: 3.4,
          alpha: vis,
        });
      }
    }

    // Outgoing cyan-blue photon (b1 Emission: leaves rightward toward spectrum bar)
    if (outgoingPhoton) {
      const eMidR = (atom.orbitRadii[2] + atom.orbitRadii[4]) * 0.5;
      const ox0 = atom.cx + Math.cos(atomAngle) * eMidR + 12;
      const oy0 = atom.cy + Math.sin(atomAngle) * eMidR;
      const ox1 = RIGHT_CARD.x - 4;
      const oy1 = oy0 - 12;
      const u = inOutSine(outgoingPhoton.u);
      const headU = Math.min(1, 0.32 + u * 0.68);
      const tailU = Math.max(0, headU - 0.58);
      const x0 = ox0 + (ox1 - ox0) * tailU;
      const y0 = oy0 + (oy1 - oy0) * tailU;
      const x1 = ox0 + (ox1 - ox0) * headU;
      const y1 = oy0 + (oy1 - oy0) * headU;
      drawPhotonWave(ctx, t, x0, y0, x1, y1, {
        nm: outgoingPhoton.nm,
        amp: 6.5,
        cycles: 4.2,
        phase: u * TAU * 1.8,
        width: 3.6,
      });
    }

    // Verdict pill (when settled on b0/b1) + schematic spacing note cleanly below atom
    if (verdict) {
      this._drawVerdictPill(ctx, t, verdict.text, verdict.bg);
    }
    ctx.save();
    ctx.font = font(t, 600, 25, false);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = t.labelMuted;
    ctx.fillText('schematic spacing', ATOM_RECT.x + ATOM_RECT.w / 2, 462);
    ctx.restore();

    // Right panel: True-proportion Energy Staircase (+ Mini Spectrum Bar on b1)
    drawCard(
      ctx,
      t,
      RIGHT_CARD.x,
      RIGHT_CARD.y,
      RIGHT_CARD.w,
      RIGHT_CARD.h,
      1,
      this.stage === S_STAIRCASE ? { accent: t.accent } : {},
    );

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = font(t, 700, 26, true);
    ctx.fillStyle = this.stage === S_STAIRCASE ? t.accent : t.label;
    ctx.fillText('Energy staircase', RIGHT_CARD.x + RIGHT_CARD.w / 2, RIGHT_CARD.y + 24);

    const ladderRect = this.stage === S_EMIT ? LADDER_RECT_SMALL : LADDER_RECT_FULL;
    const ladder = drawEnergyLadder(ctx, ladderRect, t, {
      maxN: 4,
      showInfinity: this.stage === S_STAIRCASE,
      jump: ladderJump,
      focusId: this._pickRung ? `n${this._pickRung}` : null,
      labelSize: 26,
    });
    this._rungY = ladder.rungY;

    // Beat 1: Mini horizontal hydrogen spectrum bar lit at 486 nm cyan-blue
    if (this.stage === S_EMIT) {
      ctx.font = font(t, 700, 25, true);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = t.labelMuted;
      ctx.fillText('Hydrogen line', SPEC_RECT.x + SPEC_RECT.w / 2, SPEC_RECT.y - 18);

      const strip = drawSpectrumStrip(ctx, SPEC_RECT, t, {
        source: 'hydrogen',
        orientation: 'horizontal',
        revealT: spectrumHighlight ? 1 : 0.05,
        showWavelengths: false,
        labelSize: 26,
      });

      if (spectrumHighlight) {
        const lx = strip.linePos(486.3);
        const col = wavelengthColor(t, 486.3);
        // Bright glowing highlight marker on the 486 nm cyan line
        ctx.save();
        ctx.strokeStyle = alpha(col, 0.55);
        ctx.lineWidth = 14;
        ctx.beginPath();
        ctx.moveTo(lx, strip.inner.y);
        ctx.lineTo(lx, strip.inner.y + strip.inner.h);
        ctx.stroke();

        ctx.strokeStyle = lighten(col, 0.35);
        ctx.lineWidth = 4.5;
        ctx.stroke();

        ctx.font = font(t, 700, 25, true);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillStyle = light ? darken(col, 0.16) : lighten(col, 0.18);
        ctx.fillText('486 nm', lx, SPEC_RECT.y + SPEC_RECT.h + 6);
        ctx.restore();
      }
    }

    // Beat 2: Sequential Lyman & Balmer fall arrows + mid-rung "no rung" bounce
    if (this.stage === S_STAIRCASE) {
      const prog = a && a.kind === 'series' ? clamp01(a.t / SERIES_DUR) : 1;
      this._drawSeriesArrows(ctx, t, ladderRect, ladder.rungY, prog);
    }
  }

  testState() {
    return {
      stage: this.stage,
      energy: this._energy,
      orbitN: this._orbitN,
      customJump: this._customJump ? `${this._customJump.from}-${this._customJump.to}` : '',
    };
  }
}
