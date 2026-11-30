/**
 * UnitRecipeChallengeScene - L03 mini-game (blk-l03-s04, mini-game@1). Rebuilt 2026-11-12 (agent F)
 * on GameFrame (GameBoard), in the same block look as BaseUnitBuilderScene and the course rack
 * (shared/UnitRack.js: a painted block with a lip and a highlight, the series colour of its quantity).
 * Four cards wait: area, speed, force, density. Tap a base-unit block in the tray, then a card's
 * "+" above or below its bar: a copy of the block sits there. Tap a placed block to take it off;
 * tap its round power chip to step 1 -> 2 -> 3. "Check the recipes" judges every open card: the judge
 * adds up the power of each base unit above and below the bar and compares that with the true recipe;
 * it never reads the card's name. A right card locks with a tick; a wrong one gets a red rim and
 * one short reason. Try again clears the wrong cards. All four locked: one celebrate, finishGame.
 * Stable hooks for a tap-only drive: data-tray="<sym>", data-add="<card>:<row>",
 * data-blk="<card>:<row>:<i>", data-pow="<card>:<row>:<i>", data-act="check" | "retry".
 */
import { GameBoard, mountGame, finishGame } from 'simulations/base/kit/GameFrame.js';
import { burst } from 'simulations/base/kit/SimLookDom.js';
import { loadColors, inkOn } from 'simulations/base/kit/SimLook.js';

// the seven base-unit blocks, in rack order, with the rack's series tone per quantity
const BLOCKS = [
  { sym: 'm', tone: 1, name: 'metre' },
  { sym: 'kg', tone: 2, name: 'kilogram' },
  { sym: 's', tone: 3, name: 'second' },
  { sym: 'K', tone: 6, name: 'kelvin' },
  { sym: 'A', tone: 5, name: 'ampere' },
  { sym: 'cd', tone: 8, name: 'candela' },
  { sym: 'mol', tone: 4, name: 'mole' },
];
const TONE = Object.fromEntries(BLOCKS.map((b) => [b.sym, b.tone]));
const NAME = Object.fromEntries(BLOCKS.map((b) => [b.sym, b.name]));
const CARDS = ['area', 'speed', 'force', 'density'];
const ROWS = ['num', 'den'];
const ROW_CAP = 2;
// true recipes: total power of each base unit above (num) and below (den) the bar
const RECIPES = {
  area: { num: { m: 2 }, den: {} },
  speed: { num: { m: 1 }, den: { s: 1 } },
  force: { num: { kg: 1, m: 1 }, den: { s: 2 } },
  density: { num: { kg: 1 }, den: { m: 3 } },
};
const TICK = '<svg viewBox="0 0 20 20" class="ur-mark" aria-hidden="true"><path d="M4 10.5 8.2 14.5 16 5.5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';

