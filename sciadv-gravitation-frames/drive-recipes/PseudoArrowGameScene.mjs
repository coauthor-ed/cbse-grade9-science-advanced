// L04 s08: Four frames, one rule (4 cards, SELF_CHECKING DomSimulation; portrait uses 4-tab pager).
// Wrong try: Bus 1 set to front (wrong) while Bus 2, Lift 1, Lift 2 are right -> "3 of 4 match".
// Win keys: c0 back 120 N; c1 front 180 N; c2 down 100 N; c3 down 200 N.
const setRange = async (g, sel, val) => {
  await g.scene(`(s, a) => {
    const e = s.root?.querySelector(a.sel);
    if (!e) return;
    e.scrollIntoView({ block: 'center', inline: 'nearest' });
    e.focus();
    e.value = String(a.val);
    e.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    e.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
  }`, { sel, val });
  await g.sleep(150);
};

const setCard = async (g, idx, dir, mag) => {
  await g.tapIf(`[data-tab="${idx}"]`);
  await g.tap(`[data-chip="${idx}:${dir}"]`);
  if (mag != null) await setRange(g, `#pg-m${idx}`, mag);
};

export default async (g) => {
  // Wrong try: Bus 1 wrong direction (front instead of back); others right
  await setCard(g, 0, 'front', 120);
  await setCard(g, 1, 'front', 180);
  await setCard(g, 2, 'down', 100);
  await setCard(g, 3, 'down', 200);
  await g.tap('[data-check]');
  await g.sleep(350);
  g.wrongReply(await g.reply('[data-status]', 'wrong direction on Bus 1'));
  await g.shot('wrong');

  // Fix Bus 1 direction from front -> back (keeps 120 N) and re-check
  await setCard(g, 0, 'back', null);
  await g.sleep(300);
  await g.tap('[data-check]');
  await g.sleep(450);

  const s = await g.scene('(s) => s.checkObjective()');
  g.won(!!(s && s.ok));
};
