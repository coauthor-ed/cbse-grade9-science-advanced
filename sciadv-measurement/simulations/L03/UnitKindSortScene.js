// Sort the units - arcade drill for L03 (measurement): a unit name falls,
// the learner taps the bin it belongs to - length, mass, time, or none.
import { ArcadeSortScene } from 'simulations/base/kit/ArcadeSortScene.js';
import { UNIT_KIND_DECK } from './MeasurementDeck.js';

export class UnitKindSortScene extends ArcadeSortScene {
  static ARIA_LABEL = 'Sort the units: unit names fall one at a time; tap the bin each one belongs to - length, mass, time, or none of the three.';
  static CONFIG = { ...UNIT_KIND_DECK, title: 'Sort the units', skin: 'sky', rounds: 12 };
}
