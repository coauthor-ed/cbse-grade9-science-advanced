// L04: three balances A/B/C. Stamp 1, 2, 3 N on each, hang ?, type the load. A and C hold 1.5 N, B 2.5 N. First try: A typed as 3 (too high).
const mark = async (g) => { for (const w of [1, 2, 3]) { await g.tap(`.hg[data-w="${w}"]`); await g.sleep(800); await g.tap('.stamp'); } };
const weigh = async (g, v) => { await g.tap('.hgu'); await g.sleep(800); await g.fill('.num', 0, v); await g.tap('.chk'); await g.sleep(500); };
export default async (g) => {
  await g.tap('.pk[data-i="0"]'); await mark(g);
  await weigh(g, '3');
  g.wrongReply(await g.reply('.say', 'A typed as 3 N'));
  await g.shot('wrong');
  await g.tap('.again'); await g.sleep(300);
  await g.fill('.num', 0, '1.5'); await g.tap('.chk'); await g.sleep(500);
  await g.tap('.pk[data-i="1"]'); await mark(g); await weigh(g, '2.5');
  await g.tap('.pk[data-i="2"]'); await mark(g); await weigh(g, '1.5');
  const s = await g.scene('(s) => s.checkObjective()');
  g.won(!!(s && s.ok));
};
