// L05 Mini-game: Build the Plasmid (3 deterministic rounds: B -> C -> A).
// Wrong try in Round 1: Enzyme A cuts inside the insulin gene (gene broken). Then solve B -> Next -> C -> Next -> A.
const waitDone = async (g, maxMs = 10000) => {
  const t0 = Date.now();
  while (Date.now() - t0 < maxMs) {
    const st = await g.scene('(s) => s.testState()');
    if (st && st.phase === 'done') return st;
    await g.sleep(200);
  }
  return null;
};

const cutWith = async (g, id) => {
  await g.tap(`[data-btp-enzyme="${id}"]`);
  await g.tap('[data-btp="run"]');
  await waitDone(g);
  await g.sleep(250);
};

export default async (g) => {
  await cutWith(g, 'A');
  g.wrongReply(await g.reply('[data-btp="status"]', 'round 1 enzyme A cuts inside gene'));
  await g.shot('wrong');

  await cutWith(g, 'B');
  await g.tap('[data-btp="run"]');
  await g.sleep(300);

  await cutWith(g, 'C');
  await g.tap('[data-btp="run"]');
  await g.sleep(300);

  await cutWith(g, 'A');
  await g.sleep(200);

  const s = await g.scene('(s) => s.checkObjective()');
  g.won(!!(s && s.ok));
};
