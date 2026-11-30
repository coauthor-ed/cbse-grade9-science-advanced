// Measurement decks for the arcade games (grade 9 science, measurement).
// One file per chapter: several games share these decks, and a later lesson
// adds a NEW export here (it never edits or reorders an existing item).
// A deck is plain data. Every `why` is the one-line reason the why card shows
// after a mix-up, so write it as evidence, not as a restated answer.
// `myth: true` marks an item students commonly get wrong: it is worth double
// in the boss round.

// Which quantity does the unit measure? - for ArcadeSortScene (L03).
// Taught by L02 s03 (everyday units, SI) and L03 s02 (the other base units).
export const UNIT_KIND_DECK = {
  groups: [
    { id: 'length', label: 'Length', tone: 1, why: 'answers how long or how far' },
    { id: 'mass', label: 'Mass', tone: 2, why: 'answers how much matter' },
    { id: 'time', label: 'Time', tone: 3, why: 'answers how long it takes' },
    { id: 'none', label: 'None of these', tone: 5, why: 'none of length, mass or time' },
  ],
  items: [
    { name: 'centimetre', is: 'length', why: 'a ruler marked in centimetres answers how long or how far' },
    { name: 'foot', is: 'length', myth: true, why: 'a foot rule answers how long, exactly like a ruler - FPS is foot-pound-second, in that order' },
    { name: 'gram', is: 'mass', why: 'a balance answers how much matter - a paperclip is about a gram' },
    { name: 'kilogram', is: 'mass', why: 'a sugar packet answers how much matter - it is marked 1 kg' },
    { name: 'pound', is: 'mass', myth: true, why: 'a pound answers how much matter, like the kilogram - FPS is foot-pound-second, in that order' },
    { name: 'second', is: 'time', why: 'a stopwatch answers how long something takes' },
    { name: 'kelvin', is: 'none', myth: true, why: 'it answers how hot or cold something is - not length, mass or time; the textbook\'s own matching exercise paired kelvin with CGS, and that pairing is wrong' },
    { name: 'ampere', is: 'none', why: 'it answers how much current flows in a wire' },
    { name: 'mole', is: 'none', why: 'it counts how much of a substance is present' },
  ],
};
