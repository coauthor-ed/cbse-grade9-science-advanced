// L05 s08: Orbit Launch (SimScene with host CONTROLS: height, speed, Launch, Reset).
// Wrong try: launch at default h=6400 km, v=3.2 km/s -> falls back to Earth (~0.55 s).
// Win: set speed=5.6 km/s at h=6400 km (v_circ=5.58 km/s) and Launch -> closes full orbit (~3.05 s).
const setHostSlider = async (g, id, val) => {
  await g.page.evaluate(([cid, v]) => {
    const span = window.__dm.deep(`#qsim-val-${cid}`)[0];
    const e = span?.parentElement?.querySelector('input[type="range"]');
    if (!e) return;
    e.scrollIntoView({ block: 'center', inline: 'nearest' });
    e.focus();
    e.value = String(v);
    e.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    e.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
  }, [id, val]);
  await g.sleep(220);
};

const waitLanded = async (g, ms = 14000) => {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    const st = await g.scene('(s) => ({ flying: !!s._craft, outcome: s._outcome })');
    if (st && !st.flying && st.outcome) return st;
    await g.sleep(250);
  }
  return await g.scene('(s) => ({ flying: !!s._craft, outcome: s._outcome })');
};

export default async (g) => {
  // Wrong try: default 3.2 km/s at h=6400 km falls back to Earth
  await g.tap('.q-sim-controls button', /^Launch$/i);
  await waitLanded(g, 6000);
  await g.sleep(400);
  const wrongMsg = await g.page.evaluate(() => {
    const hit = (window.__dm.sceneText?.() || []).find((t) => /fell|escaped|wide/i.test(t));
    return hit || window.__dm.scene()?._outcome || '';
  });
  g.wrongReply(wrongMsg || 'Fell back to Earth');
  await g.shot('wrong');

  // Win try: set tangential launch speed to 5.6 km/s (clears prior outcome) and Launch
  await setHostSlider(g, 'speed', 5.6);
  await g.tap('.q-sim-controls button', /^Launch$/i);
  await waitLanded(g, 14000);
  await g.sleep(600);

  await g.check('win');
  const s = await g.scene('(s) => s.checkObjective()');
  g.won(!!(s && s.ok));
};
