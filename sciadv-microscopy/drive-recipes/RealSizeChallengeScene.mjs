// L02 s05: Real size challenge (FN = 16 mm, fieldMm = 160 / M, 3 rounds / 4 graded reports within 5%).
// Wrong try: check Round 1 while still at 100× (not 300×) -> rejected with total-magnification hint.
// Win: R1 300× (10× × 30×) -> 10 µm; R2 100× (10× × 10×) -> 200 µm & 400× (10× × 40×) -> 200 µm; R3 locked 300× -> 0.5 µm.
export default async (g) => {
  // Wrong try: submit 10 µm in Round 1 before building 300× (starts at 100×).
  await g.fill('[data-field="rsize"]', 0, '10');
  await g.tap('[data-act="check"]');
  await g.sleep(300);
  g.wrongReply(await g.reply('.rsz-fb', '100x rejected in Round 1 before building 300x'));
  await g.shot('wrong');

  // Round 1: build 300× (10× × 30×), report 10 µm.
  await g.tap('[data-act="obj"][data-val="30"]');
  await g.fill('[data-field="rsize"]', 0, '10');
  await g.tap('[data-act="check"]');
  await g.sleep(300);

  // Round 2: 100× (10× × 10×, 8 cells across 1.6 mm -> 200 µm), then 400× (10× × 40×, 2 cells across 0.4 mm -> 200 µm).
  await g.tap('[data-act="round"][data-val="r2"]');
  await g.tap('[data-act="obj"][data-val="10"]');
  await g.sleep(500);
  await g.fill('[data-field="rsize"]', 0, '200');
  await g.tap('[data-act="check"]');
  await g.sleep(300);

  await g.tap('[data-act="obj"][data-val="40"]');
  await g.sleep(500);
  await g.fill('[data-field="rsize"]', 0, '200');
  await g.tap('[data-act="check"]');
  await g.sleep(300);

  // Round 3: locked 5× × 60× = 300×, 3 × 0.05 mm scale bar -> 0.5 µm.
  await g.tap('[data-act="round"][data-val="r3"]');
  await g.fill('[data-field="rsize"]', 0, '0.5');
  await g.tap('[data-act="check"]');
  await g.sleep(500);

  const s = await g.scene('(s) => s.checkObjective()');
  g.won(!!(s && s.ok));
};
