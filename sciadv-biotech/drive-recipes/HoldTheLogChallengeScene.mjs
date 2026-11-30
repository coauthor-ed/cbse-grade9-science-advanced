// L06 Mini-game: Hold the Log (continuous culture in 25-75% Log band for 24 h).
// Wrong try: default unbalanced 3.5 L/h feed & 0.5 L/h harvest crowds into Stationary (>75%).
// Win: Reset, set Feed = 5.5 L/h and Harvest = 4.5 L/h, press Run -> holds Log band all 24.0 h.
const setRange = async (g, sel, want, min, step) => {
  await g.scene(`(s) => { const e = s.root.querySelector(${JSON.stringify(sel)}); e.scrollIntoView({ block: "center" }); e.focus(); }`);
  await g.sleep(250);
  await g.page.keyboard.press('Home');
  for (let i = 0; i < Math.round((want - min) / step); i++) await g.page.keyboard.press('ArrowRight');
  await g.sleep(150);
  return g.scene(`(s) => Number(s.root.querySelector(${JSON.stringify(sel)}).value) === ${want}`);
};

const waitDone = async (g, maxMs = 25000) => {
  const t0 = Date.now();
  while (Date.now() - t0 < maxMs) {
    const st = await g.scene('(s) => s.testState()');
    if (st && st.playState === 'done') return st;
    await g.sleep(300);
  }
  return null;
};

export default async (g) => {
  await g.tap('#hl-run');
  await waitDone(g);
  await g.sleep(250);
  g.wrongReply(await g.reply('#hl-status', 'unbalanced 3.5/0.5 crowds into Stationary'));
  await g.shot('wrong');

  await g.tap('#hl-reset');
  await g.sleep(250);
  await setRange(g, '#hl-feed', 5.5, 0, 0.5);
  await setRange(g, '#hl-harvest', 4.5, 0, 0.5);
  await g.tap('#hl-run');
  await waitDone(g);
  await g.sleep(300);

  const s = await g.scene('(s) => s.checkObjective()');
  g.won(!!(s && s.ok));
};
