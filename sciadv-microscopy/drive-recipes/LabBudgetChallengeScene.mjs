// L05 s05: Lab budget challenge (5 jobs inside ₹73 lakh inclusive budget).
// Wrong try: try plain Light on Job 1 (transparent living protozoa) -> refused as faint ghost.
// Win: J1 Phase (₹2L), J2 Light (₹0.5L), J3 SEM (₹20L), J4 TEM (₹50L), J5 Light (₹0.5L) -> total ₹72.5L <= ₹73L.
const assign = async (g, jobId, instId) => {
  await g.tap(`[data-job="${jobId}"]`);
  await g.tap(`[data-inst="${instId}"]`);
};

export default async (g) => {
  // Wrong try: plain brightfield leaves clear living protozoa a faint ghost.
  await assign(g, 'j1', 'light');
  await g.sleep(250);
  g.wrongReply(await g.reply('[data-lb="fb"]', 'plain light refused for living clear protozoa'));
  await g.shot('wrong');

  // Win: cover all 5 jobs for ₹72.5 lakh (within ₹73 lakh budget).
  await assign(g, 'j1', 'phase');
  await assign(g, 'j2', 'light');
  await assign(g, 'j3', 'sem');
  await assign(g, 'j4', 'tem');
  await assign(g, 'j5', 'light');
  await g.sleep(450);

  await g.tap('[data-check="1"]');
  await g.sleep(500);

  const s = await g.scene('(s) => s.checkObjective()');
  g.won(!!(s && s.ok));
};
