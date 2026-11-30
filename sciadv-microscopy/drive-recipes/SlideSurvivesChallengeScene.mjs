// L03 s06: Slide survives challenge (3 jobs, strict step order + Time check).
// Wrong try: put Fix + Coverslip on Job 1 (live 1 h protists) -> Time check reports fixative killed protists.
// Win: Job 1 (water, coverslip + check), Job 2 (fix, stain, dehydrate, seal, coverslip + check),
// Job 3 (water, coverslip, Observe alive, fix, stain, dehydrate, seal, coverslip + check).
const stack = async (g, steps) => {
  for (const id of steps) await g.tap(`[data-act="step"][data-val="${id}"]`);
};

export default async (g) => {
  // Wrong try: fixative kills live pond protists in Job 1.
  await stack(g, ['fix', 'coverslip']);
  await g.tap('[data-act="check"]');
  await g.sleep(750);
  g.wrongReply(await g.reply('.ssc-fb', 'fixative kills live protists in Job 1'));
  await g.shot('wrong');

  // Job 1: reset and build live water mount -> 1 h check.
  await g.tap('[data-act="reset"]');
  await stack(g, ['water', 'coverslip']);
  await g.tap('[data-act="check"]');
  await g.sleep(750);

  // Job 2: permanent chain -> 6 mo check.
  await g.tap('[data-act="job"][data-val="j2"]');
  await stack(g, ['fix', 'stain', 'dehydrate', 'seal', 'coverslip']);
  await g.tap('[data-act="check"]');
  await g.sleep(750);

  // Job 3: live water mount -> Observe alive (clears tray) -> fresh permanent chain -> 6 mo check.
  await g.tap('[data-act="job"][data-val="j3"]');
  await stack(g, ['water', 'coverslip']);
  await g.tap('[data-act="observe"]');
  await stack(g, ['fix', 'stain', 'dehydrate', 'seal', 'coverslip']);
  await g.tap('[data-act="check"]');
  await g.sleep(800);

  const s = await g.scene('(s) => s.checkObjective()');
  g.won(!!(s && s.ok));
};
