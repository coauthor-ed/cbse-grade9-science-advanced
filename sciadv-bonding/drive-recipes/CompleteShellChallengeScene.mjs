// L01 s07: Complete the Shell (H2, HF, F2).
// Wrong try: tap Pair lone dots on H2 (refused with chemistry feedback; leaves state clean).
// Win (14 clicks): H2 share -> check -> next; HF share + 3x pair-lone -> check -> next; F2 share + 3x pair-lone -> check.
const tapWait = async (g, sel, ms = 480) => {
  await g.tap(sel);
  await g.sleep(ms);
};

export default async (g) => {
  // Wrong try on H2: hydrogen has no non-bonding outer dots to pair.
  await tapWait(g, '[data-testid="pair-lone"]', 300);
  g.wrongReply(await g.reply('#cs-feedback', 'pair-lone on H2 has no lone dots'));
  await g.shot('wrong');

  // Round 1: H2
  await tapWait(g, '[data-testid="share-pair"]', 480);
  await tapWait(g, '[data-testid="check-molecule"]', 300);
  await tapWait(g, '[data-testid="check-molecule"]', 300);

  // Round 2: HF
  await tapWait(g, '[data-testid="share-pair"]', 480);
  for (let i = 0; i < 3; i++) await tapWait(g, '[data-testid="pair-lone"]', 480);
  await tapWait(g, '[data-testid="check-molecule"]', 300);
  await tapWait(g, '[data-testid="check-molecule"]', 300);

  // Round 3: F2
  await tapWait(g, '[data-testid="share-pair"]', 480);
  for (let i = 0; i < 3; i++) await tapWait(g, '[data-testid="pair-lone"]', 480);
  await tapWait(g, '[data-testid="check-molecule"]', 600);

  const s = await g.scene('(s) => s.checkObjective()');
  g.won(!!(s && s.ok));
};
