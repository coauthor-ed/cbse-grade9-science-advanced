// L01 Mini-game: Control budget (budget 5). Wrong try: Steer (1) on all three jobs (cotton gets eaten).
// Winning plan: Curd = Steer (1), Bread dough = Steer (1), Cotton = Move gene (3) -> total 5 / 5.
export default async (g) => {
  await g.tap('#cdg-pick-curd-steer');
  await g.tap('#cdg-pick-dough-steer');
  await g.tap('#cdg-pick-cotton-steer');
  await g.tap('#cdg-test');
  await g.sleep(900);
  g.wrongReply(await g.reply('#cdg-status', 'cotton with Steer fails'));
  await g.shot('wrong');

  await g.tap('#cdg-reset');
  await g.sleep(250);
  await g.tap('#cdg-pick-curd-steer');
  await g.tap('#cdg-pick-dough-steer');
  await g.tap('#cdg-pick-cotton-gene');
  await g.tap('#cdg-test');
  await g.sleep(900);

  const s = await g.scene('(s) => s.checkObjective()');
  g.won(!!(s && s.ok));
};
