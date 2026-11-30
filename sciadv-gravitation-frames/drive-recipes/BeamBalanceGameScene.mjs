// L08 s07: Level the Beam (3 rounds, SimScene canvas tap-tap in R1 + host sliders in R2 & R3).
// Wrong try: R1 hang 100 N at right 0.5 m (50 vs 300 N m) -> host Check replies before winning.
// Win keys: R1 hang 300 N at 1.0 m (300 N m); R2 angle=30 deg (600*sin30=300); R3 wfind=1200 N (1200*0.5=600).
const scrollCanvas = async (g) => {
  await g.scene('(s) => s.canvas?.scrollIntoView({ block: "center" })');
  await g.sleep(350);
};

const tapSlot = async (g, dPx) => {
  const pt = await g.scene('(s, d) => s._slotCenter(d)', dPx);
  await g.tapScene(pt.x, pt.y);
};

const setHostSlider = async (g, id, val) => {
  for (let i = 0; i < 30; i++) {
    const ok = await g.page.evaluate(([cid, v]) => {
      const s = window.__dm.scene();
      if (s?.isControlHidden?.(cid)) return false;
      const span = window.__dm.deep(`#qsim-val-${cid}`)[0];
      if (!span) {
        // mini-game-v1 does not bind scene.requestUiUpdate; nudge host render after round advance.
        window.__dm.deep('mini-game-v1')[0]?.requestUpdate?.();
        return false;
      }
      const e = span.parentElement?.querySelector('input[type="range"]');
      if (!e || e.getBoundingClientRect().width === 0) return false;
      e.scrollIntoView({ block: 'center', inline: 'nearest' });
      e.focus();
      e.value = String(v);
      e.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
      e.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
      return Number(s?.getControlValue?.(cid)) === Number(v);
    }, [id, val]);
    if (ok) break;
    await g.sleep(150);
  }
  await g.sleep(250);
};

const waitRound = async (g, wantRound, ms = 6000) => {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    const st = await g.scene('(s) => ({ round: s._round, adv: !!s._advancing })');
    if (st && st.round === wantRound && !st.adv) return;
    await g.sleep(150);
  }
};

const waitSolved = async (g, ms = 5000) => {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    const st = await g.scene('(s) => ({ ok: !!s.checkObjective()?.ok, adv: !!s._advancing })');
    if (st && st.ok && !st.adv) return;
    await g.sleep(150);
  }
};

export default async (g) => {
  // Round 1 wrong try: pick 100 N from tray (154, 356), place on right 0.5 m slot (d=68) -> 50 vs 300 N m
  await scrollCanvas(g);
  await g.tapScene(154, 356);
  await g.sleep(250);
  await tapSlot(g, 68);
  await g.sleep(450);
  const w = await g.check('wrong: 100 N at 0.5 m gives 50 N m vs 300 N m');
  g.wrongReply(w.verdict || 'Left 300.0 N m vs Right 50.0 N m');
  await g.shot('wrong');

  // Round 1 win: pick 300 N from tray (402, 356), place on right 1.0 m slot (d=136) -> 300 N m
  await scrollCanvas(g);
  await g.tapScene(402, 356);
  await g.sleep(250);
  await tapSlot(g, 136);
  await waitRound(g, 2);

  // Round 2 win: set Rope angle = 30 deg -> 600 * sin(30) = 300 N m
  await setHostSlider(g, 'angle', 30);
  await waitRound(g, 3);

  // Round 3 win: set Pull force = 1200 N at fixed 30 deg -> 600 N m (calls requestCheck; settles after 1.1 s)
  await setHostSlider(g, 'wfind', 1200);
  await waitSolved(g);

  await g.check('win');
  const s = await g.scene('(s) => s.checkObjective()');
  g.won(!!(s && s.ok));
};
