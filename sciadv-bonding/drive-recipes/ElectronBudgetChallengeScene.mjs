// L02 s06: Electron Budget Challenge (BF3 = 24 e, SF6 = 48 e, NO = 11 e).
// Wrong try: place a lone pair on B in BF3 and check -> rejected with chemistry feedback -> Undo.
// Win (26 clicks): BF3 (3x add-bond, 3x add-f-lone, check, next), SF6 (6x add-bond, 3x add-f-lone, check, next),
// NO (2x add-bond, 2x add-o-lone, 1x add-n-lone, 1x add-n-dot, check).
const tapWait = async (g, sel, ms = 560) => {
  await g.tap(sel);
  await g.sleep(ms);
};
const repeat = async (g, sel, n, ms = 560) => {
  for (let i = 0; i < n; i++) await tapWait(g, sel, ms);
};

export default async (g) => {
  // Wrong try on BF3: placing a lone pair on central B fails validation.
  await tapWait(g, '[data-testid="add-center-lone"]', 560);
  await tapWait(g, '[data-testid="check-molecule"]', 300);
  g.wrongReply(await g.reply('#mb-feedback', 'center lone pair on B rejected'));
  await g.shot('wrong');
  await tapWait(g, '[data-testid="undo"]', 380);

  // Round 1: BF3 (24 e)
  await repeat(g, '[data-testid="add-bond"]', 3);
  await repeat(g, '[data-testid="add-f-lone"]', 3);
  await tapWait(g, '[data-testid="check-molecule"]', 300);
  await tapWait(g, '[data-testid="check-molecule"]', 300);

  // Round 2: SF6 (48 e)
  await repeat(g, '[data-testid="add-bond"]', 6);
  await repeat(g, '[data-testid="add-f-lone"]', 3);
  await tapWait(g, '[data-testid="check-molecule"]', 300);
  await tapWait(g, '[data-testid="check-molecule"]', 300);

  // Round 3: NO (11 e)
  await repeat(g, '[data-testid="add-bond"]', 2);
  await repeat(g, '[data-testid="add-o-lone"]', 2);
  await tapWait(g, '[data-testid="add-n-lone"]', 560);
  await tapWait(g, '[data-testid="add-n-dot"]', 560);
  await tapWait(g, '[data-testid="check-molecule"]', 600);

  const s = await g.scene('(s) => s.checkObjective()');
  g.won(!!(s && s.ok));
};