const CSS = `
.sim-dom-root { background: var(--sim-bg-surface); }
.ur .gm-head { display: none; }
.sim-dom-root--portrait .ur .gm-head { display: block; }
.ur-top { display: flex; align-items: center; gap: 12px; margin-right: 64px; flex-wrap: wrap; }
.ur-lbl { font-size: 15px; font-weight: 700; color: var(--sim-label-muted); }
.ur-tray { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; padding: 6px 10px 10px; border-radius: var(--sim-radius-lg);
           background: color-mix(in oklab, var(--sim-bg-deep) 40%, var(--sim-bg-surface)); border: var(--sim-border); }
.ur-act { margin-left: auto; display: flex; gap: 10px; align-items: center; }
.ur-act [hidden] { display: none; }
.gm .ur-check { background: var(--sim-accent); color: var(--sim-bg-deep); border: 0; font-size: 16px; font-weight: 800; min-width: 170px;
                box-shadow: 0 var(--sim-lift) 0 color-mix(in oklab, var(--sim-accent) 65%, var(--sim-label)); }

/* a unit block: the rack's painted block, in DOM. Lip = ::before (darker copy of the colour),
   face = the span (colour, cushion on the lower half), highlight = the face's ::after. */
.gm .ur-blk { position: relative; min-width: 58px; height: 53px; min-height: 48px; padding: 0 0 5px; border: 0; border-radius: 12px;
              background: transparent; box-shadow: none; color: var(--ink); font: 700 24px/1 var(--sim-font-display); }
.gm .ur-blk::before { content: ''; position: absolute; left: 0; right: 0; top: 5px; bottom: 0; border-radius: 12px; background: var(--c); filter: brightness(0.6); }
.ur-blk .ur-face { position: relative; display: flex; align-items: center; justify-content: center; height: 48px; padding: 0 10px; border-radius: 12px;
                   background: linear-gradient(var(--c) 55%, color-mix(in oklab, var(--c) 88%, var(--sim-stroke)) 55%); }
.ur-blk .ur-face::after { content: ''; position: absolute; left: 8px; right: 8px; top: 4px; height: 6px; border-radius: 3px; background: var(--c); filter: brightness(1.45); opacity: 0.85; }
.gm .ur-blk:active { transform: translateY(3px); box-shadow: none; }
.gm .ur-tray .ur-blk[aria-pressed="true"] { outline: 4px solid var(--sim-gold); outline-offset: 3px; }

.ur-cards { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; margin-right: 60px; }
.gm.ur { gap: 8px; padding-top: 10px; padding-bottom: 10px; }
.ur-card { position: relative; display: flex; flex-direction: column; gap: 2px; padding: 4px 6px 2px; border-radius: var(--sim-radius-lg);
           background: var(--sim-surface-raised); border: var(--sim-border); box-shadow: 0 var(--sim-lift) 0 var(--sim-stroke); }
.ur-card[data-state="ok"] { border-color: var(--sim-good); box-shadow: 0 var(--sim-lift) 0 var(--sim-good); }
.ur-card[data-state="bad"] { border-color: var(--sim-bad); box-shadow: 0 var(--sim-lift) 0 var(--sim-bad); }
.ur-name { display: flex; align-items: center; justify-content: space-between; font: 700 19px/1.1 var(--sim-font-display); color: var(--sim-label); padding: 0 4px; }
.ur-mark { width: 24px; height: 24px; color: var(--sim-good); }
.ur-row { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 6px; min-height: 56px;
          border-radius: var(--sim-radius-md); background: color-mix(in oklab, var(--sim-bg-deep) 30%, var(--sim-bg-surface)); padding: 3px; }
.ur-item { display: flex; align-items: flex-start; gap: 2px; }
.gm .ur-pow { width: 44px; height: 44px; min-height: 44px; padding: 0; border-radius: 999px; font: 700 19px/1 var(--sim-font-display);
              background: var(--sim-bg-surface); color: var(--sim-label-muted); margin-top: -8px; }
.gm .ur-pow[data-on="1"] { background: var(--sim-gold); color: var(--gold-ink); border-color: color-mix(in oklab, var(--sim-gold) 55%, var(--sim-label)); }
.gm .ur-add { min-width: 48px; height: 48px; padding: 0; border-style: dashed; font: 700 24px/1 var(--sim-font-display); color: var(--sim-label-muted);
              background: transparent; box-shadow: none; }
.gm .ur-add[data-armed="1"] { border-color: var(--sim-accent); color: var(--sim-accent); }
.ur-bar { height: 9px; margin: 2px 14px 4px; border-radius: 5px; background: var(--sim-label-muted); box-shadow: 0 3px 0 var(--sim-stroke); }
.ur-why { margin: 0; min-height: 18px; font-size: 14px; font-weight: 700; color: var(--sim-bad); text-align: center; line-height: 1.25; }
.ur-card[data-state="ok"] .ur-why { color: var(--sim-good); }
.gm .ur-card[data-state="ok"] button { cursor: default; }

/* phone: head, then the tray as a 4-column grid (m kg s K / A cd mol Check, Try again under them), then the cards */
.sim-dom-root--portrait .ur .sub { padding-right: 56px; min-height: 42px; line-height: 1.3; }
.sim-dom-root--portrait .ur .gm-head h2 { display: none; }
.sim-dom-root--portrait .gm.ur { gap: 6px; padding-top: 4px; }
.sim-dom-root--portrait .ur-why:empty { display: none; }
.sim-dom-root--portrait .ur-row { min-height: 53px; padding: 0; }
.sim-dom-root--portrait .ur-bar { margin: 1px 12px 3px; }
.sim-dom-root--portrait .ur-top { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 6px; margin-right: 0; padding: 5px 6px 7px;
                                  border-radius: var(--sim-radius-lg); border: var(--sim-border);
                                  background: color-mix(in oklab, var(--sim-bg-deep) 40%, var(--sim-bg-surface)); }
.sim-dom-root--portrait .ur-tray, .sim-dom-root--portrait .ur-act { display: contents; }
.sim-dom-root--portrait .gm .ur-tray .ur-blk { min-width: 0; width: 100%; }
.sim-dom-root--portrait .ur-tray .ur-face { padding: 0 4px; }
.sim-dom-root--portrait .gm .ur-check { grid-column: 4; grid-row: 2; min-width: 0; width: 100%; padding: 2px 4px; font-size: 14px; line-height: 1.15; }
.sim-dom-root--portrait .gm .ur-retry { grid-column: 1 / -1; grid-row: 3; }
.sim-dom-root--portrait .ur-cards { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; margin-right: 0; }
.sim-dom-root--portrait .ur-card { padding: 3px 3px 2px; }
.sim-dom-root--portrait .ur-name { font-size: 18px; }
`;

