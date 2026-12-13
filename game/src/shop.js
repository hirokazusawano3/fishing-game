// shop.js — the tackle shop and the fishmonger's scale: every money
// movement in the game, kept in one place so the balance can be read
// at a glance.
//
// Kept fish ride in the creel until the day ends, when the fishmonger
// buys the lot (state.js endDay). Everything else — rods, baits,
// upgrades, permits — is bought here, each purchase checked the same
// way: owned? affordable? prerequisite met?

import { ROD_BY_ID, BAIT_BY_ID, UPGRADE_BY_ID } from "./data-gear.js";
import { LOCATION_BY_ID } from "./data-world.js";
import { memoryValueFactor } from "./memory.js";

/** What one caught fish is worth, in credits, rounded. */
export function priceOfCatch(species, kg, memoryRecord) {
  const sizeBonus = 1 + Math.max(0, (kg / species.maxW - 0.55)) * 0.9; // big-for-its-kind pays extra
  return Math.max(1, Math.round(kg * species.price * sizeBonus * memoryValueFactor(memoryRecord)));
}

/** Sell the whole creel (called by endDay). Returns the total paid. */
export function sellCreel(state) {
  let total = 0;
  for (const fish of state.creel) total += fish.value;
  state.money += total;
  state.dayStats.earned += total;
  state.totals.earned += total;
  return total;
}

/** Buy a rod and take it in hand. Returns {ok} or {ok:false, reason}. */
export function buyRod(state, rodId) {
  const rod = ROD_BY_ID[rodId];
  if (!rod) return { ok: false, reason: "No such rod." };
  if (state.ownedRods.includes(rodId)) {
    state.rodId = rodId;
    return { ok: true, equipped: true };
  }
  if (state.money < rod.price) return { ok: false, reason: "Not enough credits." };
  state.money -= rod.price;
  state.ownedRods.push(rodId);
  state.rodId = rodId;
  return { ok: true };
}

/** Buy a pack of bait (adds its casts to the stock) and load it. */
export function buyBait(state, baitId) {
  const bait = BAIT_BY_ID[baitId];
  if (!bait) return { ok: false, reason: "No such bait." };
  if (state.money < bait.price) return { ok: false, reason: "Not enough credits." };
  state.money -= bait.price;
  state.baitStock[baitId] = (state.baitStock[baitId] ?? 0) + bait.casts;
  state.baitId = baitId;
  return { ok: true };
}

/** Buy a one-time upgrade; some need an earlier one first. */
export function buyUpgrade(state, upgradeId) {
  const upgrade = UPGRADE_BY_ID[upgradeId];
  if (!upgrade) return { ok: false, reason: "No such upgrade." };
  if (state.upgrades.includes(upgradeId)) return { ok: false, reason: "Already fitted." };
  if (upgrade.needs && !state.upgrades.includes(upgrade.needs)) {
    return { ok: false, reason: `Needs ${UPGRADE_BY_ID[upgrade.needs].name} first.` };
  }
  if (state.money < upgrade.price) return { ok: false, reason: "Not enough credits." };
  state.money -= upgrade.price;
  state.upgrades.push(upgradeId);
  return { ok: true };
}

/** Buy the permit for a water and travel there. */
export function buyPermit(state, locationId) {
  const location = LOCATION_BY_ID[locationId];
  if (!location) return { ok: false, reason: "No such water." };
  if (state.permits.includes(locationId)) {
    state.locationId = locationId;
    return { ok: true, equipped: true };
  }
  if (state.money < location.permit) return { ok: false, reason: "Not enough credits." };
  state.money -= location.permit;
  state.permits.push(locationId);
  state.locationId = locationId;
  return { ok: true };
}

/** The derived tackle numbers world.js fights with. */
export function tackleStats(state) {
  const rod = ROD_BY_ID[state.rodId];
  const has = (id) => state.upgrades.includes(id);
  return {
    rod,
    tensionMax: (has("line3") ? 2.0 : has("line2") ? 1.4 : 1.0),
    reelSpeed: has("reel2") ? 1.35 : 1.0,
    bandBonus: has("net") ? 1.33 : 1.0,
    sonar: has("sonar"),
    lantern: has("lantern"),
  };
}
