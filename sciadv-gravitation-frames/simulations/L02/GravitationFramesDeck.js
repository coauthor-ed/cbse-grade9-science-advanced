// Arcade decks for "Gravitation and frames of reference" (grade 9 physics).
// A deck is plain data; the chapter's arcade games share this one file - a
// later game adds a NEW export here and never edits or reorders an existing
// item. Every `why` is the one-line evidence the why card shows after a
// mix-up, written as evidence, not as a restated answer. `myth: true` marks
// what students commonly get wrong.

// Scalar or vector? - for ArcadeSortScene (L02: scalars and vectors named).
// Taught by: L01 s04 (distance, speed, time; mass as the everyday quantity),
// L02 s02 (distance vs displacement, scalar/vector named; velocity and force
// named as vectors). Acceleration waits for L03.
export const quantityKind = {
  groups: [
    { id: 'scalar', label: 'Scalar', tone: 1, why: 'a scalar is a magnitude only: a number with a unit, no direction' },
    { id: 'vector', label: 'Vector', tone: 3, why: 'a vector has a magnitude and a direction' },
  ],
  items: [
    { name: 'distance', is: 'scalar', why: 'it counts ground covered, and no direction is needed' },
    { name: 'speed', is: 'scalar', why: 'it says how fast, never which way' },
    { name: 'mass', is: 'scalar', why: '5 kg of rice is 5 kg whichever way you turn it' },
    { name: 'time', is: 'scalar', why: 'a clock counts seconds; it never points' },
    { name: 'displacement', is: 'vector', myth: true, why: 'it points from start to finish, so it needs a direction' },
    { name: 'velocity', is: 'vector', myth: true, why: 'it is speed with a direction attached' },
    { name: 'force', is: 'vector', myth: true, why: 'a push acts along a line - push the door sideways and it swings' },
  ],
};
