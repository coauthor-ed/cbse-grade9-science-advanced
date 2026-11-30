// Microscopy decks for the arcade games of the chapter (grade 9 biology,
// "Cell: the unit of life" / the microscope). A deck is plain data; several
// games share one file. Every `why` is the one-line reason the why card shows
// after a mix-up, so write it as evidence, not as a restated answer.
// `myth: true` marks an item students commonly get wrong.

// Which job does each microscope part do? - for ArcadeSortScene (sky skin).
// Only the six new parts taught in L02 s02; eyepiece power math is left to s04.
export const PART_JOBS = {
  groups: [
    { id: 'light', label: 'More light', tone: 1, why: 'it sends or gathers more light onto the slide so the field brightens' },
    { id: 'cone', label: 'Shape light cone', tone: 2, why: 'it narrows the light cone to cut stray glare without changing magnification' },
    { id: 'magnify', label: 'Changes magnification', tone: 3, why: 'it changes how big the picture looks, not how bright the lamp is' },
    { id: 'hold', label: 'Holds the slide', tone: 4, why: 'it keeps the slide flat and steady in the beam while you focus' },
  ],
  items: [
    {
      name: 'light source', is: 'light', art: false,
      why: 'its job is to shine steady light upward through the slide',
    },
    {
      name: 'condenser', is: 'light', art: false,
      why: "it gathers the lamp's spread-out rays into one focused cone aimed at the slide",
    },
    {
      name: 'diaphragm', is: 'cone', myth: true, art: false,
      why: 'closing it narrows the light cone and cuts stray glare so the cell edge looks sharper',
    },
    {
      name: 'nosepiece', is: 'magnify', art: false,
      why: 'turning it clicks a different objective barrel over the slide',
    },
    {
      name: 'the objectives', is: 'magnify', art: false,
      why: 'each barrel carries a lens of a different power, making the picture bigger or smaller',
    },
    {
      name: 'stage clips', is: 'hold', art: false,
      why: 'they press the slide flat so it cannot drift in the beam while you focus',
    },
  ],
};
