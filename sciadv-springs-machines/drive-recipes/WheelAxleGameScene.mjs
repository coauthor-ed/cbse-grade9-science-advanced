// L01: winch yard. Round 1 (load 900, budget 120): defaults 12/4 fail first, then r 2 and R 15 (900x2 <= 120x15). Round 2 (2400, 150): r 2, R 32. Round 3: handle on the wide 24 cm drum.
const press = async (g, sel, n) => { for (let i = 0; i < n; i++) await g.tap(sel); };
export default async (g) => {
  await g.tap('.turn'); await g.sleep(1400);
  g.wrongReply(await g.reply('.say', 'default 12/4 over budget'));
  await g.shot('wrong');
  await g.tap('.again'); await g.sleep(300);
  await press(g, '.am', 2); await press(g, '.rp', 3);
  await g.tap('.turn'); await g.sleep(1500);
  await g.tap('.next'); await g.sleep(400);
  await press(g, '.am', 2); await press(g, '.rp', 20);
  await g.tap('.turn'); await g.sleep(1500);
  await g.tap('.next'); await g.sleep(400);
  await g.tap('.pick[data-p="wide"]');
  await g.tap('.turn'); await g.sleep(1500);
  const s = await g.scene('(s) => s.checkObjective()');
  g.won(!!(s && s.ok));
};
