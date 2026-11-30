/**
 * ConvertBalanceScene - mini-game for blk-l04-s05. REBUILT 2026-11-12 (wave 2, agent H) on
 * GameFrame: four drawn beam balances (inline SVG: post, pivot, beam, two hanging pans).
 * The left pan holds the old amount as a rack-style unit block; the learner types the number
 * for the new unit and taps Check: the beam swings to the heavier side by the sign of
 * (typed - true) and levels only when they are equal. Retries are free; Try again clears a
 * beam. All four level -> one burst, finishGame. checkObjective() is null until then.
 * Stable hooks: data-beam="0..3" (cards), data-entry="0..3" (inputs),
 * data-act="check" (head row, checks every filled beam), data-act="again" with data-beam,
 * data-level="1" on a levelled card.
 */
import { GameBoard, mountGame, finishGame } from 'simulations/base/kit/GameFrame.js';
import { burst } from 'simulations/base/kit/SimLookDom.js';

const SQ = '\u00b2';
const BEAMS = [
  { left: '3.5 km', unit: 'm', target: 3500, tone: 1 },
  { left: '1.5 h', unit: 's', target: 5400, tone: 3 },
  { left: '0.25 kg', unit: 'g', target: 250, tone: 2 },
  { left: '2 m' + SQ, unit: 'cm' + SQ, target: 20000, tone: 1 },
];
const TILT = 13;                       // degrees; the heavier pan sinks
const ARM = 60, PX = 100, PY = 34;     // beam half length and pivot in the 220 x 144 viewBox

const CSS = `
.cbg .top { display: flex; align-items: center; gap: 16px; margin-right: 76px; }
.cbg .top .gm-head { flex: 1 1 auto; max-width: none; }
.cbg .top .go { flex: none; min-height: 48px; font-size: 18px; padding: 6px 22px; }
.cbg .beams { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; margin-right: 56px; }
.cbg .beam { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: 2px 6px; padding: 6px 8px 6px;
  border-radius: var(--sim-radius-md); background: var(--sim-bg-surface); border: var(--sim-border);
  box-shadow: 0 var(--sim-lift) 0 var(--sim-stroke); }
.cbg .beam[data-level="1"] { border-color: var(--sim-good); background: color-mix(in oklab, var(--sim-good) 12%, var(--sim-bg-surface)); }
.cbg .beam svg { width: 100%; height: auto; display: block; overflow: visible; }
.cbg .ctl { display: flex; flex-direction: column; gap: 6px; align-items: stretch; }
.cbg .row { display: flex; align-items: center; justify-content: center; gap: 4px; }
.cbg .gm .num, .cbg .num { width: 76px; height: 48px; font-size: 21px; }
.cbg .unit { font-family: var(--sim-font-display); font-size: 20px; font-weight: 700; min-width: 30px; }
.cbg .ctl .btn { min-height: 44px; padding: 2px 8px; font-size: 14px; }
.cbg .go { border-color: var(--sim-accent); background: color-mix(in oklab, var(--sim-accent) 16%, var(--sim-bg-surface)); }
.cbg .msg { grid-column: 1 / -1; min-height: 18px; font-size: 15px; line-height: 18px; font-weight: 700; color: var(--sim-label-muted); text-align: center; }
.cbg .msg[data-ok="1"] { color: var(--sim-good); }
.cbg svg .post { fill: color-mix(in srgb, var(--sim-series-8) 55%, var(--sim-series-2)); stroke: color-mix(in srgb, var(--sim-series-8) 40%, var(--sim-stroke)); stroke-width: 2.5; }
.cbg svg .base { fill: color-mix(in srgb, var(--sim-series-8) 45%, var(--sim-stroke)); }
.cbg svg .bar { fill: var(--sim-stroke); }
.cbg svg .barhi { fill: var(--sim-glass); opacity: 0.6; }
.cbg svg .cord { stroke: var(--sim-label-muted); stroke-width: 2; }
.cbg svg .pan { fill: color-mix(in srgb, var(--sim-glass) 55%, var(--sim-stroke)); stroke: var(--sim-stroke); stroke-width: 2.5; }
.cbg svg .pin { fill: var(--sim-gold); stroke: var(--sim-stroke); stroke-width: 2; }
.cbg svg .blk { stroke-width: 2.5; }
.cbg svg .blk.t1 { fill: var(--sim-series-1); stroke: color-mix(in srgb, var(--sim-series-1) 55%, var(--sim-stroke)); }
.cbg svg .blk.t2 { fill: var(--sim-series-2); stroke: color-mix(in srgb, var(--sim-series-2) 55%, var(--sim-stroke)); }
.cbg svg .blk.t3 { fill: var(--sim-series-3); stroke: color-mix(in srgb, var(--sim-series-3) 55%, var(--sim-stroke)); }
.cbg svg .blk.ask { fill: var(--sim-bg-deep); stroke: var(--sim-label-muted); stroke-dasharray: 5 4; }
.cbg svg .blkhi { fill: var(--sim-glass); opacity: 0.45; }
.cbg svg text { font-family: var(--sim-font-display); font-weight: 700; font-size: 28px; text-anchor: middle; dominant-baseline: central; }
.cbg svg text.on { fill: var(--sim-bg-surface); }
.cbg svg text.q { fill: var(--sim-label-muted); }
.sim-dom-root--portrait .cbg .beams { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; margin-right: 0; }
.sim-dom-root--portrait .cbg .top { flex-direction: column; align-items: stretch; gap: 6px; margin-right: 0; }
.sim-dom-root--portrait .cbg .beam { grid-template-columns: minmax(0, 1fr); }
.sim-dom-root--portrait .cbg .beam { padding: 4px 4px 8px; }
.sim-dom-root--portrait .cbg .num { width: 84px; }
`;

