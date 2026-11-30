import { ArcadeSortScene } from 'simulations/base/kit/ArcadeSortScene.js';
import { ForceKindDeck } from './MachinesDeck.js';

// Conservative vs non-conservative forces, catch-and-sort, sky skin.
export class ForceKindSortScene extends ArcadeSortScene {
  static ARIA_LABEL = 'Sort the forces: force names fall one at a time; tap the bin each belongs in - gives its work back (conservative) or turns work to heat (non-conservative).';
  static CONFIG = { ...ForceKindDeck, title: 'Sort the forces', skin: 'sky', rounds: 12 };
}
