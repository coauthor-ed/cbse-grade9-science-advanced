// L01 s10: JumpChallengeScene (4-rung hydrogen ladder, 1 - 1/n^2 gaps in R_e units).
// Wrong try: pick Line B (0.50 R_e) and try 2 -> 1 (gives 0.75 R_e, mismatch feedback).
// Win: Line A (0.75) -> 2 -> 1, Line C (0.1875) -> 4 -> 2, Line D (0.1389) -> 3 -> 2,
// Line B (0.50) -> Impossible, then Check if still shown.
const assignPair = async (g, lineId, fromN, toN) => {
  await g.tap(`.jgc-line-btn[data-line="${lineId}"]`);
  await g.tap(`.jgc-rung-btn[data-role="from"][data-n="${fromN}"]`);
  await g.tap(`.jgc-rung-btn[data-role="to"][data-n="${toN}"]`);
  await g.sleep(800);
};

export default async (g) => {
  // Wrong try: test 2 -> 1 (0.75 R_e) against Line B (0.50 R_e).
  await assignPair(g, 'B', 2, 1);
  g.wrongReply(await g.reply('#jgc-feedback', '2->1 gives 0.75 R_e, not 0.50 R_e'));
  await g.shot('wrong');

  // Solve the three real spectral lines and mark Line B impossible.
  await assignPair(g, 'A', 2, 1);
  await assignPair(g, 'C', 4, 2);
  await assignPair(g, 'D', 3, 2);
  await g.tap('.jgc-line-btn[data-line="B"]');
  await g.tap('#jgc-imp');
  await g.sleep(800);
  await g.tapIf('.gm-check');
  await g.sleep(300);

  const s = await g.scene('(s) => s.checkObjective()');
  g.won(!!(s && s.ok));
};
