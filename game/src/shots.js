// shots.js — the four screenshot scenes behind ?shot=cover|vista|
// almanac|shop. Each stages a real, mid-game state (records, creel,
// quests, money and all) and poses the world inside it, so the frame
// is what an honest day of play looks like — the same seed always
// stages the same frame.

import { Rng, hashSeed } from "./rng.js";
import { newGame } from "./state.js";
import { World, PHASE_WAIT, PHASE_FIGHT } from "./world.js";
import { FISH_BY_ID } from "./data-fish.js";

/** Write plausible almanac records: rows of [speciesId, count, biggestKg]. */
function grantRecords(state, rows) {
  for (const [speciesId, count, biggest] of rows) {
    state.records[speciesId] = { count, biggest, totalKg: biggest * count * 0.6, firstDay: 1 };
  }
}

/** Add a remembered fish to the pool. */
function addMemory(state, name, speciesId, locationId, kg, daysAgo, timesCaught) {
  state.memory.push({
    id: `m${state.nextMemoryId}`,
    name, speciesId, locationId, kg,
    dayReleased: state.day - daysAgo,
    timesCaught, wariness: 0.1 + 0.2 * (timesCaught - 1),
    growth: 0.12, free: true,
  });
  state.nextMemoryId += 1;
}

/** A creel with a story: rows of [speciesId, kg, value]. */
function fillCreel(state, rows) {
  state.creel = rows.map(([speciesId, kg, value]) => ({ speciesId, kg, value, memoryId: null, name: null, locationId: state.locationId }));
  state.dayStats.kept = rows.length;
  state.dayStats.landed = rows.length + 2;
}

const POND_AND_RIVER_RECORDS = [
  ["bluegill", 14, 0.5], ["pumpkinseed", 9, 0.4], ["yellow-perch", 11, 0.7], ["golden-shiner", 6, 0.15],
  ["brown-bullhead", 5, 1.2], ["white-crappie", 4, 1.0], ["chain-pickerel", 3, 2.1], ["largemouth-bass", 7, 3.6],
  ["common-carp", 3, 8.4], ["river-dace", 8, 0.12], ["rainbow-trout", 6, 2.4], ["brown-trout", 2, 3.1],
  ["smallmouth-bass", 5, 2.2], ["northern-pike", 2, 6.8], ["freshwater-drum", 3, 5.2],
];

/** The cover: dusk on Stillwater, mid-fight with a remembered Ghost. */
function stageCover(seed) {
  const state = newGame(seed);
  state.day = 4;
  state.hour = 18.4;
  state.weather = "clear";
  state.money = 1180;
  state.locationId = "stillwater";
  state.permits = ["millpond", "rush-river", "stillwater"];
  state.rodId = "lake-tamer";
  state.ownedRods = ["bamboo", "fibreglass", "carbon", "lake-tamer"];
  state.baitId = "glow";
  state.baitStock = { bread: 0, worm: 2, glow: 4, livebait: 1 };
  state.upgrades = ["line2", "net"];
  grantRecords(state, [...POND_AND_RIVER_RECORDS,
    ["lake-whitefish", 4, 2.2], ["kokanee", 5, 1.1], ["channel-catfish", 3, 6.4], ["lake-trout", 2, 7.9], ["mooneye", 6, 0.6]]);
  fillCreel(state, [["largemouth-bass", 3.1, 290], ["lake-trout", 5.4, 410], ["kokanee", 0.9, 96], ["channel-catfish", 4.2, 300], ["mooneye", 0.5, 34]]);
  addMemory(state, "Old Scar", "common-carp", "millpond", 10.8, 3, 2);
  addMemory(state, "Captain Moss", "channel-catfish", "stillwater", 7.7, 2, 1);
  const ghost = {
    id: `m${state.nextMemoryId}`, name: "Grandma Pearl", speciesId: "ghost-koi", locationId: "stillwater",
    kg: 9.6, dayReleased: state.day - 3, timesCaught: 3, wariness: 0.55, growth: 0.15, free: true,
  };
  state.nextMemoryId += 1;
  state.memory.push(ghost);
  state.quests = [
    { kind: "species-count", speciesId: "kokanee", target: 3, progress: 2, done: false, reward: 120, text: "Catch 3 Kokanee Salmon" },
    { kind: "release", target: 3, progress: 3, done: true, reward: 90, text: "Release 3 fish back to the water" },
    { kind: "night-count", target: 2, progress: 1, done: false, reward: 140, text: "Catch 2 fish after dark" },
  ];
  const world = new World(state, new Rng(hashSeed(`cover-${seed}`)));
  world.phase = PHASE_FIGHT;
  world.fight = {
    species: FISH_BY_ID["ghost-koi"], kg: 9.6, memory: ghost,
    dist: 400, stamina: 38, tension: 0.6, lineHp: 76, slack: 0,
    mode: "thrash", modeT: 1, pull: 2.6, rodRatio: 0.8,
    x: 610, y: 452, thrashPhase: 2.2,
  };
  world.splash = 0.55;
  return { state, world, screen: "game" };
}

