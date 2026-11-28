// Seeded random numbers for Turkey Run.
// One clear job: deterministic randomness so ?seed= replays the same farm.

export function hashSeed(value) {
  const text = String(value);
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class Rng {
  constructor(seed) {
    this.nextFn = mulberry32(typeof seed === 'number' ? seed : hashSeed(seed));
  }

  next() {
    return this.nextFn();
  }

  range(min, max) {
    return min + this.nextFn() * (max - min);
  }

  int(min, max) {
    return Math.floor(this.range(min, max + 1));
  }

  pick(list) {
    return list[Math.floor(this.nextFn() * list.length)];
  }

  chance(p) {
    return this.nextFn() < p;
  }

  // Weighted pick: entries are [value, weight].
  weighted(entries) {
    let total = 0;
    for (const entry of entries) total += entry[1];
    let roll = this.nextFn() * total;
    for (const entry of entries) {
      roll -= entry[1];
      if (roll <= 0) return entry[0];
    }
    return entries[entries.length - 1][0];
  }
}
