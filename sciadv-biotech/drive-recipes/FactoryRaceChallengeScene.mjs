// L02 Mini-game: Factory Race (budget 5, target 1,000,000 cells in 8 h).
// Wrong try: Large (3) + Warm (2) + Sugar + N (1) = Cost 6 > 5 (refused immediately with budget warning).
// Winning setup: Tiny (0) + Warm (2) + Sugar + N (1) = Cost 3 -> hits 1M at 6 h 40 m (16.8M at 8 h).
const waitDone = async (g, maxMs = 20000) => {
  const t0 = Date.now();
  while (Date.now() - t0 < maxMs) {
    const st = await g.scene('(s) => s.testState()');
    if (st && st.playState === 'done') return st;
    await g.sleep(250);
  }
  return null;
};

export default async (g) => {
  await g.tap('.fr-opt[data-kind="start"][data-id="large"]');
  await g.tap('.fr-opt[data-kind="temp"][data-id="warm"]');
  await g.tap('.fr-opt[data-kind="feed"][data-id="sugar"]');
  await g.tap('[data-act="start"]');
  await g.sleep(350);
  g.wrongReply(await g.reply('[data-el="status"]', 'over-budget 6/5 refused'));
  await g.shot('wrong');

  await g.tap('.fr-opt[data-kind="start"][data-id="tiny"]');
  await g.tap('[data-act="start"]');
  await waitDone(g);
  await g.sleep(300);

  const s = await g.scene('(s) => s.checkObjective()');
  g.won(!!(s && s.ok));
};
