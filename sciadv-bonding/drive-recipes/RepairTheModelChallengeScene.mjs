// L03 s09: Repair the Metal Model (Electrons, Ions, Bond -> Bulb, Heat, Hammer, Wire).
// Wrong try: Free sea + Loose + Directional -> Run tests (2/4 pass; liquid-mercury diagnostic).
// Win: Fixed lattice + Non-directional -> Run tests (4/4 pass after 650ms sweep).
export default async (g) => {
  // Wrong try: Free sea with Loose ions passes Bulb & Heat but fails Hammer & Wire.
  await g.tap('[data-testid="e-sea"]');
  await g.tap('[data-testid="run-tests"]');
  await g.sleep(850);
  g.wrongReply(await g.reply('#rm-diag', 'free sea + loose ions conducts like liquid mercury'));
  await g.shot('wrong');

  // Win: switch Ions to Fixed lattice and Bond to Non-directional, then Run tests.
  await g.tap('[data-testid="i-lattice"]');
  await g.tap('[data-testid="b-nondir"]');
  await g.tap('[data-testid="run-tests"]');
  await g.sleep(850);

  const s = await g.scene('(s) => s.checkObjective()');
  g.won(!!(s && s.ok));
};
