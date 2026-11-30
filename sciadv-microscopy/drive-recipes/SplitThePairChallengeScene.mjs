// L01 s05: Split the pair (6 specimen cards, least lens power to reach eye limit: 100 µm at 25 cm, 200 µm at 50 cm).
// Keys: Pond fleck 50 µm @ 25 cm -> 2×; Cork 25 µm @ 25 cm -> 4×; Blood 10 µm @ 25 cm -> 10×;
// Bacterium 2 µm @ 25 cm -> 50×; Cork 25 µm @ 50 cm -> 8×; Bacterium 1 µm @ 50 cm -> 200×.
// Wrong try: pick 20× (over-powered) on card 1 with cards 2-6 right, then Check -> card 1 flagged.
const pick = async (g, key, power) => {
  await g.tap(`[data-card="${key}"]`);
  await g.tap(`[data-power="${power}"]`);
};

export default async (g) => {
  await pick(g, 'fleck-25', 20);
  await pick(g, 'cork-25', 4);
  await pick(g, 'blood-25', 10);
  await pick(g, 'bact-25', 50);
  await pick(g, 'cork-50', 8);
  await pick(g, 'bact-50', 200);
  await g.tap('[data-check="1"]');
  await g.sleep(500);
  g.wrongReply(await g.reply('[data-stp="fb"]', 'over-powered 20x on card 1 flagged on Check'));
  await g.shot('wrong');

  await pick(g, 'fleck-25', 2);
  await g.tap('[data-check="1"]');
  await g.sleep(500);

  const s = await g.scene('(s) => s.checkObjective()');
  g.won(!!(s && s.ok));
};
