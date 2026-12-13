// almanac.js — the collection log: what has been caught, how big, and
// what is still only a silhouette.
//
// records live on the state (speciesId -> {count, biggest, totalKg,
// firstDay}); this module owns the writing of them and the questions
// the almanac screen asks: completion, per-species status, and the
// lake-wide records for the statistics screen.

import { FISH } from "./data-fish.js";

/** Fold one landed fish into the records. Returns true when it is a new species or a new best. */
export function recordCatch(state, speciesId, kg) {
  const record = state.records[speciesId];
  if (!record) {
    state.records[speciesId] = { count: 1, biggest: kg, totalKg: kg, firstDay: state.day };
    return true;
  }
  const isBest = kg > record.biggest;
  record.count += 1;
  record.totalKg += kg;
  if (isBest) record.biggest = kg;
  return isBest;
}

/** How many of the 44 species have ever been landed. */
export function speciesCaught(state) {
  return Object.keys(state.records).length;
}

/** Almanac completion as a percentage, one decimal. */
export function completionPct(state) {
  return Math.round((speciesCaught(state) / FISH.length) * 1000) / 10;
}

/** The biggest fish ever landed: {speciesId, kg} or null. */
export function biggestEver(state) {
  let best = null;
  for (const [speciesId, record] of Object.entries(state.records)) {
    if (!best || record.biggest > best.kg) best = { speciesId, kg: record.biggest };
  }
  return best;
}

/** Total fish landed across every species and day. */
export function totalLanded(state) {
  let total = 0;
  for (const record of Object.values(state.records)) total += record.count;
  return total;
}
