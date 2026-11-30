// L02 s07: SeparateDyeChallengeScene (column chromatography: Y-green fastest, Blue medium, Red slowest).
// Wrong try: default Short packing + 1 pour -> Run -> bands overlap and mix in Flask 1.
// Win: Tall packing -> 2 pours -> Run (wait pause-1) -> Swap flask (wait pause-2) ->
// Swap flask (wait done) -> Check my answer.
const waitPhase = async (g, target, maxMs = 5000) => {
  const t0 = Date.now();
  while (Date.now() - t0 < maxMs) {
    const ph = await g.scene('(s) => s._phase');
    if (ph === target) break;
    await g.sleep(150);
  }
  await g.sleep(200);
};

export default async (g) => {
  // Wrong try: default Short packing + 1 pour mixes dyes in Flask 1.
  await g.tap('#sdc-run');
  await waitPhase(g, 'done');
  g.wrongReply(await g.reply('#sdc-feedback', 'short packing mixes bands in Flask 1'));
  await g.shot('wrong');

  // Win: Tall packing + 2 solvent pours, swapping flasks after each band.
  await g.tap('[data-pack="tall"]');
  await g.tap('[data-pours="2"]');
  await g.tap('#sdc-run');
  await waitPhase(g, 'pause-1');
  await g.tap('#sdc-swap');
  await waitPhase(g, 'pause-2');
  await g.tap('#sdc-swap');
  await waitPhase(g, 'done');

  await g.tap('.gm-check');
  await g.sleep(400);

  const s = await g.scene('(s) => s.checkObjective()');
  g.won(!!(s && s.ok));
};
