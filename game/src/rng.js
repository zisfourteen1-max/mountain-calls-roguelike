// A small seeded random number generator (mulberry32) plus the few helpers
// the game needs. The same seed always gives the same pass, the same quest
// and the same fights, which is what makes screenshot scenes repeatable.

export function createRng(seed) {
  let a = seed | 0;
  function next() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  return {
    next,
    /** Integer in [0, n). */
    int(n) { return Math.floor(next() * n); },
    /** Integer in [min, max] inclusive. */
    range(min, max) { return min + Math.floor(next() * (max - min + 1)); },
    /** True with probability p (0..1). */
    chance(p) { return next() < p; },
    /** One element of an array. */
    pick(arr) { return arr[Math.floor(next() * arr.length)]; },
    /** A shuffled copy of an array. */
    shuffle(arr) {
      const out = arr.slice();
      for (let i = out.length - 1; i > 0; i -= 1) {
        const j = Math.floor(next() * (i + 1));
        const tmp = out[i]; out[i] = out[j]; out[j] = tmp;
      }
      return out;
    },
  };
}