const fmt = (n) => (Math.abs(n) >= 10000 ? n.toLocaleString('en-US') : String(n));
const parse = (raw) => {
  const s = String(raw ?? '').replace(/[,\s]/g, '');
  if (!/^\d*\.?\d+$/.test(s)) return null;
  const v = Number(s);
  return Number.isFinite(v) ? v : null;
};

export class ConvertBalanceScene extends GameBoard {
  static HEIGHT = 290;
  static OBJECTIVE = { prompt: { en: 'Level all four beams by writing each amount in its new unit.' } };
  static ARIA_LABEL = 'Four beam balances. The left pan holds 3.5 km, 1.5 h, 0.25 kg or 2 m squared. Type the number for the new unit (m, s, g, cm squared) and tap Check: the heavier pan sinks, and the beam levels only when both pans hold the same amount.';

  async setup() {
    await super.setup();
    this._reset();
    mountGame(this, {
      css: CSS, check: false,
      html: '<div class="gm cbg"><div class="top"><div class="gm-head"><p class="kicker">Balance the beams</p>'
        + '<h2>Type each amount in the <b>new unit</b>.</h2>'
        + '<p class="sub">A beam levels only when both pans hold the same amount.</p></div>'
        + '<button type="button" class="tap btn go" data-act="check">Check</button></div>'
        + '<div class="beams" data-board></div></div>',
    });
    this.root.addEventListener('click', this._onClick = (e) => this._click(e));
    this.root.addEventListener('input', this._onInput = (e) => {
      const i = e.target?.getAttribute?.('data-entry');
      if (i != null) this._val[+i] = e.target.value;
    });
    this.root.addEventListener('keydown', this._onKey = (e) => {
      const i = e.target?.getAttribute?.('data-entry');
      if (e.key === 'Enter' && i != null) { e.preventDefault(); this._check(+i); }
    });
    this.paint();
  }

  destroy() {
    this.root?.removeEventListener?.('click', this._onClick);
    this.root?.removeEventListener?.('input', this._onInput);
    this.root?.removeEventListener?.('keydown', this._onKey);
    cancelAnimationFrame(this._raf ?? 0);
    super.destroy();
  }

  _reset() {
    this._val = BEAMS.map(() => '');
    this._typed = BEAMS.map(() => null);    // the number on the right pan after a Check
    this._tilt = BEAMS.map(() => -TILT);     // empty right pan: the left pan sinks
    this._won = BEAMS.map(() => false);
    this._msg = BEAMS.map(() => '');
    this._done = false;
  }

