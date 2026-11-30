// L06 s06: Land Them Together (3 rounds, SELF_CHECKING DomSimulation, gap <= 0.05 s).
// Guards against disabled #dt-drop / locked sliders while falling or during 550 ms auto-advance.
// Wrong try: R1 drop at default 100% area, 100% air -> Gap: 0.38 s.
// Win keys: R1 area=5% (air locked 100%); R2 air=0% (area locked 100%); R3 area=5%, air=0%.
const setRange = async (g, sel, val) => {
  await g.scene(`(s, a) => {
    const e = s.root?.querySelector(a.sel);
    if (!e || e.disabled) return;
    e.scrollIntoView({ block: 'center', inline: 'nearest' });
    e.focus();
    e.value = String(a.val);
    e.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    e.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
  }`, { sel, val });
  await g.sleep(150);
};

const waitIdle = async (g, wantRound = null, ms = 6000) => {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    const st = await g.scene('(s) => ({ busy: !!s.busy(), round: s._round })');
    if (st && !st.busy && (wantRound == null || st.round === wantRound)) return;
    await g.sleep(150);
  }
};

export default async (g) => {
  // Round 1 wrong try: default 100% area in 100% air gives 0.38 s gap
  await waitIdle(g, 0);
  await g.tap('#dt-drop');
  await waitIdle(g, 0);
  g.wrongReply(await g.reply('#dt-verdict', 'R1 wrong: full sheet in full air'));
  await g.shot('wrong');

  // Round 1 win: shrink sheet area to 5% (gap 0.02 s <= 0.05 s), then auto-advances to R2
  await setRange(g, '#dt-area', 5);
  await g.tap('#dt-drop');
  await waitIdle(g, 1);

  // Round 2 win: pump air to 0% (area locked 100%, gap 0.00 s), then auto-advances to R3
  await setRange(g, '#dt-air', 0);
  await g.tap('#dt-drop');
  await waitIdle(g, 2);

  // Round 3 win: area 5% and air 0% (gap 0.00 s) -> triggers requestCheck
  await setRange(g, '#dt-area', 5);
  await setRange(g, '#dt-air', 0);
  await g.tap('#dt-drop');
  await waitIdle(g, 2);
  await g.sleep(300);

  const s = await g.scene('(s) => s.checkObjective()');
  g.won(!!(s && s.ok));
};
