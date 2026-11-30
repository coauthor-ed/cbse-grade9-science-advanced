// L02 s07: Arrow Builder (3 rounds, SELF_CHECKING DomSimulation; portrait uses 2-tab leg switcher).
// Wrong try: R1 3 km E + 3 km E -> 6.0 km east (misses 5 km, 53 deg N of E).
// Win keys: R1 3 E + 4 N; R2 3 E + 3 W; R3 6 E + 4 E.
const setRange = async (g, sel, val) => {
  await g.scene(`(s, a) => {
    const e = s.root?.querySelector(a.sel);
    if (!e) return;
    e.scrollIntoView({ block: 'center', inline: 'nearest' });
    e.focus();
    e.value = String(a.val);
    e.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    e.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
  }`, { sel, val });
  await g.sleep(180);
};

const setLeg = async (g, key, dir, len) => {
  await g.tapIf(`[data-ltab="${key}"]`);
  await g.tap(`[data-dir-btn="${key}:${dir}"]`);
  if (len != null) await setRange(g, `#rg-len-${key}`, len);
};

export default async (g) => {
  // Round 1 wrong try: 3 km E + 3 km E -> 6.0 km east (target is 3 E + 4 N)
  await setLeg(g, 'a', 'E', null);
  await setLeg(g, 'b', 'E', null);
  await g.sleep(450);
  g.wrongReply(await g.reply('#rg-readout', 'R1 wrong: 3 E + 3 E = 6.0 km east'));
  await g.shot('wrong');

  // Round 1 win: keep Leg A = 3 km E, set Leg B = 4 km N
  await setLeg(g, 'b', 'N', 4);
  await g.sleep(450);
  await g.tap('[data-action="next"]');
  await g.sleep(300);

  // Round 2 win: target (0, 0) -> 3 km E + 3 km W
  await setLeg(g, 'a', 'E', null);
  await setLeg(g, 'b', 'W', null);
  await g.sleep(450);
  await g.tap('[data-action="next"]');
  await g.sleep(300);

  // Round 3 win: target (10, 0) -> 6 km E + 4 km E (auto-calls requestCheck; next stays disabled)
  await setLeg(g, 'a', 'E', 6);
  await setLeg(g, 'b', 'E', 4);
  await g.sleep(600);

  const s = await g.scene('(s) => s.checkObjective()');
  g.won(!!(s && s.ok));
};
