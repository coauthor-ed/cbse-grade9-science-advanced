// L03 s09: Match the Strobe Strip (3 strips, SELF_CHECKING DomSimulation, s = ut + 1/2 at^2).
// Wrong try: R1 Test run at default u=3, a=0 -> rings at 3, 6, 9 m (misses 1, 4, 9 m).
// Win keys: R1 u=0, a=+2; R2 u=4, a=+2; R3 u=8, a=-2.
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

const waitIdle = async (g, ms = 3000) => {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    if (!(await g.scene('(s) => !!s.busy()'))) return;
    await g.sleep(150);
  }
};

export default async (g) => {
  await waitIdle(g, 2000);

  // Round 1 wrong try: run default u=3, a=0 against marks [1, 4, 9]
  await g.tap('#smg-run');
  await waitIdle(g, 2500);
  g.wrongReply(await g.reply('#smg-status', 'R1 wrong: u=3 a=0 gives 3, 6, 9 m'));
  await g.shot('wrong');

  // Round 1 win: u=0, a=+2 -> [1, 4, 9]
  await setRange(g, '#smg-u', 0);
  await setRange(g, '#smg-a', 2);
  await waitIdle(g, 2500);
  await g.tap('#smg-next');
  await waitIdle(g, 2000);

  // Round 2 win: u=4, a=+2 -> [5, 12, 21]
  await setRange(g, '#smg-u', 4);
  await setRange(g, '#smg-a', 2);
  await waitIdle(g, 2500);
  await g.tap('#smg-next');
  await waitIdle(g, 2000);

  // Round 3 win: u=8, a=-2 -> [7, 12, 15] (auto-calls requestCheck; #smg-next hides)
  await setRange(g, '#smg-u', 8);
  await setRange(g, '#smg-a', -2);
  await waitIdle(g, 2500);
  await g.sleep(300);

  const s = await g.scene('(s) => s.checkObjective()');
  g.won(!!(s && s.ok));
};
