// L01 Arcade: Colour sort (9 biotechnology products -> Blue water, Green crops, Red medicine).
// Deliberately taps one wrong bin on the first falling card to verify the why-card, then sorts all remaining items correctly.
const INFO = `(s) => {
  const pl = s.play;
  const K = s.constructor;
  const hits = (s._hits || []).map((h) => ({ id: h.id, data: h.data, x: h.x, y: h.y, w: h.w, h: h.h }));
  return {
    phase: s.phase,
    cur: !!pl?.cur?.item,
    is: pl?.cur?.item?.is,
    fly: !!pl?.fly,
    hits,
    bins: pl?.bins?.map((b) => b.g.id),
    W: K.WIDTH,
    H: K.HEIGHT,
    won: s.run?.won,
    why: s.run?.why ? (s.run.why.why || s.run.why.title || '') : undefined,
  };
}`;

export default async (g) => {
  await g.scene('(s) => s.canvas.scrollIntoView({ block: "center" })');
  await g.sleep(400);
  const info = () => g.scene(INFO);
  let S = await info();
  const start = S.hits.find((h) => h.id === 'start');
  await g.tapScene(start ? start.x + start.w / 2 : S.W / 2, start ? start.y + start.h / 2 : S.H * 0.78);
  await g.sleep(900);

  let wrong = false;
  let shotWrong = false;
  const t0 = Date.now();
  while (Date.now() - t0 < 180000) {
    S = await info();
    if (S.phase === 'end') break;
    if (S.phase === 'why') {
      g.wrongReply(S.why);
      if (!shotWrong) {
        await g.shot('wrong');
        shotWrong = true;
      }
      await g.sleep(2200);
      S = await info();
      if (S.phase === 'why') await g.tapScene(S.W / 2, 260);
      await g.sleep(300);
      continue;
    }
    if (S.phase === 'play' && S.cur && !S.fly) {
      const want = [].concat(S.is);
      let i = S.bins.findIndex((b) => want.includes(b));
      if (!wrong) {
        i = S.bins.findIndex((b) => !want.includes(b));
        wrong = true;
      }
      const hb = S.hits.find((h) => h.id === 'bin' && h.data === i);
      if (hb) await g.tapScene(hb.x + hb.w / 2, hb.y + hb.h / 2);
      await g.sleep(550);
      continue;
    }
    await g.sleep(200);
  }
  await g.sleep(800);
  S = await info();
  g.won(S.phase === 'end' && S.won !== false);
};
