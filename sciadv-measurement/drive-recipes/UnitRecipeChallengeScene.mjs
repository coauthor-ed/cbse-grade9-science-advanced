// L03: four cards built from base-unit blocks. Wrong try first: area as m over m (power 1 each);
// Try again clears it. Then area = m^2, speed = m / s, force = kg m / s^2, density = kg / m^3.
// A tray block stays chosen until another is tapped (tapping it again un-chooses it).
const T = (sym) => `[data-tray="${sym}"]`;
const ADD = (card, row) => `[data-add="${card}:${row}"]`;
const POW = (card, row, i) => `[data-pow="${card}:${row}:${i}"]`;
export default async (g) => {
  await g.tap(T('m'));
  await g.tap(ADD('area', 'num')); await g.tap(ADD('area', 'den'));
  await g.tap('[data-act="check"]'); await g.sleep(400);
  g.wrongReply(await g.reply('[data-card="area"] .ur-why', 'area as m over m'));
  await g.shot('wrong');
  await g.tap('[data-act="retry"]'); await g.sleep(300);
  // m is still chosen
  await g.tap(ADD('area', 'num')); await g.tap(POW('area', 'num', 0));
  await g.tap(ADD('speed', 'num'));
  await g.tap(ADD('force', 'num'));
  await g.tap(ADD('density', 'den')); await g.tap(POW('density', 'den', 0)); await g.tap(POW('density', 'den', 0));
  await g.tap(T('s'));
  await g.tap(ADD('speed', 'den'));
  await g.tap(ADD('force', 'den')); await g.tap(POW('force', 'den', 0));
  await g.tap(T('kg'));
  await g.tap(ADD('force', 'num'));
  await g.tap(ADD('density', 'num'));
  await g.shot('built');
  await g.tap('[data-act="check"]'); await g.sleep(700);
  await g.shot('won');
  const s = await g.scene('(s) => s.checkObjective && s.checkObjective()');
  g.won(!!(s && s.ok));
};
