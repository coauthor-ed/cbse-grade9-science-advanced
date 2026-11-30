/**
 * PackTheLabScene - mini-game for blk-l02-s06. REBUILT 2026-11-12 (wave 1, agent D) on
 * GameFrame: drawn instruments (inline SVG), tap a card then tap a slot, board above the fold.
 * Round 1: pack the bench for CGS; round 2: FPS (length, mass, time slots; judged as a set:
 * a full bench of mixed systems fails). Round 3: a crate for an MKS lab holds one instrument
 * from another system: send it back. The stopwatch counts seconds in every system.
 * Rounds are scene-owned; checkObjective() is null until all three are won; finishGame after
 * round 3. Stable hooks: data-item="<id>" (cards), data-slot="length|mass|time|back",
 * data-act="check|next|again".
 */
import { GameBoard, mountGame, finishGame } from 'simulations/base/kit/GameFrame.js';
import { burst } from 'simulations/base/kit/SimLookDom.js';
import { metreScaleSvg } from '../shared/MeasureKit.js';

const WOOD = 'color-mix(in srgb, var(--sim-series-8) 55%, var(--sim-series-2))';
const STEEL = 'color-mix(in srgb, var(--sim-stroke) 70%, var(--sim-glass))';

// one viewBox (120 x 64) per drawing; colours are CSS variables only
const svg = (body) => '<svg viewBox="0 0 120 64" aria-hidden="true">' + body + '</svg>';
const ruler = (n, every, lab) => {
  let t = '';
  const x0 = 12, x1 = 108, step = (x1 - x0) / n;
  for (let i = 0; i <= n; i++) {
    const big = i % every === 0, X = (x0 + i * step).toFixed(1);
    t += '<line x1="' + X + '" y1="18" x2="' + X + '" y2="' + (big ? 32 : 25) + '" class="ink" stroke-width="' + (big ? 2.4 : 1.4) + '"/>';
    if (big) t += '<text x="' + X + '" y="50" class="num">' + (i === 0 ? '0' : lab(i)) + '</text>';
  }
  return t;
};
const DRAW = {
  'cm-ruler': svg('<rect x="4" y="16" width="112" height="40" rx="5" class="wood"/><rect x="5" y="46" width="110" height="9" rx="3" class="woodsh"/>'
    + ruler(15, 5, (i) => String(i))),
  'ft-rule': svg('<rect x="4" y="16" width="112" height="40" rx="5" class="wood ft"/><rect x="5" y="46" width="110" height="9" rx="3" class="woodsh"/>'
    + ruler(12, 6, (i) => String(i))),
  'm-scale': '<div class="mscale">' + metreScaleSvg({ len: 120, thick: 34, numbersEvery: 50, numberSize: 22 }) + '</div>',
  'g-weights': svg('<rect x="6" y="50" width="108" height="10" rx="4" class="woodsh"/>'
    + [[22, 18, 26], [52, 14, 20], [76, 11, 15], [96, 8, 11]].map(([x, w, h]) =>
      '<rect x="' + (x - w) + '" y="' + (50 - h) + '" width="' + (2 * w) + '" height="' + h + '" rx="3" class="brass"/>'
      + '<rect x="' + (x - w * 0.4) + '" y="' + (50 - h - 6) + '" width="' + (w * 0.8) + '" height="7" rx="3" class="brass"/>'
      + '<rect x="' + (x - w + 3) + '" y="' + (50 - h + 2) + '" width="4" height="' + (h - 4) + '" rx="2" class="hi"/>').join('')),
  'kg-weight': svg('<path d="M30 58 L40 22 H80 L90 58 Z" class="iron"/><path d="M48 22 V12 a12 8 0 0 1 24 0 V22" class="handle"/>'
    + '<path d="M36 52 L44 26" class="hi2"/><text x="60" y="48" class="num on">1 kg</text>'),
  'lb-weight': svg('<ellipse cx="60" cy="48" rx="40" ry="12" class="ironsh"/><rect x="20" y="24" width="80" height="24" class="iron"/>'
    + '<ellipse cx="60" cy="24" rx="40" ry="12" class="ironlt"/><rect x="54" y="8" width="12" height="14" rx="4" class="iron"/>'
    + '<text x="60" y="44" class="num on">1 lb</text>'),
  'stopwatch': svg('<rect x="54" y="2" width="12" height="9" rx="3" class="steel"/><rect x="74" y="10" width="9" height="7" rx="2" class="steel" transform="rotate(35 78 13)"/>'
    + '<circle cx="60" cy="37" r="26" class="steel"/><circle cx="60" cy="37" r="20" class="face"/>'
    + [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((i) => { const a = i * Math.PI / 6; return '<line x1="' + (60 + Math.sin(a) * 15).toFixed(1) + '" y1="' + (37 - Math.cos(a) * 15).toFixed(1) + '" x2="' + (60 + Math.sin(a) * 19).toFixed(1) + '" y2="' + (37 - Math.cos(a) * 19).toFixed(1) + '" class="ink" stroke-width="' + (i % 3 ? 1.4 : 2.6) + '"/>'; }).join('')
    + '<line x1="60" y1="37" x2="70" y2="24" class="hand"/><circle cx="60" cy="37" r="3" class="hand"/>'),
};

const CARDS = [
  { id: 'cm-ruler', name: 'cm ruler', unit: 'cm', q: 'length', sys: 'CGS' },
  { id: 'm-scale', name: 'metre scale', unit: 'm', q: 'length', sys: 'MKS' },
  { id: 'ft-rule', name: 'foot rule', unit: 'ft', q: 'length', sys: 'FPS' },
  { id: 'g-weights', name: 'gram weights', unit: 'g', q: 'mass', sys: 'CGS' },
  { id: 'kg-weight', name: 'kilogram weight', unit: 'kg', q: 'mass', sys: 'MKS' },
  { id: 'lb-weight', name: 'pound weight', unit: 'lb', q: 'mass', sys: 'FPS' },
  { id: 'stopwatch', name: 'stopwatch', unit: 's', q: 'time', sys: 'all' },
];
const CARD = Object.fromEntries(CARDS.map((c) => [c.id, c]));
const SLOTS = ['length', 'mass', 'time'];
const ROUNDS = [
  { sys: 'CGS', title: 'Round 1: pack the bench for <b>CGS</b>', sub: 'Tap an instrument, then tap its slot.' },
  { sys: 'FPS', title: 'Round 2: pack the bench for <b>FPS</b>', sub: 'Tap an instrument, then tap its slot.' },
  { sys: 'MKS', title: 'Round 3: a crate for an <b>MKS</b> lab', sub: 'One instrument is from another system. Tap it, then tap Send back.' },
];
const CRATE = ['m-scale', 'kg-weight', 'stopwatch', 'ft-rule'];
const ODD = 'ft-rule';
const fits = (id, sys) => CARD[id].sys === sys || CARD[id].sys === 'all';

const CSS = `
.plt { gap: 8px; background: var(--sim-bg-deep); color: var(--sim-label); }
.plt svg { display: block; width: 100%; height: auto; }
.plt .wood { fill: hsl(from ${WOOD} h s calc(l + (100 - l) * 0.45)); stroke: hsl(from ${WOOD} h s calc(l * 0.6)); stroke-width: 2; }
.plt .wood.ft { fill: hsl(from var(--sim-series-5) h s calc(l + (100 - l) * 0.6)); stroke: hsl(from var(--sim-series-5) h s calc(l * 0.6)); }
.plt .woodsh { fill: hsl(from ${WOOD} h s l / 0.35); }
.plt .ink { stroke: var(--sim-label); stroke-linecap: round; }
.plt .num { fill: var(--sim-label); font: 700 19px var(--sim-font-display); text-anchor: middle; }
.plt .num.on { fill: var(--sim-bg-surface); font-size: 20px; }
.plt .brass { fill: hsl(from var(--sim-series-2) h s calc(l * 0.95)); stroke: hsl(from var(--sim-series-2) h s calc(l * 0.55)); stroke-width: 2; }
.plt .hi { fill: hsl(from var(--sim-bg-surface) h s l / 0.55); }
.plt .hi2 { stroke: hsl(from var(--sim-bg-surface) h s l / 0.35); stroke-width: 4; stroke-linecap: round; fill: none; }
.plt .iron { fill: hsl(from var(--sim-label) h s calc(l + (100 - l) * 0.25)); stroke: var(--sim-label); stroke-width: 2; }
.plt .ironlt { fill: hsl(from var(--sim-label) h s calc(l + (100 - l) * 0.45)); stroke: var(--sim-label); stroke-width: 2; }
.plt .ironsh { fill: hsl(from var(--sim-label) h s calc(l + (100 - l) * 0.1)); stroke: var(--sim-label); stroke-width: 2; }
.plt .handle { fill: none; stroke: var(--sim-label); stroke-width: 6; stroke-linecap: round; }
.plt .steel { fill: ${STEEL}; stroke: hsl(from ${STEEL} h s calc(l * 0.55)); stroke-width: 2; }
.plt .face { fill: var(--sim-bg-surface); stroke: hsl(from ${STEEL} h s calc(l * 0.55)); stroke-width: 1.5; }
.plt .hand { stroke: var(--sim-series-6); fill: var(--sim-series-6); stroke-width: 3; stroke-linecap: round; }
.plt .mscale { display: flex; align-items: center; height: 100%; padding: 6px 0; }
.plt .board { display: grid; grid-template-columns: minmax(0, 1fr) 452px; gap: 16px; align-items: start; }
.plt .tray { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px; }
.plt .card { display: flex; flex-direction: column; align-items: center; gap: 2px; padding: 6px 6px 8px;
  border-radius: var(--sim-radius-lg); background: var(--sim-bg-surface); }
.plt .card .pic { width: 100%; max-width: 112px; height: 50px; display: flex; align-items: center; }
.plt .card .txt { display: flex; flex-direction: column; align-items: center; gap: 1px; }
.plt .card .nm { font-size: 15px; font-weight: 800; line-height: 1.15; text-align: center; }
.plt .card .u { font: 700 15px var(--sim-font-display); padding: 0 9px; border-radius: var(--sim-radius-pill);
  background: color-mix(in oklab, var(--sim-accent) 16%, var(--sim-bg-surface)); color: var(--sim-label); }
.plt .card[aria-pressed="true"] { outline: 3px solid var(--sim-accent); outline-offset: 1px;
  background: color-mix(in oklab, var(--sim-accent) 14%, var(--sim-bg-surface)); }
.plt .card[data-used="1"] { visibility: hidden; }
.plt .card[data-bad="1"] { border-color: var(--sim-bad); background: color-mix(in oklab, var(--sim-bad) 12%, var(--sim-bg-surface)); }
.plt .card[data-good="1"] { border-color: var(--sim-good); }
.plt .bench { position: relative; padding: 0 6px 20px; }
.plt .top { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; padding: 10px; border-radius: var(--sim-radius-lg) var(--sim-radius-lg) 0 0;
  background: hsl(from ${WOOD} h s calc(l + (100 - l) * 0.2)); border-bottom: 10px solid hsl(from ${WOOD} h s calc(l * 0.7)); }
.plt .bench::before, .plt .bench::after { content: ''; position: absolute; bottom: 0; width: 14px; height: 30px; background: hsl(from ${WOOD} h s calc(l * 0.6)); border-radius: 0 0 4px 4px; }
.plt .bench::before { left: 24px; } .plt .bench::after { right: 24px; }
.plt .slot { min-height: 96px; display: flex; flex-direction: column; align-items: stretch; gap: 4px; padding: 6px;
  border: var(--sim-border-width, 2px) dashed hsl(from ${WOOD} h s calc(l * 0.55)); border-radius: var(--sim-radius-md);
  background: hsl(from var(--sim-bg-surface) h s l / 0.5); box-shadow: none; }
.plt .slot:active { transform: none; box-shadow: none; }
.plt .slot .lbl { align-self: center; font-size: 15px; font-weight: 800; padding: 0 10px; border-radius: var(--sim-radius-pill); background: var(--sim-bg-surface); color: var(--sim-label); }
.plt .slot[data-armed="1"] { border-color: var(--sim-accent); border-style: solid; }
.plt .slot .card { box-shadow: none; min-height: 0; padding: 3px; }
.plt .slot .card .nm { display: none; }
.plt .crate { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px; padding: 12px; border-radius: var(--sim-radius-md);
  background: hsl(from ${WOOD} h s calc(l + (100 - l) * 0.25)); border: 6px solid hsl(from ${WOOD} h s calc(l * 0.65)); }
.plt .back { min-height: 150px; flex-direction: column; justify-content: center; }
.plt .acts { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; margin-top: 8px; }
.plt .acts .btn { min-width: 150px; }
.plt .acts .go { background: var(--sim-accent); color: var(--sim-bg-surface); border-color: var(--sim-accent); }
.plt .sub[data-msg] { font-weight: 700; }
.plt .sub[data-msg="ok"], .plt .sub[data-msg="no"] { color: var(--sim-label); }
.plt .sub[data-msg="no"] { text-decoration: underline 2px var(--sim-bad); text-underline-offset: 4px; }
.plt .rec { display: flex; gap: 6px; }
.plt .rec i { width: 14px; height: 14px; border-radius: 50%; border: 2px solid var(--sim-stroke); }
.plt .rec i[data-on="1"] { background: var(--sim-accent); border-color: var(--sim-accent); }
.plt .rec i[data-won="1"] { background: var(--sim-good); border-color: var(--sim-good); }
.sim-dom-root--portrait .plt .board { display: flex; flex-direction: column; gap: 6px; }
.sim-dom-root--portrait .plt .rcol { display: contents; }
.sim-dom-root--portrait .plt .bench, .sim-dom-root--portrait .plt .back { order: 1; }
.sim-dom-root--portrait .plt .lcol { order: 2; }
.sim-dom-root--portrait .plt .acts { order: 3; }
.sim-dom-root--portrait .plt .tray { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; }
.sim-dom-root--portrait .plt .crate { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px; padding: 6px; }
.sim-dom-root--portrait .plt .card { gap: 2px; min-height: 0; padding: 3px 4px 4px; }
.sim-dom-root--portrait .plt .card .pic { height: 46px; justify-content: center; }
.sim-dom-root--portrait .plt .card .pic svg { width: auto; height: 100%; max-width: 100%; }
.sim-dom-root--portrait .plt .card .nm { display: none; }
.sim-dom-root--portrait .plt .slot .card { flex-direction: column; justify-content: center; padding: 2px; min-height: 0; }
.sim-dom-root--portrait .plt .slot .card .txt { display: none; }
.sim-dom-root--portrait .plt .top { gap: 6px; padding: 6px; border-bottom-width: 8px; }
.sim-dom-root--portrait .plt .slot { min-height: 50px; padding: 3px; }
.sim-dom-root--portrait .plt .bench { padding-bottom: 12px; }
.sim-dom-root--portrait .plt .bench::before, .sim-dom-root--portrait .plt .bench::after { height: 14px; }
.sim-dom-root--portrait .plt .acts { margin-top: 0; }
.sim-dom-root--portrait .plt .back { min-height: 76px; }
`;

export class PackTheLabScene extends GameBoard {
  // Shorter than the kit 405 so the whole slide fits 1280x800 without a page scroll.
  static HEIGHT = 320;
  static OBJECTIVE = { prompt: { en: "Fill the three slots with one system's instruments, then send back the crate's odd one." } };
  static ARIA_LABEL = 'Pack the lab bench: tap an instrument, then tap the length, mass or time slot. Round 1 CGS, round 2 FPS, round 3 send back the one instrument a crate for an MKS lab should not hold.';

  async setup() {
    await super.setup();
    this._reset();
    mountGame(this, {
      css: CSS, check: false,
      html: '<div class="gm plt"><div class="gm-head"><h2 data-title></h2>'
        + '<p class="sub" data-sub aria-live="polite"></p></div><div data-board></div></div>',
    });
    this.root.addEventListener('click', this._onClick = (e) => this._click(e));
    this.root.addEventListener('keydown', this._onKey = (e) => {
      if ((e.key === 'Enter' || e.key === ' ') && e.target.closest?.('[data-item],[data-slot]')) { e.preventDefault(); this._click(e); }
    });
    this.paint();
  }

  destroy() {
    this.root?.removeEventListener?.('click', this._onClick);
    this.root?.removeEventListener?.('keydown', this._onKey);
    super.destroy();
  }

  _reset() {
    this._round = 0; this._won = []; this._where = {}; this._sel = null; this._bad = null; this._msg = ''; this._good = false;
  }

  _click(e) {
    const t = e.target.closest ? e.target.closest('[data-act],[data-item],[data-slot]') : null;
    if (!t) return;
    const act = t.getAttribute('data-act');
    if (act === 'check') return this._check();
    if (act === 'next') return this._next();
    if (act === 'again') { this._where = {}; this._sel = null; this._bad = null; this._msg = ''; return this.paint(); }
    if (this._won[this._round]) return;
    const item = t.getAttribute('data-item'), slot = t.getAttribute('data-slot');
    if (item && !(slot && this._sel == null)) {
      if (this._where[item]) { delete this._where[item]; this._sel = null; }          // tap a placed card: back to the tray
      else this._sel = this._sel === item ? null : item;
      this._bad = null; this._msg = '';
      return this.paint();
    }
    if (slot && this._sel) {
      if (this._round === 2) return this._sendBack(this._sel);
      for (const [k, v] of Object.entries(this._where)) if (v === slot) delete this._where[k];
      this._where[this._sel] = slot; this._sel = null; this._bad = null; this._msg = '';
      return this.paint();
    }
    if (slot && !this._sel) {                                                        // tap a filled slot: empty it
      for (const [k, v] of Object.entries(this._where)) if (v === slot) delete this._where[k];
      this.paint();
    }
  }

  _check() {
    const r = ROUNDS[this._round];
    const placed = SLOTS.map((s) => Object.keys(this._where).find((k) => this._where[k] === s));
    if (placed.some((p) => !p)) { this._msg = 'Fill all three slots first.'; return this.paint(); }
    const wrongSlot = placed.find((p, i) => CARD[p].q !== SLOTS[i]);
    const odd = placed.find((p) => !fits(p, r.sys));
    if (!wrongSlot && !odd) {
      this._won[this._round] = true; this._good = true;
      this._msg = r.sys + ' set packed: ' + placed.map((p) => CARD[p].unit).join(', ') + '.';
      this.paint();
      burst(this.root, 18, this.root.querySelector('.top'));
      return;
    }
    this._bad = wrongSlot ?? odd;
    const c = CARD[this._bad];
    this._msg = wrongSlot ? 'The ' + c.name + ' measures ' + c.q + ', not ' + this._where[wrongSlot] + '.'
      : 'The ' + c.name + ' counts in ' + c.unit + ': not ' + r.sys + '.';
    this.paint();
  }

  _sendBack(id) {
    this._sel = null;
    if (id === ODD) {
      this._where[id] = 'back'; this._won[2] = true; this._good = true;
      this._msg = 'Sent back: the crate keeps m, kg and s.';
      this.paint();
      burst(this.root, 22, this.root.querySelector('.crate'));
      finishGame(this);
      return;
    }
    this._bad = id;
    this._msg = 'The ' + CARD[id].name + ' counts in ' + CARD[id].unit + (CARD[id].sys === 'all' ? ', used in every system.' : ': MKS. Keep it.');
    this.paint();
  }

  _next() {
    if (!this._won[this._round] || this._round >= 2) return;
    this._round += 1; this._where = {}; this._sel = null; this._bad = null; this._msg = ''; this._good = false;
    this.paint();
  }

  _card(id, o = {}) {
    const c = CARD[id];
    const attrs = ' data-item="' + id + '" role="button" tabindex="0" aria-label="' + c.name + ', ' + c.unit + '"'
      + ' aria-pressed="' + (this._sel === id) + '"' + (o.used ? ' data-used="1"' : '')
      + (this._bad === id ? ' data-bad="1"' : '') + (o.good ? ' data-good="1"' : '');
    return '<div class="tap btn card"' + attrs + '><div class="pic">' + DRAW[id] + '</div>'
      + '<div class="txt"><div class="nm">' + c.name + '</div><span class="u">' + c.unit + '</span></div></div>';
  }

  _slot(s, label, inner) {
    return '<div class="tap btn slot" data-slot="' + s + '" role="button" tabindex="0" aria-label="' + label + ' slot"'
      + (this._sel ? ' data-armed="1"' : '') + '><div class="lbl">' + label + '</div>' + inner + '</div>';
  }

  paint() {
    if (!this.root) return;
    const r = ROUNDS[this._round], won = !!this._won[this._round];
    const q = (sel) => this.root.querySelector?.(sel);
    if (q('[data-title]')) q('[data-title]').innerHTML = r.title;
    const sub = q('[data-sub]');       // the verdict takes the instruction line's place (keeps the frame short)
    if (sub) { sub.textContent = this._msg || r.sub; sub.dataset.msg = this._msg ? (this._good ? 'ok' : 'no') : ''; }
    const rec = '<div class="rec" aria-label="round ' + (this._round + 1) + ' of 3">'
      + [0, 1, 2].map((i) => '<i' + (this._won[i] ? ' data-won="1"' : i === this._round ? ' data-on="1"' : '') + '></i>').join('') + '</div>';
    let left, right, acts = '';
    if (this._round < 2) {
      left = '<div class="tray">' + CARDS.map((c) => this._card(c.id, { used: !!this._where[c.id] })).join('') + '</div>';
      const slots = SLOTS.map((s) => {
        const it = Object.keys(this._where).find((k) => this._where[k] === s);
        return this._slot(s, s, it ? this._card(it, { good: won }) : '');
      }).join('');
      right = '<div class="bench"><div class="top">' + slots + '</div></div>';
      acts = won ? '<button type="button" class="tap btn go" data-act="next">Next round</button>'
        : '<button type="button" class="tap btn go" data-act="check">Check the set</button>'
          + (this._bad ? '<button type="button" class="tap btn" data-act="again">Try again</button>' : '');
    } else {
      left = '<div class="crate">' + CRATE.map((id) => this._card(id, { used: this._where[id] === 'back', good: won && id !== ODD })).join('') + '</div>';
      right = this._slot('back', 'Send back', this._where[ODD] ? this._card(ODD) : '');
      if (this._bad) acts = '<button type="button" class="tap btn" data-act="again">Try again</button>';
    }
    const board = q('[data-board]');
    if (board) board.innerHTML = '<div class="board"><div class="lcol">' + left + '</div><div class="rcol">' + right
      + '<div class="acts">' + rec + acts + '</div></div></div>';
  }

  checkObjective() {
    if (!(this._won.length >= 3 && this._won.every(Boolean))) return null;
    return { ok: true };
  }

  resetChallenge() {
    super.resetChallenge();
    this._reset();
    this.paint();
  }

  testState() {
    return { round: this._round, won: this._won.slice(), selected: this._sel, placed: { ...this._where }, msg: this._msg };
  }
}
