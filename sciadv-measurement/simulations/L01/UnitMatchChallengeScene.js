/**
 * UnitMatchChallengeScene - measurement L01 mini-game (blk-l01-s05, mini-game@1).
 * Rebuilt 2026-11-11 (agent B) on GameFrame (GameBoard): the old version put an empty wall grid
 * on top and Check below the fold.
 * Three sticks drawn to scale (1 : 2 : 3, MeasureKit stickSvg, series 1/2/3) are the targets;
 * three report cards (Report 1: 30 by 20, Report 2: 15 by 10, Report 3: 10 by 6.6) sit in a tray.
 * Tap a report, then a stick: the report sits on that stick (a report already there goes back).
 * Check (the frame's button) judges the set. Then every stick shows its own count of the same
 * floor: the floor's length cut into 30 / 15 / 10 lengths of that stick, "30 by 20" etc., so a
 * report on the wrong stick visibly disagrees. A wrong set gets Try again, which sends only the
 * wrong reports back to the tray. The learner can always win.
 */
import { GameBoard, mountGame, onTap } from 'simulations/base/kit/GameFrame.js';
import { esc } from 'simulations/base/SimUi.js';
import { burst } from 'simulations/base/kit/SimLookDom.js';
import { stickSvg } from '../shared/MeasureKit.js';

const STICKS = { 1: { len: 30, br: '20' }, 2: { len: 15, br: '10' }, 3: { len: 10, br: '6.6' } };
const ROW_ORDER = [2, 3, 1];   // not the report order: no alignment cue
const REPORTS = [
  { id: 'r1', name: 'Report 1', text: '30 by 20', k: 1 },
  { id: 'r2', name: 'Report 2', text: '15 by 10', k: 2 },
  { id: 'r3', name: 'Report 3', text: '10 by 6.6', k: 3 },
];
const TICK = '<svg viewBox="0 0 20 20" class="um-mark" aria-hidden="true"><path d="M4 10.5 8.2 14.5 16 5.5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const CROSS = '<svg viewBox="0 0 20 20" class="um-mark" aria-hidden="true"><path d="M5 5 15 15M15 5 5 15" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>';

// The floor's length cut into n lengths of stick k: always the same total width.
function stripSvg(k, w) {
  const n = STICKS[k].len, seg = w / n;
  let v = '';
  for (let i = 0; i < n; i++) {
    const a = i % 2 ? 'color-mix(in oklab, var(--sim-series-' + k + ') 70%, var(--sim-label))' : 'var(--sim-series-' + k + ')';
    v += '<rect x="' + (i * seg + 0.5).toFixed(1) + '" y="2" width="' + Math.max(1, seg - 1).toFixed(1) + '" height="14" rx="2" fill="' + a + '"/>';
  }
  return '<svg class="um-strip" viewBox="0 0 ' + w + ' 18" width="' + w + '" height="18" aria-hidden="true">' + v + '</svg>';
}