  _click(e) {
    const t = e.target.closest ? e.target.closest('[data-act]') : null;
    if (!t) return;
    const i = +t.getAttribute('data-beam');
    if (t.getAttribute('data-act') === 'check') this._checkAll();
    else if (t.getAttribute('data-act') === 'again') this._again(i);
  }

  _check(i) {
    if (this._won[i]) return;
    const v = parse(this._val[i]);
    const b = BEAMS[i];
    if (v === null) { this._msg[i] = 'Type a number first.'; return this._paintCard(i); }
    this._typed[i] = v;
    const from = this._tilt[i];
    const to = v === b.target ? 0 : v > b.target ? TILT : -TILT;
    this._tilt[i] = to;
    if (to === 0) {
      this._won[i] = true;
      this._msg[i] = 'Level: ' + b.left + ' = ' + fmt(b.target) + ' ' + b.unit;
    } else {
      this._msg[i] = to > 0 ? 'Too much: the right pan sinks.' : 'Too little: the left pan sinks.';
    }
    this._paintCard(i, from);
    if (this._won.every(Boolean) && !this._done) {
      this._done = true;
      burst(this.root, 24, this.root.querySelector('[data-board]'));
      finishGame(this);
    }
  }

  _checkAll() {
    // one Check for every beam that has a number and is not level yet
    const todo = BEAMS.map((b, i) => i).filter((i) => !this._won[i] && String(this._val[i]).trim() !== '');
    if (!todo.length) {
      const i = this._won.indexOf(false);
      if (i >= 0) { this._msg[i] = 'Type a number first.'; this._paintCard(i); }
      return;
    }
    todo.forEach((i) => this._check(i));
  }

  _again(i) {
    if (this._won[i]) return;
    this._val[i] = ''; this._typed[i] = null; this._msg[i] = '';
    const from = this._tilt[i];
    this._tilt[i] = -TILT;
    this._paintCard(i, from);
    this.root.querySelector('[data-entry="' + i + '"]')?.focus?.();
  }

  _svg(i, deg) {
    const b = BEAMS[i];
    const a = deg * Math.PI / 180;
    const lx = PX - ARM * Math.cos(a), ly = PY - ARM * Math.sin(a);
    const rx = PX + ARM * Math.cos(a), ry = PY + ARM * Math.sin(a);
    const typed = this._typed[i];
    const rText = typed == null ? '? ' + b.unit : fmt(typed) + ' ' + b.unit;
    const pan = (x, y, text, cls, tcls) => {
      const py = y + 78;
      const [n, u] = text.split(' ');
      const w = Math.max(64, Math.max(n.length, u.length) * 15 + 18);
      return '<g data-pan>'
        + '<line class="cord" x1="' + x.toFixed(1) + '" y1="' + y.toFixed(1) + '" x2="' + (x - 26).toFixed(1) + '" y2="' + py.toFixed(1) + '"/>'
        + '<line class="cord" x1="' + x.toFixed(1) + '" y1="' + y.toFixed(1) + '" x2="' + (x + 26).toFixed(1) + '" y2="' + py.toFixed(1) + '"/>'
        + '<rect class="blk ' + cls + '" x="' + (x - w / 2).toFixed(1) + '" y="' + (py - 64).toFixed(1) + '" width="' + w + '" height="62" rx="9"/>'
        + '<rect class="blkhi" x="' + (x - w / 2 + 6).toFixed(1) + '" y="' + (py - 60).toFixed(1) + '" width="' + (w - 12) + '" height="4" rx="2"/>'
        + '<text class="' + tcls + '" x="' + x.toFixed(1) + '" y="' + (py - 47).toFixed(1) + '">' + n + '</text>'
        + '<text class="' + tcls + '" x="' + x.toFixed(1) + '" y="' + (py - 18).toFixed(1) + '">' + u + '</text>'
        + '<path class="pan" d="M' + (x - 34).toFixed(1) + ' ' + py.toFixed(1) + ' Q' + x.toFixed(1) + ' ' + (py + 16).toFixed(1) + ' ' + (x + 34).toFixed(1) + ' ' + py.toFixed(1) + ' Z"/>'
        + '</g>';
    };
    return '<svg viewBox="-10 22 220 144" role="img" aria-label="' + b.left + ' against ' + rText + '">'
      + '<rect class="base" x="58" y="154" width="84" height="11" rx="5"/>'
      + '<path class="post" d="M91 154 L96 ' + PY + ' H104 L109 154 Z"/>'
      + '<g transform="rotate(' + deg.toFixed(2) + ' ' + PX + ' ' + PY + ')">'
      + '<rect class="bar" x="' + (PX - ARM - 6) + '" y="' + (PY - 5) + '" width="' + (2 * ARM + 12) + '" height="10" rx="5"/>'
      + '<rect class="barhi" x="' + (PX - ARM) + '" y="' + (PY - 4) + '" width="' + (2 * ARM) + '" height="3" rx="1.5"/></g>'
      + '<circle class="pin" cx="' + PX + '" cy="' + PY + '" r="7"/>'
      + pan(lx, ly, b.left, 't' + b.tone, 'on')
      + pan(rx, ry, rText, typed == null ? 'ask' : 't' + b.tone, typed == null ? 'q' : 'on')
      + '</svg>';
  }

