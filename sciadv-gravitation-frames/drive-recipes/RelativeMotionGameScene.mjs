// L01 s07: Frame Detective (3 rounds, SELF_CHECKING DomSimulation).
// Wrong try: R1 Check at default (Road, 0 m/s) -> mismatch status.
// Win keys: R1 Bus + 3 m/s; R2 Ball + 3 m/s; R3 Road + 0 m/s.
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

export default async (g) => {
  // Round 1 wrong try: Road at 0 m/s does not match reports
  await g.tap('[data-check]');
  await g.sleep(300);
  g.wrongReply(await g.reply('[data-status]', 'R1 wrong: road at 0 m/s'));
  await g.shot('wrong');

  // Round 1 win: Bus at 3 m/s
  await g.tap('[data-watcher="bus"]');
  await setRange(g, '#rf-speed-range', 3);
  await g.tap('[data-check]');
  await g.sleep(300);
  await g.tap('[data-next]');
  await g.sleep(350);

  // Round 2 win: Ball at 3 m/s
  await g.tap('[data-watcher="ball"]');
  await setRange(g, '#rf-speed-range', 3);
  await g.tap('[data-check]');
  await g.sleep(300);
  await g.tap('[data-next]');
  await g.sleep(350);

  // Round 3 win: Road at 0 m/s (next button stays disabled once all 3 clear)
  await g.tap('[data-watcher="road"]');
  await setRange(g, '#rf-speed-range', 0);
  await g.tap('[data-check]');
  await g.sleep(500);

  const s = await g.scene('(s) => s.checkObjective()');
  g.won(!!(s && s.ok));
};
