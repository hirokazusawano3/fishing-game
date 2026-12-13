// rng.js — a small seeded random source (mulberry32) plus helpers.
// A seeded world is a reproducible world: the screenshot scenes and the
// autoplay pilot fish the same lake every time they are given a seed.

export class Rng {
  constructor(seed) {
    this.state = (seed >>> 0) || 1;
  }
  /** Next float in [0, 1). */
  next() {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  /** Float in [min, max). */
  range(min, max) {
    return min + this.next() * (max - min);
  }
  /** Integer in [min, max] inclusive. */
  int(min, max) {
    return min + Math.floor(this.next() * (max - min + 1));
  }
  /** True with probability p. */
  chance(p) {
    return this.next() < p;
  }
  /** A random element of a non-empty array. */
  pick(items) {
    return items[Math.floor(this.next() * items.length)];
  }
  /** Index chosen by parallel weights (all zero → uniform). */
  weighted(weights) {
    let total = 0;
    for (const w of weights) total += w;
    if (total <= 0) return Math.floor(this.next() * weights.length);
    let roll = this.next() * total;
    for (let i = 0; i < weights.length; i += 1) {
      roll -= weights[i];
      if (roll <= 0) return i;
    }
    return weights.length - 1;
  }
}

/** Turn a seed word or number into a uint32 for the Rng. */
export function hashSeed(value) {
  const text = String(value);
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
