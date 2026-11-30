// L03: three hills. Wrong try: hill A zigzag + rough (slowest). Best per hill from the lengths: A straight, B dip, C straight, all smooth.
const run = async (g, hill, route, surf) => {
  await g.tap(`.hill[data-h="${hill}"]`);
  await g.tap(`.route[data-r="${route}"]`); await g.tap(`.surf[data-s="${surf}"]`);
  await g.tap('.go'); await g.sleep(4500);
};
export default async (g) => {
  await run(g, 0, 'zigzag', 'rough');
  g.wrongReply(await g.reply('.say', 'zigzag on rough is slower'));
  await g.shot('wrong');
  await g.tapIf('.again'); await g.sleep(300);
  await run(g, 0, 'straight', 'smooth');
  await run(g, 1, 'dip', 'smooth');
  await run(g, 2, 'straight', 'smooth');
  const s = await g.scene('(s) => s.checkObjective()');
  g.won(!!(s && s.ok));
};
