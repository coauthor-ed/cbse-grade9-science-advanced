// L04 s08: Through or surface challenge (4 picture requests -> TEM for 2D interior, SEM for 3D exterior).
// Keys: r1 Cell organelle membranes -> TEM; r2 Pollen wall spines -> SEM; r3 Paramecium cilia -> SEM; r4 Microchip tracks -> SEM.
// Wrong try: send all 4 to SEM (r1 fails with opaque coat refusal), then reassign r1 to TEM and Check.
const assign = async (g, reqId, machId) => {
  await g.tap(`[data-req="${reqId}"]`);
  await g.tap(`[data-machine="${machId}"]`);
};

export default async (g) => {
  // Wrong try: send interior organelle request r1 to SEM alongside r2-r4.
  await assign(g, 'r1', 'sem');
  await assign(g, 'r2', 'sem');
  await assign(g, 'r3', 'sem');
  await assign(g, 'r4', 'sem');
  await g.tap('[data-check="1"]');
  await g.sleep(500);
  g.wrongReply(await g.reply('[data-ts="verdict"]', 'interior request on SEM refused'));
  await g.shot('wrong');

  // Fix r1 -> TEM and Check to win.
  await assign(g, 'r1', 'tem');
  await g.tap('[data-check="1"]');
  await g.sleep(500);

  const s = await g.scene('(s) => s.checkObjective()');
  g.won(!!(s && s.ok));
};