const CSS = `
.sim-dom-root { background: var(--sim-bg-surface); }
.um .gm-head h2 { font-size: 26px; padding-right: 70px; }
.um .kicker { font-size: 16px; }
.um-board { flex: 1 1 auto; display: grid; grid-template-columns: minmax(0, 1fr) 300px; gap: 16px; align-items: start; }
.um-side { margin-right: 66px; }
.um-tp { display: none; }
.um .gm-head { display: none; }
.sim-dom-root--portrait .um .gm-head { display: block; }
.um-rows { display: flex; flex-direction: column; gap: 8px; }
.um-row, .gm .um-row { display: grid; grid-template-columns: 250px minmax(0, 1fr) 170px; align-items: center; gap: 12px;
          min-height: 64px; padding: 6px 12px; text-align: left; background: var(--sim-bg-surface);
          border: var(--sim-border); border-radius: var(--sim-radius-lg); }
.um-row[data-armed="1"] { border-color: var(--sim-accent); border-style: dashed; }
.um-row[data-good="1"] { border-color: var(--sim-good); border-style: solid; }
.um-row[data-bad="1"] { border-color: var(--sim-bad); border-style: solid; }
.um-stick { display: flex; flex-direction: row; gap: 12px; align-items: center; }
.sim-dom-root--portrait .um-stick { flex-direction: column; gap: 4px; align-items: flex-start; }
.um-stick svg { display: block; max-width: 100%; height: auto; }
.um-sname { font: 700 18px/1.1 var(--sim-font-display); color: var(--sim-label); white-space: nowrap; }
.um-proof { display: flex; flex-direction: column; gap: 3px; min-width: 0; }
.um-proof[hidden] { display: none; }
.um-strip { display: block; max-width: 100%; height: auto; }
.um-ptext { font: 700 17px/1.2 var(--sim-font); color: var(--sim-label); }
.um-slot { display: flex; align-items: center; justify-content: center; gap: 6px; min-height: 52px; padding: 4px 8px;
           border: 2px dashed color-mix(in oklab, var(--sim-stroke) 70%, var(--sim-bg-surface)); border-radius: var(--sim-radius-md);
           font: 600 17px/1.2 var(--sim-font); color: var(--sim-label-muted); text-align: center; grid-column: 3; }
.um-slot[data-full="1"] { border-style: solid; border-color: var(--sim-stroke); background: var(--sim-bg-deep); color: var(--sim-label); }
.um-slot b { font: 700 24px/1.1 var(--sim-font-display); }
.um-mark { width: 24px; height: 24px; flex: none; }
.um-row[data-good="1"] .um-mark { color: var(--sim-good); }
.um-row[data-bad="1"] .um-mark { color: var(--sim-bad); }
.um-side { display: flex; flex-direction: column; gap: 8px; }
.um-tray { display: flex; flex-direction: column; gap: 8px; min-height: 56px; }
.um-card { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; min-height: 48px; padding: 6px 14px; }
.um-card[aria-pressed="true"] { outline: 3px solid var(--sim-accent); outline-offset: 1px;
                                background: color-mix(in oklab, var(--sim-accent) 14%, var(--sim-bg-surface)); }
.um-cname { font: 700 17px/1.1 var(--sim-font); color: var(--sim-label-muted); }
.um-ctext { font: 700 24px/1.1 var(--sim-font-display); color: var(--sim-label); }
.um-msg { min-height: 22px; margin: 0; font: 700 17px/1.3 var(--sim-font); color: var(--sim-label); }
.um-again { min-height: 56px; font-size: 18px; }
.um-again[hidden] { display: none; }
.um-act .gm-check { width: 100%; min-height: 56px; font-size: 18px; }

.sim-dom-root--portrait .um .gm-head h2 { font-size: 21px; }
.sim-dom-root--portrait .um-tl { display: none; }
.sim-dom-root--portrait .um-tp { display: inline; }
.sim-dom-root--portrait .um-msg[data-idle="1"] { display: none; }
.sim-dom-root--portrait .um-rows { gap: 6px; }
.sim-dom-root--portrait .um-board { display: flex; flex-direction: column; gap: 10px; }
.sim-dom-root--portrait .um-row { grid-template-columns: minmax(0, 1fr) 130px; min-height: 60px; padding: 4px 10px; gap: 6px 8px; }
.sim-dom-root--portrait .um-slot { grid-column: 2; grid-row: 1; min-height: 48px; }
.sim-dom-root--portrait .um-side { margin-right: 0; }
.sim-dom-root--portrait .um-proof { grid-column: 1 / -1; grid-row: 2; }
.sim-dom-root--portrait .um-slot b { font-size: 21px; }
.sim-dom-root--portrait .um-side { width: 100%; }
.sim-dom-root--portrait .um-tray { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; }
.sim-dom-root--portrait .um-card { flex-direction: column; align-items: center; justify-content: center; gap: 2px; padding: 4px 2px; }
.sim-dom-root--portrait .um-cname { font-size: 15px; }
.sim-dom-root--portrait .um-ctext { font-size: 19px; }
`;

export class UnitMatchChallengeScene extends GameBoard {
  // Shorter than the kit 405 so the whole slide fits 1280x800 without a page scroll (rows are one line each in landscape).
  static HEIGHT = 300;
  static OBJECTIVE = 'Send each of the three reports to the stick that made it.';
  static ARIA_LABEL =
    'Three sticks drawn to scale: stick 2 is twice stick 1, stick 3 is three times stick 1. Three reports of the same ' +
    'classroom floor: Report 1 30 by 20, Report 2 15 by 10, Report 3 10 by 6.6. Tap a report, then the stick that made ' +
    'it, then Check. After Check each stick shows how many of its lengths fit along the floor.';

  constructor(container, config) {
    super(container, config);
    this.on = {};          // stick k -> report id
    this.picked = null;    // report id picked in the tray
    this.checked = false;  // the last Check result is showing
    this._won = false;
  }

  _portrait() { return !!this.root?.closest?.('.sim-dom-root--portrait') || this.root?.classList?.contains('sim-dom-root--portrait'); }

  async setup() {
    await super.setup();
    const rows = ROW_ORDER.map((k) => '<button type="button" class="tap btn um-row" data-row="' + k + '" aria-label="stick ' + k + '">'
      + '<span class="um-stick">' + stickSvg({ len: 50 * k, thick: 18, tone: k }) + '<span class="um-sname">stick ' + k + '</span></span>'
      + '<span class="um-proof" data-proof="' + k + '" hidden></span>'
      + '<span class="um-slot" data-slot="' + k + '"></span></button>').join('');
    mountGame(this, {
      css: CSS,
      html: '<div class="gm um"><div class="gm-head">'
        + '<h2><span class="um-tl">Send each report to the stick that made it</span><span class="um-tp">Which stick made it?</span></h2></div>'
        + '<div class="um-board"><div class="um-rows">' + rows + '</div>'
        + '<div class="um-side"><div class="um-tray" data-tray></div>'
        + '<p class="um-msg" data-msg aria-live="polite"></p>'
        + '<button type="button" class="tap btn um-again" data-again hidden>Try again</button>'
        + '<div class="um-act"></div></div></div></div>',
      check: { label: 'Check', in: '.um-act' },
    });
    for (const el of this.root.querySelectorAll('[data-row]')) onTap(el, () => this.tapRow(+el.dataset.row));
    const again = this.root.querySelector('[data-again]');
    if (again) onTap(again, () => this.tryAgain());
    this.paint();
  }

