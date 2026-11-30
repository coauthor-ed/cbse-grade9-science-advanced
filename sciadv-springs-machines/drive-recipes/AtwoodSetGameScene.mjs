// L02: lift chain. Round 1 (ratings 60/45/25, a 0): wrong try 1-2-3 (middle thread red), then 2-3-1. Round 2 (a must be 2): clear, 3-1-2, a 2 (four + taps of 0.5). Round 3: 3-1-2 only.
const bob = async (g, order) => { for (const m of order) await g.tap(`.bob[data-m="${m}"]`); };
export default async (g) => {
  await bob(g, [1, 2, 3]);
  await g.tap('.lift'); await g.sleep(2000);
  g.wrongReply(await g.reply('.say', 'order 1-2-3 snaps a thread'));
  await g.shot('wrong');
  await g.tap('.again'); await g.sleep(300);
  await g.tapIf('.clear'); await bob(g, [2, 3, 1]);
  await g.tap('.lift'); await g.sleep(2000);
  await g.tap('.next'); await g.sleep(400);
  await g.tapIf('.clear'); await bob(g, [3, 1, 2]);
  for (let i = 0; i < 4; i++) await g.tap('.ap');
  await g.tap('.lift'); await g.sleep(2000);
  await g.tap('.next'); await g.sleep(400);
  await g.tapIf('.clear'); await bob(g, [3, 1, 2]);
  await g.tap('.lift'); await g.sleep(2000);
  const s = await g.scene('(s) => s.checkObjective()');
  g.won(!!(s && s.ok));
};