const HTML = `<div class="gm ur">
  <div class="gm-head"><p class="kicker">Challenge</p><h2>Build the <b>unit</b></h2>
    <p class="sub">Tap a block, then + on a card. Tap a power to step it.</p></div>
  <div class="ur-top">
    <div class="ur-tray" role="group" aria-label="base-unit blocks">
      ${BLOCKS.map((b) => `<button type="button" class="tap btn ur-blk" data-tray="${b.sym}" aria-pressed="false" aria-label="${b.name} block" style="--c: var(--sim-series-${b.tone})"><span class="ur-face">${b.sym}</span></button>`).join('')}
    </div>
    <div class="ur-act">
      <button type="button" class="tap btn ur-retry" data-act="retry" hidden>Try again</button>
      <button type="button" class="tap btn ur-check" data-act="check">Check the recipes</button>
    </div>
  </div>
  <div class="ur-cards" data-cards></div>
</div>`;

export class UnitRecipeChallengeScene extends GameBoard {
  static HEIGHT = 300;
  static ARIA_LABEL = 'A building game: four cards, area, speed, force and density. Place base-unit blocks above and below each bar, set their powers, and check the recipes. The judge reads only the blocks and powers.';
  static OBJECTIVE = { prompt: { en: 'Build the units of area, speed, force and density from base-unit blocks.' } };

  async setup() {
    this._fresh();
    await super.setup();
    mountGame(this, { css: CSS, html: HTML, check: false });
    this._cards = this.root.querySelector('[data-cards]');
    this._inks();
    this._paint();
    // one delegated listener: the board is HTML (tap-only drive hooks are data-* attributes)
    this.root.addEventListener('click', (e) => this._click(e));
  }

  _fresh() {
    this._sel = null;
    this._rows = {};
    this._state = {};
    this._why = {};
    this._won = false;
    for (const c of CARDS) { this._rows[c] = { num: [], den: [] }; this._state[c] = ''; this._why[c] = ''; }
  }

  /** Block ink per series colour, as the rack draws it (inkOn), plus the gold chip's ink. */
  _inks() {
    const c = loadColors(this.root);
    for (const b of BLOCKS) this.root.style.setProperty('--ink-' + b.tone, inkOn(c, c['s' + b.tone]));
    this.root.style.setProperty('--gold-ink', inkOn(c, c.gold));
    for (const el of this.root.querySelectorAll('[data-tray]')) el.style.setProperty('--ink', 'var(--ink-' + TONE[el.dataset.tray] + ')');
  }

  refreshTheme() { this._inks(); }

  _pickTray(sym) {
    this._sel = this._sel === sym ? null : sym;
    for (const b of this.root.querySelectorAll('[data-tray]')) b.setAttribute('aria-pressed', String(b.dataset.tray === this._sel));
    this._paint();
  }

  _click(e) {
    const t = e.target?.closest?.('button');
    if (!t || t.disabled) return;
    const d = t.dataset;
    if (d.tray) return this._pickTray(d.tray);
    if (d.act === 'check') return this._judge();
    if (d.act === 'retry') return this._retry();
    if (d.add) {
      const [card, row] = d.add.split(':');
      if (!this._sel || this._state[card] === 'ok' || this._rows[card][row].length >= ROW_CAP) return;
      this._rows[card][row].push({ u: this._sel, pow: 1 });
      this._touch(card);
    } else if (d.blk || d.pow) {
      const [card, row, i] = (d.blk || d.pow).split(':');
      if (this._state[card] === 'ok') return;
      const list = this._rows[card][row];
      if (d.blk) list.splice(Number(i), 1);
      else list[Number(i)].pow = list[Number(i)].pow % 3 + 1;
      this._touch(card);
    }
  }

