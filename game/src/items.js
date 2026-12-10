// Gear and consumables: what each one is, where it is found, and what danger
// it opens the way past. Gear is the game's key: every gated tile names the
// gear it needs, and the gear list in the side panel shows what you still lack.

export const GEAR = {
  crampons: {
    id: 'crampons', name: 'Crampons', glyph: 'c', color: '#a8d8e8',
    where: 'a supply chest in the Pinewood (Region 2)', hint: 'Pinewood, R2',
    opens: 'Icefield ice — cross the slick % ice without slipping',
    blocks: 'Ice too slick — you need CRAMPONS to cross it.',
  },
  rope: {
    id: 'rope', name: 'Rope', glyph: 'r', color: '#d8b06a',
    where: 'a supply chest in Riverford (Region 3)', hint: 'Riverford, R3',
    opens: 'The Chasm — rope down and across the = chasm',
    blocks: 'The chasm yawns below — you need ROPE to cross it.',
  },
  lantern: {
    id: 'lantern', name: 'Lantern', glyph: 'l', color: '#ffd94a',
    where: 'a supply chest past the chasm (Region 5)', hint: 'The Chasm, R5',
    opens: 'Dark Hollow — light the D dark cave mouth',
    blocks: 'Too dark to enter — you need a LANTERN.',
  },
  cloak: {
    id: 'cloak', name: 'Warm Cloak', glyph: 'w', color: '#b48ae0',
    where: 'a supply chest in Dark Hollow (Region 6)', hint: 'Dark Hollow, R6',
    opens: 'Storm Pass — stand the biting wind of Region 9',
    blocks: 'The wind bites through you — you need a WARM CLOAK.',
  },
};
export const GEAR_ORDER = ['crampons', 'rope', 'lantern', 'cloak'];

export const CONSUMABLES = {
  tonic: { name: 'Tonic', glyph: '!', color: '#7ac74f', heal: 8, blurb: 'Drink to mend 8 HP' },
  flare: { name: 'Flare', glyph: '*', color: '#ff7a4c', blurb: 'Beasts flinch from the light' },
};
