// state.js — the whole game in one object, its birth, its saving, and
// the turning of its days.
//
// The state is plain data (no functions, no class instances) so it can
// be saved to localStorage whole and staged wholesale by the screenshot
// scenes. world.js mutates it as fish are caught; endDay() below is the
// only place a day rolls over: the creel is sold, remembered fish grow,
// weather is re-rolled and new quests are dealt.

import { SAVE_KEY, DAY_START } from "./config.js";
import { Rng, hashSeed } from "./rng.js";
import { rollWeather } from "./data-world.js";
import { growMemory } from "./memory.js";
import { genDailyQuests } from "./quests.js";
import { sellCreel } from "./shop.js";

/** A fresh game on day 1, with a bamboo pole, a pocket of bread, and 60 credits. */
export function newGame(seed) {
  const state = {
    version: 1,
    seed: seed ?? 1,
    day: 1,
    hour: DAY_START + 1, // 06:00, first light already up
    weather: "clear",
    weatherShifted: false,
    money: 60,
    locationId: "millpond",
    permits: ["millpond"],
    rodId: "bamboo",
    ownedRods: ["bamboo"],
    baitId: "bread",
    baitStock: { bread: 6 },
    upgrades: [],
    creel: [], // today's kept fish: {speciesId, kg, value, memoryId, name}
    memory: [], // released fish the lake remembers (memory.js)
    nextMemoryId: 1,
    records: {}, // speciesId -> {count, biggest, totalKg, firstDay}
    quests: [],
    questDay: 0,
    rivalsBeaten: {}, // locationId -> true
    dayStats: freshDayStats(),
    totals: { days: 1, casts: 0, hooks: 0, landed: 0, escaped: 0, snapped: 0, released: 0, kept: 0, earned: 0, questsDone: 0 },
    muted: false,
    lastSummary: null,
  };
  const rng = new Rng(hashSeed(`day-1-${state.seed}`));
  state.weather = rollWeather(rng);
  state.quests = genDailyQuests(state, rng);
  state.questDay = 1;
  return state;
}

export function freshDayStats() {
  return { casts: 0, hooks: 0, landed: 0, escaped: 0, snapped: 0, released: 0, kept: 0, earned: 0, bestKg: 0, bestName: "", questsDone: 0 };
}

/** Save the whole state (not called in screenshot or autoplay mode). */
export function saveGame(state) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  } catch {
    // Private mode or a full store: the game simply runs unsaved.
  }
}

/** Load a saved game, or null when there is none worth keeping. */
export function loadGame() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const state = JSON.parse(raw);
    return state && state.version === 1 && Array.isArray(state.memory) ? state : null;
  } catch {
    return null;
  }
}

export function clearSave() {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch {
    // Nothing to clear.
  }
}

/**
 * Roll the day over. The fishmonger buys the whole creel at full price
 * (that sale is what the day was worth, and the summary screen shows
 * it), remembered fish grow, and a new morning is dealt. Returns the
 * summary object the day-end screen renders.
 */
export function endDay(state) {
  const creelSold = [...state.creel];
  const saleTotal = sellCreel(state); // the day's worth, paid in full
  const summary = {
    day: state.day,
    landed: state.dayStats.landed,
    kept: state.dayStats.kept,
    released: state.dayStats.released,
    escaped: state.dayStats.escaped + state.dayStats.snapped,
    bestName: state.dayStats.bestName,
    bestKg: state.dayStats.bestKg,
    earned: saleTotal,
    creel: creelSold,
    questsDone: state.dayStats.questsDone,
  };
  state.creel = [];
  growMemory(state);
  state.day += 1;
  state.totals.days = state.day;
  state.hour = DAY_START + 1;
  state.weatherShifted = false;
  state.dayStats = freshDayStats();
  const rng = new Rng(hashSeed(`day-${state.day}-${state.seed}`));
  state.weather = rollWeather(rng);
  state.quests = genDailyQuests(state, rng);
  state.questDay = state.day;
  state.lastSummary = summary;
  return summary;
}
