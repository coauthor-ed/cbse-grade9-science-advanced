// L01: three reports to three sticks. First try swaps reports 1 and 2 (wrong), Check, Try again, then the right set.
const put = async (g, card, row) => { await g.tap(`[data-card="${card}"]`); await g.tap(`[data-row="${row}"]`); };
export default async (g) => {
  await put(g, 'r1', 2); await put(g, 'r2', 1); await put(g, 'r3', 3);
  await g.check('wrong'); await g.sleep(500);
  g.wrongReply(await g.reply('[data-msg]', 'swapped reports 1 and 2'));
  await g.shot('wrong');
  await g.tap('[data-again]'); await g.sleep(300);
  await put(g, 'r1', 1); await put(g, 'r2', 2); // report 3 was right and stays on stick 3
  const r = await g.check('win'); await g.sleep(600);
  g.won(!!(r && r.solved));
};
