// L05: zones 0.5 / 1.8 / 3.2 J (U = k x^2 / 2). Pairs: 100 N/m and 10 cm; 160 and 15; 160 and 20. First try: 100/10 (0.5 J) aimed at zone B, short.
// Sliders by keyboard: focus the range, Home, then ArrowRight steps (k step 5 from 20, x step 0.5 from 2).
const setRange = async (g, id, want, min, step) => {
  await g.scene(`(s) => { const e = s.root.querySelector("#${id}"); e.scrollIntoView({ block: "center" }); e.focus(); }`);
  await g.sleep(300);
  await g.page.keyboard.press('Home');
  for (let i = 0; i < Math.round((want - min) / step); i++) await g.page.keyboard.press('ArrowRight');
  await g.sleep(150);
  const v = await g.scene(`(s) => Number(s.root.querySelector("#${id}").value)`);
  return v === want;
};
const shoot = async (g, zone, k, x) => {
  await g.tap(`.zone[data-z="${zone}"]`);
  await setRange(g, 'k', k, 20, 5); await setRange(g, 'x', x, 2, 0.5);
  await g.tap('.go'); await g.sleep(1700);
};
export default async (g) => {
  await g.tap('.zone[data-z="1"]');
  await g.tap('.go'); await g.sleep(1700);
  g.wrongReply(await g.reply('.say', '0.5 J aimed at 1.8 J zone'));
  await g.shot('wrong');
  await g.tap('.again'); await g.sleep(300);
  await shoot(g, 1, 160, 15);
  await shoot(g, 2, 160, 20);
  await shoot(g, 0, 100, 10);
  const s = await g.scene('(s) => s.checkObjective()');
  g.won(!!(s && s.ok));
};
