// data-world.js — the five waters of STILLWATER, their weather, and the
// shape of a day.
//
// Each location owns a pool of species (ids into data-fish.js) with a
// base weight per species; the bite roll in world.js multiplies that by
// the species' activity at the current time of day and in the current
// weather, by the bait's pull, and by how warily a remembered fish has
// learned to feed. Spots and times matter: that is the game's depth.

export const TIMES = [
  { id: "dawn", name: "Dawn", from: 5, to: 8 },
  { id: "day", name: "Day", from: 8, to: 17 },
  { id: "dusk", name: "Dusk", from: 17, to: 20 },
  { id: "night", name: "Night", from: 20, to: 29 }, // wraps past midnight to 05:00
];

/** Index into TIMES (and into each species' activity row) for an hour 0–23. */
export function timeIndex(hour) {
  if (hour >= 5 && hour < 8) return 0;
  if (hour >= 8 && hour < 17) return 1;
  if (hour >= 17 && hour < 20) return 2;
  return 3;
}

export const WEATHERS = [
  { id: "clear", name: "Clear", bite: 1.0, sky: ["#7ec8e3", "#eaf7ff"], icon: "sun" },
  { id: "overcast", name: "Overcast", bite: 1.15, sky: ["#8fa3b0", "#d7dee2"], icon: "cloud" },
  { id: "rain", name: "Rain", bite: 1.35, sky: ["#5d7488", "#aebfc9"], icon: "rain" },
  { id: "storm", name: "Storm", bite: 1.2, sky: ["#3d4a5c", "#77879a"], icon: "storm" },
  { id: "fog", name: "Fog", bite: 0.9, sky: ["#a8b6ba", "#e8eeee"], icon: "fog" },
];
export const WEATHER_BY_ID = Object.fromEntries(WEATHERS.map((w) => [w.id, w]));

/** How much each species cares for each weather, by weather id (default 1). */
export const WEATHER_TASTE = {
  "emperor-koi": { rain: 2 },
  "brown-trout": { rain: 2, overcast: 2 },
  "grayling": { clear: 2 },
  "king-salmon": { rain: 2, storm: 2 },
  "silver-sturgeon": { storm: 2 },
  "ghost-koi": { fog: 2, storm: 2 },
  "flathead-catfish": { rain: 2 },
  "muskellunge": { overcast: 2, fog: 2 },
  "blue-marlin": { clear: 2 },
  "yellowfin-tuna": { clear: 2, storm: 2 },
  "oarfish": { storm: 3 },
  "goblin-shark": { storm: 2, fog: 2 },
  "anglerfish": { fog: 2 },
  "moray-eel": { rain: 2 },
  "mahi-mahi": { clear: 2 },
  "common-carp": { rain: 2 },
  "walleye": { overcast: 2, fog: 2 },
};

// pool rows: [speciesId, baseWeight] — the weight is the species' share
// of the bite roll before time, weather, bait and memory modify it.
export const LOCATIONS = [
  {
    id: "millpond", name: "Millpond", permit: 0, kind: "pond",
    blurb: "A farm pond behind the old mill. Calm water, tame fish, honest beginnings.",
    shore: "dock", horizon: "#6d8f5f",
    pool: [["bluegill", 22], ["pumpkinseed", 14], ["yellow-perch", 14], ["golden-shiner", 12], ["brown-bullhead", 10], ["white-crappie", 8], ["chain-pickerel", 6], ["largemouth-bass", 7], ["common-carp", 6], ["emperor-koi", 1]],
  },
  {
    id: "rush-river", name: "Rush River", permit: 150, kind: "river",
    blurb: "Cold, fast and loud. Trout water — read the current or go home wet.",
    shore: "bank", horizon: "#5f7d6a",
    pool: [["river-dace", 16], ["rainbow-trout", 15], ["brown-trout", 7], ["grayling", 6], ["smallmouth-bass", 13], ["walleye", 7], ["northern-pike", 8], ["freshwater-drum", 11], ["yellow-perch", 9], ["king-salmon", 3], ["silver-sturgeon", 1]],
  },
  {
    id: "stillwater", name: "Stillwater Lake", permit: 400, kind: "lake",
    blurb: "The lake that remembers. Everything released here is still here, growing.",
    shore: "dock", horizon: "#54707e",
    pool: [["mooneye", 10], ["lake-whitefish", 12], ["kokanee", 11], ["burbot", 8], ["channel-catfish", 10], ["largemouth-bass", 9], ["lake-trout", 8], ["bowfin", 6], ["longnose-gar", 6], ["muskellunge", 4], ["flathead-catfish", 3], ["ghost-koi", 1]],
  },
  {
    id: "open-sea", name: "The Open Sea", permit: 900, kind: "sea",
    blurb: "A hired boat, a long horizon, and fish that measure you back.",
    shore: "boat", horizon: "#3d6a8f",
    pool: [["mackerel", 18], ["flounder", 13], ["red-snapper", 12], ["sea-bass", 12], ["lionfish", 6], ["mahi-mahi", 9], ["yellowfin-tuna", 6], ["blue-marlin", 4], ["hammerhead", 4], ["oarfish", 1]],
  },
  {
    id: "midnight-reef", name: "Midnight Reef", permit: 1600, kind: "reef",
    blurb: "A black reef past the harbour lights. What bites here has never seen the sun.",
    shore: "boat", horizon: "#2c3e55",
    pool: [["lionfish", 14], ["flounder", 10], ["red-snapper", 11], ["sea-bass", 10], ["moray-eel", 13], ["anglerfish", 8], ["hammerhead", 6], ["oarfish", 2], ["goblin-shark", 1]],
  },
];
export const LOCATION_BY_ID = Object.fromEntries(LOCATIONS.map((l) => [l.id, l]));

/** A day's weather: rolled at dawn, sometimes shifting again at midday. */
export function rollWeather(rng) {
  const roll = rng.next();
  if (roll < 0.34) return "clear";
  if (roll < 0.58) return "overcast";
  if (roll < 0.78) return "rain";
  if (roll < 0.9) return "fog";
  return "storm";
}