/** The vista: dawn on the Open Sea, line out, a mahi circling. */
function stageVista(seed) {
  const state = newGame(seed);
  state.day = 2;
  state.hour = 6.7;
  state.weather = "clear";
  state.money = 860;
  state.locationId = "open-sea";
  state.permits = ["millpond", "rush-river", "stillwater", "open-sea"];
  state.rodId = "carbon";
  state.ownedRods = ["bamboo", "fibreglass", "carbon"];
  state.baitId = "squid";
  state.baitStock = { bread: 0, worm: 0, squid: 4 };
  grantRecords(state, POND_AND_RIVER_RECORDS.slice(0, 10));
  fillCreel(state, [["mackerel", 0.7, 52], ["sea-bass", 2.8, 330], ["flounder", 1.4, 104]]);
  state.quests = [
    { kind: "location-count", locationId: "open-sea", target: 4, progress: 1, done: false, reward: 150, text: "Catch 4 fish at The Open Sea" },
    { kind: "species-weight", speciesId: "mahi-mahi", target: 5, progress: 0, done: false, reward: 260, text: "Land a Mahi-Mahi over 5 kg" },
    { kind: "species-count", speciesId: "red-snapper", target: 2, progress: 1, done: false, reward: 130, text: "Catch 2 Red Snapper" },
  ];
  const world = new World(state, new Rng(hashSeed(`vista-${seed}`)));
  world.phase = PHASE_WAIT;
  world.bobber = { x: 905, y: 0, depth: "mid" };
  world.biteIn = 99;
  world.hooked = { species: FISH_BY_ID["mahi-mahi"], kg: 6.2, memory: null };
  const shadow = world.shadows[0];
  if (shadow) { shadow.speciesId = "mahi-mahi"; shadow.hooked = true; shadow.x = 800; shadow.y = 430; }
  return { state, world, screen: "game" };
}

/** The almanac: 27 species in, three fish remembered. */
function stageAlmanac(seed) {
  const state = newGame(seed);
  state.day = 6;
  state.hour = 10.2;
  state.money = 2940;
  state.locationId = "stillwater";
  state.permits = ["millpond", "rush-river", "stillwater", "open-sea"];
  grantRecords(state, [...POND_AND_RIVER_RECORDS,
    ["grayling", 2, 1.0], ["walleye", 3, 4.4], ["king-salmon", 1, 11.2], ["lake-whitefish", 4, 2.2],
    ["kokanee", 5, 1.1], ["burbot", 2, 3.4], ["channel-catfish", 3, 6.4], ["lake-trout", 2, 7.9],
    ["mooneye", 6, 0.6], ["mackerel", 7, 0.8], ["red-snapper", 2, 4.9], ["mahi-mahi", 1, 8.6]]);
  addMemory(state, "Grandma Pearl", "ghost-koi", "stillwater", 9.6, 3, 3);
  addMemory(state, "Old Scar", "common-carp", "millpond", 10.8, 5, 2);
  addMemory(state, "Comet", "rainbow-trout", "rush-river", 2.9, 1, 1);
  const world = new World(state, new Rng(hashSeed(`almanac-${seed}`)));
  return { state, world, screen: "almanac" };
}

/** The shop: day 3, a full creel, and money burning a hole. */
function stageShop(seed) {
  const state = newGame(seed);
  state.day = 3;
  state.hour = 15.3;
  state.money = 2310;
  state.locationId = "rush-river";
  state.permits = ["millpond", "rush-river"];
  state.rodId = "carbon";
  state.ownedRods = ["bamboo", "fibreglass", "carbon"];
  state.baitId = "spinner";
  state.baitStock = { bread: 2, worm: 3, spinner: 5, fly: 0 };
  state.upgrades = ["line2"];
  grantRecords(state, POND_AND_RIVER_RECORDS.slice(0, 12));
  fillCreel(state, [["rainbow-trout", 2.2, 260], ["smallmouth-bass", 1.8, 195], ["northern-pike", 5.1, 690], ["yellow-perch", 0.6, 40], ["freshwater-drum", 3.3, 150]]);
  const world = new World(state, new Rng(hashSeed(`shop-${seed}`)));
  return { state, world, screen: "shop" };
}

/** Verification-only scene: a landed bass awaiting the keep/release call. */
function stageCatch(seed) {
  const state = newGame(seed);
  state.day = 2;
  state.hour = 11.3;
  state.weather = "clear";
  state.money = 240;
  grantRecords(state, POND_AND_RIVER_RECORDS.slice(0, 6));
  const world = new World(state, new Rng(hashSeed(`catch-${seed}`)));
  world.phase = "caught";
  world.caught = { speciesId: "largemouth-bass", kg: 3.24, value: 268, memoryId: null, name: null, locationId: "millpond" };
  return { state, world, screen: "game" };
}

/** Verification-only scene: the day summary over a full creel. */
function stageSummary(seed) {
  const state = newGame(seed);
  state.money = 512;
  fillCreel(state, [["rainbow-trout", 2.2, 260], ["smallmouth-bass", 1.8, 195], ["northern-pike", 5.1, 690]]);
  state.dayStats.landed = 6;
  state.dayStats.kept = 3;
  state.dayStats.released = 2;
  state.dayStats.bestKg = 5.1;
  state.dayStats.bestName = "Northern Pike";
  state.dayStats.questsDone = 1;
  // Build the summary the way endDay would, without rolling the day.
  state.lastSummary = {
    day: state.day, landed: 6, kept: 3, released: 2, escaped: 1,
    bestName: "Northern Pike", bestKg: 5.1, earned: 1145,
    creel: [...state.creel], questsDone: 1,
  };
  state.day += 1;
  const world = new World(state, new Rng(hashSeed(`summary-${seed}`)));
  return { state, world, screen: "summary" };
}

/** Stage the named scene; unknown names stage the cover. */
export function stageShot(name, seed) {
  switch (name) {
    case "vista": return stageVista(seed);
    case "almanac": return stageAlmanac(seed);
    case "shop": return stageShop(seed);
    case "catch": return stageCatch(seed);
    case "summary": return stageSummary(seed);
    default: return stageCover(seed);
  }
}
