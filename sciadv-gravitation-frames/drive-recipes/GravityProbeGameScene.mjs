// L07 s07: Two Ways to One g (3 rounds, DomSimulation, match both Tower g and Shaft g within +-0.05 m/s^2).
// Wrong try: R1 h=500 km, d=500 km misses 7.35 m/s^2 -> host Check replies before winning.
// Win keys: R1 (7.35) h=990, d=1600; R2 (5.88) h=1860, d=2560; R3 (4.90) h=2650, d=3200.
const setRange = async (g, sel, val) => {
  await g.scene(`(s, a) => {
    const e = s.root?.querySelector(a.sel);
    if (!e || e.disabled) return;
    e.scrollIntoView({ block: 'center', inline: 'nearest' });
    e.focus();
    e.value = String(a.val);
    e.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    e.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
  }`, { sel, val });
  await g.sleep(150);
};

const waitRound = async (g, wantRound, ms = 4000) => {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    const st = await g.scene('(s) => ({ round: s._st?.round, adv: !!s._st?.advancing })');
    if (st && st.round === wantRound && !st.adv) return;
    await g.sleep(150);
  }
};

export default async (g) => {
  // Round 1 wrong try: h=500, d=500 misses target 7.35 m/s^2
  await setRange(g, '#spn-h', 500);
  await setRange(g, '#spn-d', 500);
  const w = await g.check('wrong: 500 km misses 7.35 m/s^2');
  g.wrongReply(w.verdict || await g.reply('#gp-gh,#gp-gd', 'wrong probe settings'));
  await g.shot('wrong');

  // Round 1 win (7.35 m/s^2): h=990 km (7.35), d=1600 km (7.35); auto-advances after 600 ms
  await setRange(g, '#spn-h', 990);
  await setRange(g, '#spn-d', 1600);
  await waitRound(g, 2);

  // Round 2 win (5.88 m/s^2): h=1860 km (5.88), d=2560 km (5.88); auto-advances after 600 ms
  await setRange(g, '#spn-h', 1860);
  await setRange(g, '#spn-d', 2560);
  await waitRound(g, 3);

  // Round 3 win (4.90 m/s^2): h=2650 km (4.90), d=3200 km (4.90) -> calls requestCheck
  await setRange(g, '#spn-h', 2650);
  await setRange(g, '#spn-d', 3200);
  await g.sleep(450);

  await g.check('win');
  const s = await g.scene('(s) => s.checkObjective()');
  g.won(!!(s && s.ok));
};
