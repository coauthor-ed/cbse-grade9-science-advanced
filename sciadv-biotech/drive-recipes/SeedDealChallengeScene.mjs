// L07 Mini-game: Seed Deal negotiation (Farmer <= 1000, Company >= 500, Community >= 100).
// Wrong try: initial unbalanced deal (750 price, 350 royalty, 0 share, saving OFF) fails Farmer & Community.
// Win: Seed price 500, Royalty 350, Community share 100, Seed saving ON -> Farmer 600, Company 500, Community 100.
const setRange = async (g, sel, want, min, step) => {
  await g.scene(`(s) => { const e = s.root.querySelector(${JSON.stringify(sel)}); e.scrollIntoView({ block: "center" }); e.focus(); }`);
  await g.sleep(250);
  await g.page.keyboard.press('Home');
  for (let i = 0; i < Math.round((want - min) / step); i++) await g.page.keyboard.press('ArrowRight');
  await g.sleep(150);
  return g.scene(`(s) => Number(s.root.querySelector(${JSON.stringify(sel)}).value) === ${want}`);
};

export default async (g) => {
  await g.tap('#sd-check');
  await g.sleep(300);
  g.wrongReply(await g.reply('#sd-status', 'initial unbalanced deal rejected'));
  await g.shot('wrong');

  await setRange(g, '#sd-price', 500, 200, 50);
  await setRange(g, '#sd-royalty', 350, 0, 50);
  await setRange(g, '#sd-share', 100, 0, 50);
  await g.tap('[data-sd-save="on"]');
  await g.tap('#sd-check');
  await g.sleep(400);

  const s = await g.scene('(s) => s.checkObjective()');
  g.won(!!(s && s.ok));
};