  tapCard(id) {
    this.picked = this.picked === id ? null : id;
    this.paint();
  }

  tapRow(k) {
    if (this.checked) this.checked = false;
    if (this.picked) {
      for (const kk of Object.keys(this.on)) if (this.on[kk] === this.picked) delete this.on[kk];
      this.on[k] = this.picked;       // a report already here goes back to the tray
      this.picked = null;
    } else if (this.on[k]) {
      delete this.on[k];
    }
    this.paint();
  }

  tryAgain() {
    for (const k of Object.keys(this.on)) {
      const r = REPORTS.find((x) => x.id === this.on[k]);
      if (!r || r.k !== +k) delete this.on[k];
    }
    this.checked = false;
    this.paint();
  }

  allPlaced() { return [1, 2, 3].every((k) => this.on[k]); }
  isWon() { return [1, 2, 3].every((k) => REPORTS.find((r) => r.id === this.on[k])?.k === k); }

  checkObjective() {
    if (!this.allPlaced()) {
      this._msg = 'Send all three reports first.';
      this.paint();
      return null;
    }
    this.checked = true;
    const ok = this.isWon();
    if (ok && !this._won) { this._won = true; if (this.root) burst(this.root); }
    this.paint();
    return ok ? { ok: true } : { ok: false, hint: 'Look at each stick\'s own count of the floor.' };
  }

  paint() {
    const root = this.root;
    if (!root) return;
    const portrait = this._portrait();
    const won = this.checked && this.isWon();
    for (const k of [1, 2, 3]) {
      const row = root.querySelector('[data-row="' + k + '"]');
      const slot = root.querySelector('[data-slot="' + k + '"]');
      const proof = root.querySelector('[data-proof="' + k + '"]');
      if (!row || !slot || !proof) continue;
      const r = REPORTS.find((x) => x.id === this.on[k]);
      const good = this.checked && r && r.k === k, bad = this.checked && r && r.k !== k;
      row.dataset.armed = this.picked && !this.checked ? '1' : '';
      row.dataset.good = good ? '1' : '';
      row.dataset.bad = bad ? '1' : '';
      slot.dataset.full = r ? '1' : '';
      slot.innerHTML = r ? '<b>' + esc(r.text) + '</b>' + (good ? TICK : bad ? CROSS : '') : (this.picked ? 'tap here' : 'empty');
      row.setAttribute('aria-label', 'stick ' + k + (r ? ', holds ' + r.name + ', ' + r.text : ', empty') + (good ? ', right' : bad ? ', wrong' : ''));
      proof.hidden = !this.checked;
      if (this.checked) {
        const s = STICKS[k];
        proof.innerHTML = stripSvg(k, portrait ? 270 : 250) + '<span class="um-ptext">fits ' + s.len + ' times: ' + s.len + ' by ' + s.br + '</span>';
      }
    }
    const tray = root.querySelector('[data-tray]');
    if (tray) {
      const used = new Set(Object.values(this.on));
      tray.innerHTML = REPORTS.filter((r) => !used.has(r.id)).map((r) => '<button type="button" class="tap btn um-card" data-card="' + r.id + '" aria-pressed="' + (this.picked === r.id) + '">'
        + '<span class="um-cname">' + esc(r.name) + '</span><span class="um-ctext">' + esc(r.text) + '</span></button>').join('');
      for (const el of tray.querySelectorAll('[data-card]')) onTap(el, () => this.tapCard(el.dataset.card));
    }
    const msg = root.querySelector('[data-msg]');
    let m = this._msg || '';
    this._msg = '';
    if (won) m = 'Every report sits with its own stick.';
    else if (this.checked) m = 'A red report is on the wrong stick.';
    else if (!m) m = this.picked ? 'Now tap the stick that made it.' : (this.allPlaced() ? 'Ready: tap Check.' : 'Tap a report, then a stick.');
    if (msg) { msg.textContent = m; msg.dataset.idle = !this.checked && !this.picked && m.startsWith('Tap a report') ? '1' : ''; }
    const again = root.querySelector('[data-again]');
    if (again) again.hidden = !(this.checked && !won);
  }

  resetChallenge() {
    this.on = {};
    this.picked = null;
    this.checked = false;
    this._won = false;
    super.resetChallenge();
    this.paint();
  }

  testState() {
    return { on: { ...this.on }, picked: this.picked, checked: this.checked, won: this.isWon() };
  }
}
