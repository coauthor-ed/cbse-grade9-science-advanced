// L06 Arcade: Fermenter Part Match (8 Fig 10.9 parts matched to their jobs across 12 rounds, bubbles skin).
// Deliberately pops one wrong bubble after 2 hits to verify the why-card, then completes all remaining rounds.
const INFO = `(s) => {
  const D = window.__dm;
  const r = D.rect(s.canvas);
  const C = s.constructor;
  const pl = s.play;
  const live = (pl?.shots || []).filter((q) => !q.leaving).map((q) => {
    const a = s._pos(q);
    return { right: q.right, x: a.x, y: a.y };
  });
  const st = (s._hits || []).find((x) => x.id === 'start' || x.id === 'play');
  return {
    phase: s.phase,
    r,
    W: C.WIDTH,
    H: C.HEIGHT,
    start: st && { x: st.x + st.w / 2, y: st.y + st.h / 2 },
    prompt: pl?.cur?.pair?.prompt,
    live,
    run: s.run && {
      won: s.run.won,
      lives: s.run.lives,
      why: s.run.why && (s.run.why.why || s.run.why.title || ''),
    },
  };
}`;

export default async (g) => {
  await g.scene('(s) => s.canvas.scrollIntoView({ block: "center" })');
  await g.sleep(400);
  const info = () => g.scene(INFO);
  let i = await info();
  await g.tapScene(i.start?.x ?? i.W / 2, i.start?.y ?? i.H * 0.78);
  await g.sleep(600);

  let wrong = false;
  let shotWrong = false;
  let right = 0;
  const t0 = Date.now();
  while (Date.now() - t0 < 180000) {
    i = await info();
    if (i.phase === 'end') break;
    if (i.phase === 'why') {
      if (i.run?.why !== undefined) g.wrongReply(i.run.why);
      if (!shotWrong) {
        await g.shot('wrong');
        shotWrong = true;
      }
      await g.sleep(1500);
      await g.tapScene(i.W / 2, i.H / 2);
      await g.sleep(350);
      continue;
    }
    if (i.phase === 'play' && i.prompt) {
      const on = i.live.filter((q) => q.x > 90 && q.x < i.W - 90);
      if (right >= 2 && !wrong) {
        const b = on.find((q) => !q.right);
        if (b) {
          await g.tapScene(b.x, b.y);
          wrong = true;
          await g.sleep(300);
          continue;
        }
      }
      const q = on.find((x) => x.right);
      if (q) {
        await g.tapScene(q.x - 10, q.y);
        await g.sleep(350);
        const a = await info();
        if (a.prompt !== i.prompt || a.phase !== 'play') right += 1;
      }
    }
    await g.sleep(120);
  }
  await g.sleep(800);
  i = await info();
  await g.reply('canvas', 'arcade end');
  g.won(i.phase === 'end' && i.run?.won !== false);
};
