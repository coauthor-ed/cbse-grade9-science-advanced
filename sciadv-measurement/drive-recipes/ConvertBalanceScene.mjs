// L04: four beams, type each converted value then Check. First try has a wrong value on beam 0 (3.5 km as 350).
const ANS = ['3500', '5400', '250', '20000'];
export default async (g) => {
  await g.fill('input[data-entry]', 0, '350');
  await g.fill('input[data-entry]', 1, ANS[1]);
  await g.fill('input[data-entry]', 2, ANS[2]);
  await g.fill('input[data-entry]', 3, ANS[3]);
  await g.tap('button[data-act="check"]'); await g.sleep(900);
  g.wrongReply(await g.reply('[data-beam="0"] .msg', '3.5 km typed as 350'));
  await g.shot('wrong');
  await g.tap('button[data-act="again"][data-beam="0"]'); await g.sleep(300);
  await g.fill('input[data-entry]', 0, ANS[0]);
  await g.tap('button[data-act="check"]'); await g.sleep(900);
  const s = await g.scene('(s) => s.checkObjective()');
  g.won(!!(s && s.ok));
};