  _card(i) {
    const b = BEAMS[i], won = this._won[i];
    const acts = !won && (this._typed[i] != null || this._msg[i])
      ? '<button type="button" class="tap btn" data-act="again" data-beam="' + i + '">Try again</button>' : '';
    return '<div class="pic" data-pic>' + this._svg(i, this._tilt[i]) + '</div>'
      + '<div class="ctl"><div class="row"><input class="num" data-entry="' + i + '" type="text" inputmode="decimal" autocomplete="off"'
      + (won ? ' disabled' : '') + ' value="' + String(this._val[i]).replace(/[^0-9.,]/g, '') + '" aria-label="' + b.left + ' in ' + b.unit + '"><span class="unit">' + b.unit + '</span></div>'
      + acts + '</div>'
      + '<div class="msg" data-ok="' + (won ? 1 : '') + '" aria-live="polite">' + this._msg[i] + '</div>';
  }

  paint() {
    const board = this.root?.querySelector?.('[data-board]');
    if (!board) return;
    board.innerHTML = BEAMS.map((b, i) => '<section class="beam" data-beam="' + i + '"' + (this._won[i] ? ' data-level="1"' : '')
      + ' aria-label="Beam ' + (i + 1) + ': ' + b.left + ' in ' + b.unit + '">' + this._card(i) + '</section>').join('');
  }

  _paintCard(i, from) {
    const el = this.root?.querySelector?.('section[data-beam="' + i + '"]');
    if (!el) return;
    const focus = this.root.ownerDocument?.activeElement?.getAttribute?.('data-entry') === String(i);
    el.innerHTML = this._card(i);
    if (this._won[i]) el.setAttribute('data-level', '1'); else el.removeAttribute('data-level');
    if (focus && !this._won[i]) el.querySelector('[data-entry]')?.focus?.();
    if (from == null || from === this._tilt[i]) return;
    // swing the beam over 0.5 s (reduced motion: jump)
    const to = this._tilt[i], pic = el.querySelector('[data-pic]');
    const still = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (still || !pic) return;
    const t0 = performance.now();
    const step = (now) => {
      const u = Math.min(1, (now - t0) / 500), k = 1 - Math.pow(1 - u, 3);
      pic.innerHTML = this._svg(i, from + (to - from) * k);
      if (u < 1) this._raf = requestAnimationFrame(step);
    };
    pic.innerHTML = this._svg(i, from);
    this._raf = requestAnimationFrame(step);
  }

  checkObjective() {
    if (!this._won.every(Boolean)) return null;
    return { ok: true };
  }

  resetChallenge() {
    super.resetChallenge();
    this._reset();
    this.paint();
  }

  testState() {
    return { level: this._won.filter(Boolean).length, won: this._won.slice(), tilt: this._tilt.slice() };
  }
}
