// BiotechDeck - L01's arcade deck for BiotechColourSortScene (Blue / Green / Red).
// Every item is L01-safe accurate biology matching blk-l01-s04 (Blue: seas & fresh water;
// Green: crops & fields; Red: human health — insulin, antibiotics, vaccines; no untaught
// enzyme traps). Art descriptors use neutral canvas kinds rendered in BiotechColourSortScene
// with theme tokens only (no colour hints on product cards; bins carry the colour names).

export const BIOTECH_PRODUCTS = {
  groups: [
    { id: 'blue', label: 'Blue', tone: 1, why: 'the organisms work in seas and fresh water' },
    { id: 'green', label: 'Green', tone: 3, why: 'the organisms work on crops and fields' },
    { id: 'red', label: 'Red', tone: 6, why: 'the organisms work for human health and medicine' },
  ],
  items: [
    {
      name: 'Insulin',
      is: 'red',
      why: 'human medicine — insulin, antibiotics, and vaccines belong in the red field',
      art: { kind: 'vial' },
    },
    {
      name: 'A vaccine',
      is: 'red',
      myth: true,
      why: 'a human-health product, whichever microbe makes it — the clinic decides the red field',
      art: { kind: 'vaccine' },
    },
    {
      name: 'An antibiotic',
      is: 'red',
      why: 'an infection-fighting medicine — antibiotics sit directly in the red field',
      art: { kind: 'capsule' },
    },
    {
      name: 'Bt cotton',
      is: 'green',
      why: 'a field crop carrying a moved-in gene — green biotechnology covers crops and fields',
      art: { kind: 'cotton' },
    },
    {
      name: 'Golden Rice',
      is: 'green',
      myth: true,
      why: 'a transgenic crop carrying moved-in genes for better nutrition — green, even though its name sounds like a colour',
      art: { kind: 'rice' },
    },
    {
      name: 'Salt-hardy rice',
      is: 'green',
      myth: true,
      why: 'a field crop grown in salty soil — green, because the product is a crop plant, not sea life',
      art: { kind: 'salt-rice' },
    },
    {
      name: 'Fish-farm feed',
      is: 'blue',
      why: 'supports seafood farming in water — the blue field covers seas and fresh water',
      art: { kind: 'pellets' },
    },
    {
      name: 'Sea-sponge drug',
      is: 'blue',
      myth: true,
      why: 'sourced from a marine organism — blue, because the living organism works in the sea',
      art: { kind: 'sponge' },
    },
    {
      name: 'Farmed seaweed',
      is: 'blue',
      why: 'food cultivated in ocean waters — living organisms working in the blue sea field',
      art: { kind: 'seaweed' },
    },
  ],
};