  _touch(card) {
    if (this._state[card] === 'bad') { this._state[card] = ''; this._why[card] = ''; }
    this._paint();
  }

  _totals(card, row) {
    const m = {};
    for (const it of this._rows[card][row]) m[it.u] = (m[it.u] ?? 0) + it.pow;
    return m;
  }

  /** Null when the card is right; else a short reason. Reads blocks and powers only. */
  _verdict(card) {
    let powers = false;
    for (const row of ROWS) {
      const got = this._totals(card, row), want = RECIPES[card][row];
      const kg = Object.keys(got), kw = Object.keys(want);
      if (kg.length !== kw.length || !kg.every((k) => kw.includes(k))) return 'wrong blocks';
      if (!kg.every((k) => got[k] === want[k])) powers = true;
    }
    return powers ? 'powers do not match' : null;
  }

  _judge() {
    let any = false;
    for (const c of CARDS) {
      if (this._state[c] === 'ok') continue;
      if (!this._rows[c].num.length && !this._rows[c].den.length) { this._state[c] = 'bad'; this._why[c] = 'empty'; any = true; continue; }
      const why = this._verdict(c);
      this._state[c] = why ? 'bad' : 'ok';
      this._why[c] = why || 'built right';
      if (why) any = true;
    }
    this._paint();
    if (!any && !this._won) {
      this._won = true;
      burst(this.root, 26, this.root.querySelector('.ur-check'));
      this.quill?.speak?.('All four, from base units!');
      finishGame(this);
    }
  }

  _retry() {
    for (const c of CARDS) {
      if (this._state[c] !== 'bad') continue;
      this._rows[c] = { num: [], den: [] };
      this._state[c] = ''; this._why[c] = '';
    }
    this._paint();
  }

  _paint() {
    if (!this._cards) return;
    let out = '';
    for (const c of CARDS) {
      const ok = this._state[c] === 'ok';
      out += `<div class="ur-card" data-card="${c}" data-state="${this._state[c]}">`;
      out += `<div class="ur-name"><span>${c}</span>${ok ? TICK : ''}</div>`;
      for (const row of ROWS) {
        const where = row === 'num' ? 'above' : 'below';
        out += `<div class="ur-row" data-row="${c}:${row}">`;
        this._rows[c][row].forEach((it, i) => {
          const key = `${c}:${row}:${i}`;
          out += `<span class="ur-item"><button type="button" class="tap btn ur-blk" data-blk="${key}" aria-label="${NAME[it.u]} ${where} the bar in ${c}, tap to take off"${ok ? ' disabled' : ''} style="--c: var(--sim-series-${TONE[it.u]}); --ink: var(--ink-${TONE[it.u]})"><span class="ur-face">${it.u}</span></button>`;
          out += `<button type="button" class="tap btn ur-pow" data-pow="${key}" data-on="${it.pow > 1 ? 1 : 0}" aria-label="power ${it.pow}, tap to step"${ok ? ' disabled' : ''}>${it.pow}</button></span>`;
        });
        if (!ok && this._rows[c][row].length < ROW_CAP) {
          out += `<button type="button" class="tap btn ur-add" data-add="${c}:${row}" data-armed="${this._sel ? 1 : 0}" aria-label="add the chosen block ${where} the bar in ${c}">+</button>`;
        }
        out += '</div>';
        if (row === 'num') out += '<div class="ur-bar" aria-hidden="true"></div>';
      }
      out += `<p class="ur-why">${this._why[c]}</p></div>`;
    }
    this._cards.innerHTML = out;
    const retry = this.root.querySelector('.ur-retry');
    if (retry) retry.hidden = !CARDS.some((c) => this._state[c] === 'bad');
  }

  checkObjective() {
    return this._won ? { ok: true } : null;
  }

  resetChallenge() {
    super.resetChallenge?.();
    this._fresh();
    for (const b of this.root?.querySelectorAll('[data-tray]') ?? []) b.setAttribute('aria-pressed', 'false');
    this._paint();
  }

  testState() {
    let placed = 0;
    for (const c of CARDS) for (const r of ROWS) placed += this._rows[c][r].length;
    return {
      placedCount: placed,
      lockedCount: CARDS.filter((c) => this._state[c] === 'ok').length,
      failCount: CARDS.filter((c) => this._state[c] === 'bad').length,
      selected: this._sel,
      won: this._won,
      solved: this.solved === true,
    };
  }
}
