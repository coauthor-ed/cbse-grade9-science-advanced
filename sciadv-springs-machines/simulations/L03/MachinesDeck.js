// Machines and springs decks for the L03 arcade games (sciadv-springs-machines).
// A deck is plain data; later arcade games add exports here and never edit
// these items. Every `why` is the evidence line the why card shows after a
// mix-up. `myth: true` marks an item learners commonly get wrong.

// Conservative (hands its work back) or non-conservative (spends it)? - ArcadeSortScene.
// Tones 1 and 5 are neutral series colours: neither bin colour hints the sort.
export const ForceKindDeck = {
  groups: [
    { id: 'returns', label: 'Gives work back', tone: 1, why: 'its work depends only on the endpoints, so a closed trip nets zero' },
    { id: 'spends', label: 'Turns work to heat', tone: 5, why: 'its work grows with the path taken, so a closed trip loses' },
  ],
  items: [
    { name: 'Gravity', is: 'returns', why: 'the thrown ball came back to the hand' },
    { name: 'Spring pull', is: 'returns', why: 'it hands the stretch back as it shortens' },
    { name: 'Band pull', is: 'returns', myth: true, why: 'the stretched band came back to its old shape' },
    { name: 'Friction', is: 'spends', why: 'the book never slid back; the sliding left heat' },
    { name: 'Air drag', is: 'spends', myth: true, why: 'it acts over every metre of the path through the air' },
    { name: 'Water drag', is: 'spends', why: 'swimming any longer route loses more' },
  ],
};
