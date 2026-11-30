// BiotechDeck - L06's file of the chapter deck. The chapter's first arcade
// deck (L01's BiotechDeck.js) set the shape; each lesson keeps its own file
// beside its game and the files never edit each other. FERMENTER_PARTS is
// this file's only export; a new deck here gets a NEW export and never edits
// or reorders an existing item or export.
//
// Every `why` is the evidence line the why card shows after a mix-up, never a
// restated answer. `myth: true` marks the commonly-wrong side of a contrast
// (boss round, double score). `group` is the confusable family: the engine
// offers same-family answers as distractors first, so each mix-up faces its
// partner. Art draws the plain part - shaft, ring, jacket, probe, pipes with
// arrows in the true flow direction - never a letter, position or colour hint.
//
// Contract for callers: FERMENTER_PARTS is frozen plain data matching
// ArcadeMatchScene's deck shape (docs/arcade-games.md) - `pairs`. The game
// spreads it into CONFIG and adds only title, ask, skin and rounds. The
// engine may sort, balance and requeue it freely.

// Eight fermenter parts and the job each does inside the tank.
// Taught by L06 s03.
export const FERMENTER_PARTS = {
  pairs: [
    {
      prompt: 'Stirrer', answer: 'mixes the broth', group: 'drive',
      why: 'its impeller blades sweep the liquid so every cell meets fresh food and dissolved oxygen',
      art: { svg: '<svg viewBox="0 0 48 48"><rect x="22" y="4" width="4" height="28" rx="2" fill="var(--sim-ink,#2b3a4a)"/><rect x="10" y="29" width="28" height="5" rx="2.5" fill="var(--sim-mid,#b9c4cf)" stroke="var(--sim-ink,#2b3a4a)" stroke-width="2"/><rect x="14" y="20" width="20" height="5" rx="2.5" fill="var(--sim-card,#eef2f6)" stroke="var(--sim-ink,#2b3a4a)" stroke-width="2"/></svg>' },
    },
    {
      prompt: 'Motor', answer: 'turns the stirrer', group: 'drive', myth: true,
      why: 'the electric motor above the tank turns the shaft - it never touches the broth itself',
      art: { svg: '<svg viewBox="0 0 48 48"><rect x="12" y="8" width="24" height="18" rx="4" fill="var(--sim-card,#eef2f6)" stroke="var(--sim-ink,#2b3a4a)" stroke-width="2.5"/><rect x="22" y="26" width="4" height="16" rx="2" fill="var(--sim-ink,#2b3a4a)"/><path d="M13 34 a12 12 0 0 0 7 8" fill="none" stroke="var(--sim-ink,#2b3a4a)" stroke-width="2"/></svg>' },
    },
    {
      prompt: 'Sparger', answer: 'puts air into the broth', group: 'airway',
      why: 'a ring of small holes below the lowest impeller releases sterile air into the broth as fine bubbles',
      art: { svg: '<svg viewBox="0 0 48 48"><path d="M24 5 v9" fill="none" stroke="var(--sim-ink,#2b3a4a)" stroke-width="2.5"/><path d="M24 20 l-5 -7 h10 z" fill="var(--sim-ink,#2b3a4a)"/><circle cx="24" cy="33" r="10" fill="none" stroke="var(--sim-ink,#2b3a4a)" stroke-width="2.5"/><circle cx="19" cy="30" r="1.6" fill="var(--sim-ink,#2b3a4a)"/><circle cx="24" cy="28.5" r="1.6" fill="var(--sim-ink,#2b3a4a)"/><circle cx="29" cy="30" r="1.6" fill="var(--sim-ink,#2b3a4a)"/><circle cx="21.5" cy="36.5" r="1.6" fill="var(--sim-ink,#2b3a4a)"/><circle cx="26.5" cy="36.5" r="1.6" fill="var(--sim-ink,#2b3a4a)"/></svg>' },
    },
    {
      prompt: 'Exhaust outlet', answer: 'lets gas out', group: 'airway', myth: true,
      why: 'spent gases escape at the top - the sparger is the door air comes in by',
      art: { svg: '<svg viewBox="0 0 48 48"><path d="M24 22 v-8" fill="none" stroke="var(--sim-ink,#2b3a4a)" stroke-width="2.5"/><path d="M24 4 l-5 7 h10 z" fill="var(--sim-ink,#2b3a4a)"/><rect x="14" y="24" width="20" height="6" rx="3" fill="var(--sim-card,#eef2f6)" stroke="var(--sim-ink,#2b3a4a)" stroke-width="2.5"/><path d="M18 17 q-3 -4 0 -7 M30 17 q3 -4 0 -7" fill="none" stroke="var(--sim-mid,#b9c4cf)" stroke-width="2"/></svg>' },
    },
    {
      prompt: 'Nutrient inlet', answer: 'feeds the culture', group: 'doors',
      why: 'a named door that feeds fresh medium in',
      art: { svg: '<svg viewBox="0 0 48 48"><rect x="26" y="10" width="16" height="32" rx="3" fill="var(--sim-card,#eef2f6)" stroke="var(--sim-ink,#2b3a4a)" stroke-width="2.5"/><path d="M4 20 h13" fill="none" stroke="var(--sim-ink,#2b3a4a)" stroke-width="2.5"/><path d="M25 20 l-7 -5 v10 z" fill="var(--sim-ink,#2b3a4a)"/></svg>' },
    },
    {
      prompt: 'Product outlet', answer: 'harvests the product', group: 'doors', myth: true,
      why: 'the door at the bottom of the tank that harvests what the culture has made',
      art: { svg: '<svg viewBox="0 0 48 48"><rect x="6" y="4" width="20" height="26" rx="3" fill="var(--sim-card,#eef2f6)" stroke="var(--sim-ink,#2b3a4a)" stroke-width="2.5"/><path d="M16 30 v8 h10" fill="none" stroke="var(--sim-ink,#2b3a4a)" stroke-width="2.5"/><path d="M33 38 l-7 -5 v10 z" fill="var(--sim-ink,#2b3a4a)"/></svg>' },
    },
    {
      prompt: 'Cooling jacket', answer: 'takes heat out', group: 'control',
      why: "cold water runs through the double wall and carries the cells' heat away",
      art: { svg: '<svg viewBox="0 0 48 48"><rect x="16" y="10" width="16" height="32" rx="4" fill="var(--sim-card,#eef2f6)" stroke="var(--sim-ink,#2b3a4a)" stroke-width="2.5"/><rect x="10" y="5" width="28" height="42" rx="6" fill="none" stroke="var(--sim-ink,#2b3a4a)" stroke-width="2.5"/><path d="M13 16 q3 3 0 6 q-3 3 0 6 M35 16 q-3 3 0 6 q3 3 0 6" fill="none" stroke="var(--sim-mid,#b9c4cf)" stroke-width="2"/></svg>' },
    },
    {
      prompt: 'pH sensor', answer: 'watches acidity', group: 'control', myth: true,
      why: 'it only measures acidity and calls for a base dose - no reading ever lowered a temperature',
      art: { svg: '<svg viewBox="0 0 48 48"><rect x="16" y="4" width="16" height="14" rx="3" fill="var(--sim-card,#eef2f6)" stroke="var(--sim-ink,#2b3a4a)" stroke-width="2.5"/><rect x="22" y="18" width="4" height="18" rx="2" fill="var(--sim-ink,#2b3a4a)"/><circle cx="24" cy="39" r="3.5" fill="var(--sim-mid,#b9c4cf)" stroke="var(--sim-ink,#2b3a4a)" stroke-width="2"/></svg>' },
    },
  ],
};
