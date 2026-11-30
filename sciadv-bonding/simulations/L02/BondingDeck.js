// Bonding decks for the chapter's arcade games. A deck is plain data; several
// games share one file, so a later game adds a NEW export and never edits an
// existing one. Every `why` is the one line the why card shows after a mix-up:
// write it as evidence, not as a restated answer. `myth: true` marks what
// students commonly get wrong - it is worth double in the boss round.

// How many electrons each atom of a drawn structure holds - sorted by what the
// counts ask for (ArcadeSortScene, sky skin). The formula leads the card and
// every atom's count follows it in the same style, so BF3 and SF6 (whose outer
// atoms all read 8) still have to be read to the centre. Neutral mini dot-structure
// art gives a visual structure cue without colour hints or faces.
export const OCTET_SORT = {
  groups: [
    { id: 'incomplete', label: 'Incomplete octet', tone: 2, why: 'the central atom holds fewer than 8 electrons — it stays short of a full octet' },
    { id: 'expanded', label: 'Expanded octet', tone: 5, why: 'the central atom holds more than 8 — extra shared pairs sit beyond the octet' },
    { id: 'odd', label: 'Odd electron', tone: 7, why: 'the outer electrons add up to an odd number, so one dot has no partner' },
    { id: 'rule', label: 'Follows the rule', tone: 1, why: 'every atom reads 8, and H reads 2 — a full outer shell all round' },
  ],
  items: [
    { name: 'BF3: B 6, F 8', is: 'incomplete', myth: true, art: { kind: 'bf3' }, why: 'each fluorine reads 8, but boron holds only 6: three shared pairs, two short of an octet' },
    { name: 'SF6: S 12, F 8', is: 'expanded', myth: true, art: { kind: 'sf6' }, why: 'each fluorine reads 8, but sulfur holds 12: six shared pairs, past the octet' },
    { name: 'NO: N 7, O 8', is: 'odd', myth: true, art: { kind: 'no' }, why: '5 from N + 6 from O = 11, an odd number: one dot on nitrogen has no partner' },
    { name: 'HF: H 2, F 8', is: 'rule', art: { kind: 'hf' }, why: 'hydrogen reads 2 and fluorine reads 8 — both reach a full outer shell' },
    { name: 'H2: H 2, H 2', is: 'rule', art: { kind: 'h2' }, why: 'each hydrogen reads 2: one shared pair fills the duplet shell' },
  ],
};
