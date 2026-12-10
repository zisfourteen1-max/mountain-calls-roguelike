// Every foe in the pass: its glyph, health, damage and how often it hits.
// Enemies are ordinary encounters, not set pieces — the tactics live here:
// each one shows its intent and its hit odds before you act, and its intent
// changes what your best answer is.

export const ENEMY_TYPES = {
  wolf: {
    id: 'wolf', name: 'Wolf', glyph: 'w', color: '#c9a227',
    hp: 6, dmg: 2, hit: 70, xp: 1,
    intents: ['attack', 'lunge', 'prowl'],
    desc: 'A grey wolf, ribs showing, circling for an opening.',
  },
  brigand: {
    id: 'brigand', name: 'Brigand', glyph: 'B', color: '#e08a4c',
    hp: 10, dmg: 3, hit: 75, xp: 2,
    intents: ['attack', 'guard', 'lunge'],
    desc: 'A mountain brigand with a notched blade and a patient grin.',
  },
  bat: {
    id: 'bat', name: 'Cave Bat', glyph: 'b', color: '#b48ae0',
    hp: 5, dmg: 1, hit: 60, xp: 1,
    intents: ['attack', 'prowl', 'prowl'],
    desc: 'A cave bat, all wings and teeth, darting in the dark.',
  },
  wraith: {
    id: 'wraith', name: 'Ice Wraith', glyph: 'W', color: '#a8d8e8',
    hp: 8, dmg: 3, hit: 70, xp: 2,
    intents: ['attack', 'lunge', 'guard'],
    desc: 'An ice wraith, cold given shape, drifting over the frozen ground.',
  },
  beast: {
    id: 'beast', name: 'Mountain Beast', glyph: 'M', color: '#e5534b',
    hp: 22, dmg: 4, hit: 80, xp: 0,
    intents: ['attack', 'lunge', 'attack'],
    desc: 'The Mountain Beast: horns, matted fur, and a roar like a rockfall.',
  },
};

// What an intent means, shown to the player before they choose.
export const INTENT_INFO = {
  attack: { label: 'ATTACK', detail: 'a straight strike at you' },
  lunge: { label: 'LUNGE', detail: '+2 damage, but -15% to hit' },
  guard: { label: 'GUARD', detail: 'halves your damage, then counters' },
  prowl: { label: 'PROWL', detail: 'circles to flank — no strike this turn' },
};

/**
 * Pick an enemy's intent for the coming turn. A wounded foe gets cautious, a
 * foe facing a wounded you gets bold, and the rest is the mountain's mood.
 */
export function chooseIntent(rng, foe, playerHp, playerMaxHp) {
  const low = foe.hp <= Math.ceil(foe.maxHp / 3);
  const youLow = playerHp <= Math.ceil(playerMaxHp / 3);
  const pool = foe.type.intents.slice();
  if (low && foe.type.intents.includes('guard')) pool.push('guard', 'prowl');
  if (youLow && foe.type.intents.includes('lunge')) pool.push('lunge');
  if (foe.staggered) return 'prowl';
  return rng.pick(pool);
}
