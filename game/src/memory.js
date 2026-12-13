// memory.js — THE LAKE REMEMBERS, the heart of STILLWATER.
//
// Every fish you release is tagged, named, and put back. It does not
// leave the game: it joins the memory pool of its location, grows a
// little every day it swims free, and learns — each time it is caught
// and released again it grows warier, bites less readily, fights
// harder, and is worth more, because a fish with a history is a story
// other anglers pay to hear. Mercy compounds. The pool is the game's
// long memory: today's thrown-back minnow is next month's legend.

import { FISH_BY_ID } from "./data-fish.js";

const NAME_FIRST = ["Old", "Young", "Captain", "Grandma", "Professor", "One-Eye", "Lucky", "Grumpy", "Silent", "Patient", "Scarlet", "Blind", "Deacon", "Widow", "Baron"];
const NAME_SECOND = ["Scar", "Bubbles", "Whiskers", "Moon", "Pepper", "Tank", "Pearl", "Rusty", "Comet", "Biscuit", "Anchor", "Willow", "Copper", "Moss", "Thunder"];
const ROMAN = ["", " II", " III", " IV", " V", " VI"];

/** A name no other remembered fish in the pool already carries. */
export function nameFor(state, rng) {
  for (let tries = 0; tries < 40; tries += 1) {
    const base = `${rng.pick(NAME_FIRST)} ${rng.pick(NAME_SECOND)}`;
    const taken = new Set(state.memory.map((m) => m.name));
    for (const suffix of ROMAN) {
      if (!taken.has(base + suffix)) return base + suffix;
    }
  }
  return `Fish No. ${state.memory.length + 1}`;
}

/**
 * Put a caught fish back into the lake's memory. `caught` is
 * {speciesId, kg, locationId, memoryId?}: a first release creates the
 * record; releasing a re-caught memory fish updates its own record.
 * Returns the memory record.
 */
export function releaseFish(state, caught, rng) {
  if (caught.memoryId) {
    const record = state.memory.find((m) => m.id === caught.memoryId);
    if (record) {
      record.kg = caught.kg;
      record.timesCaught += 1;
      record.wariness = Math.min(0.85, record.wariness + 0.22);
      record.dayReleased = state.day;
      record.free = true; // back in the water as of now
      return record;
    }
  }
  const record = {
    id: `m${state.nextMemoryId}`,
    name: nameFor(state, rng),
    speciesId: caught.speciesId,
    locationId: caught.locationId,
    kg: caught.kg,
    dayReleased: state.day,
    timesCaught: 1,
    wariness: 0.1,
    growth: rng.range(0.06, 0.2), // fraction gained per day free
    free: true,
  };
  state.nextMemoryId += 1;
  state.memory.push(record);
  return record;
}

/** A day passes: every free fish grows toward (and a little past) its species' best. */
export function growMemory(state) {
  for (const record of state.memory) {
    if (!record.free) continue;
    const species = FISH_BY_ID[record.speciesId];
    const cap = species.maxW * 1.2;
    record.kg = Math.min(cap, record.kg * (1 + record.growth));
  }
}

/** Days a record has been free as of the state's current day. */
export function daysFree(state, record) {
  return Math.max(0, state.day - record.dayReleased);
}

/** The premium a storied fish fetches: +25% for each previous catch. */
export function memoryValueFactor(record) {
  return record ? 1 + 0.25 * (record.timesCaught - 1) : 1;
}

/**
 * Decide whether the fish on the line is one the lake remembers.
 * Longer-free fish are likelier to be met again; warier fish are
 * likelier to refuse at the last moment (handled by the caller).
 * Returns a record or null.
 */
export function pickMemoryFish(state, locationId, rng) {
  const here = state.memory.filter((m) => m.free && m.locationId === locationId);
  if (here.length === 0) return null;
  if (!rng.chance(0.16 + 0.02 * Math.min(6, here.length))) return null;
  const weights = here.map((m) => 1 + daysFree(state, m) * 0.3);
  return here[rng.weighted(weights)];
}

/** Memory records living at a location, longest-free first (for the almanac panel). */
export function memoryAt(state, locationId) {
  return state.memory
    .filter((m) => m.locationId === locationId)
    .sort((a, b) => daysFree(state, b) - daysFree(state, a));
}
