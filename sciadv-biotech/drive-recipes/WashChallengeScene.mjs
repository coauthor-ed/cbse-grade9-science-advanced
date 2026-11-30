// L03 Mini-game: Wash Challenge (Egg = Protease, Collar = Amylase, Grease = Lipase, temp 30-45 C).
// Wrong try: matched enzymes at default cold 20 C (too cool). Win: raise shared water temp to 40 C (4 steps of 5 C).
const setRange = async (g, sel, want, min, step) => {
  await g.scene(`(s) => { const e = s.root.querySelector(${JSON.stringify(sel)}); e.scrollIntoView({ block: "center" }); e.focus(); }`);
  await g.sleep(250);
  await g.page.keyboard.press('Home');
  for (let i = 0; i < Math.round((want - min) / step); i++) await g.page.keyboard.press('ArrowRight');
  await g.sleep(150);
  return g.scene(`(s) => Number(s.root.querySelector(${JSON.stringify(sel)}).value) === ${want}`);
};

const waitDone = async (g, maxMs = 10000) => {
  const t0 = Date.now();
  while (Date.now() - t0 < maxMs) {
    const st = await g.scene('(s) => s.testState()');
    if (st && st.washState === 'done') return st;
    await g.sleep(200);
  }
  return null;
};

export default async (g) => {
  await g.tap('[data-wc-chip="protease"]');
  await g.tap('[data-wc-slot="egg"]');
  await g.tap('[data-wc-chip="amylase"]');
  await g.tap('[data-wc-slot="starch"]');
  await g.tap('[data-wc-chip="lipase"]');
  await g.tap('[data-wc-slot="grease"]');

  await g.tap('[data-wc="start"]');
  await waitDone(g);
  await g.sleep(250);
  g.wrongReply(await g.reply('[data-wc="status"]', 'cold 20 C wash fails'));
  await g.shot('wrong');

  await setRange(g, '#wc-temp-input', 40, 20, 5);
  await g.tap('[data-wc="start"]');
  await waitDone(g);
  await g.sleep(300);

  const s = await g.scene('(s) => s.checkObjective()');
  g.won(!!(s && s.ok));
};
