// L04 Mini-game: Design the Plant (Cotton = Bt, Corn = Bt, Rice = Beta-carotene).
// Wrong try: Beta-carotene on Cotton (bollworms keep feeding). Win: Bt on Cotton & Corn, Beta-carotene on Rice.
const waitDone = async (g, maxMs = 10000) => {
  const t0 = Date.now();
  while (Date.now() - t0 < maxMs) {
    const st = await g.scene('(s) => s.testState()');
    if (st && st.playState === 'done') return st;
    await g.sleep(200);
  }
  return null;
};

export default async (g) => {
  await g.tap('[data-dtp-chip="carotene"]');
  await g.tap('[data-dtp-slot="cotton"]');
  await g.tap('[data-dtp="plant"]');
  await waitDone(g);
  await g.sleep(250);
  g.wrongReply(await g.reply('[data-dtp="status"]', 'beta-carotene on cotton fails'));
  await g.shot('wrong');

  await g.tap('[data-dtp-chip="bt"]');
  await g.tap('[data-dtp-slot="cotton"]');
  await g.tap('[data-dtp-slot="corn"]');
  await g.tap('[data-dtp-chip="carotene"]');
  await g.tap('[data-dtp-slot="rice"]');
  await g.tap('[data-dtp="plant"]');
  await waitDone(g);
  await g.sleep(300);

  const s = await g.scene('(s) => s.checkObjective()');
  g.won(!!(s && s.ok));
};
