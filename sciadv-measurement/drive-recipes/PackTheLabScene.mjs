// L02: round 1 CGS (wrong try first: pound weight in mass), round 2 FPS, round 3 send back the odd instrument (foot rule).
const I = (id) => `[data-item="${id}"]`;
const S = (id) => `[data-slot="${id}"]`;
const pack = async (g, len, mass, time) => {
  await g.tap(I(len)); await g.tap(S('length'));
  await g.tap(I(mass)); await g.tap(S('mass'));
  await g.tap(I(time)); await g.tap(S('time'));
};
export default async (g) => {
  await pack(g, 'cm-ruler', 'lb-weight', 'stopwatch');
  await g.tap('[data-act="check"]'); await g.sleep(400);
  g.wrongReply(await g.reply('[data-sub]', 'cm ruler + pound weight'));
  await g.shot('wrong');
  await g.tap('[data-act="again"]'); await g.sleep(300);
  await pack(g, 'cm-ruler', 'g-weights', 'stopwatch');
  await g.tap('[data-act="check"]'); await g.sleep(400);
  await g.tap('[data-act="next"]'); await g.sleep(300);
  await pack(g, 'ft-rule', 'lb-weight', 'stopwatch');
  await g.tap('[data-act="check"]'); await g.sleep(400);
  await g.tap('[data-act="next"]'); await g.sleep(300);
  await g.tap(I('ft-rule')); await g.tap(S('back')); await g.sleep(700);
  const s = await g.scene('(s) => s.checkObjective && s.checkObjective()');
  g.won(!!(s && s.ok));
};
