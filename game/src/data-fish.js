// data-fish.js — the 44 species of STILLWATER.
//
// One row per species, expanded by makeSpecies() into the full record the
// rest of the game reads. Columns of a row:
//   [id, name, rarity, minKg, maxKg, creditsPerKg, bodyColour, pattern,
//    tail, fightStyle, [dawn, day, dusk, night] activity, depth, almanac line]
//
// rarity: 0 common, 1 uncommon, 2 rare, 3 epic, 4 legendary.
// pattern: plain | stripes | spots | band | mottled | glow (glow is drawn
// lit from within — the night fish). tail: fork | round | fan | eel |
// shark | moon. fightStyle names how the fish behaves on the line; the
// fight itself lives in world.js. depth: where in the water column the
// fish cruises, which is where its shadow is drawn and how far you cast.

export const RARITY_NAMES = ["Common", "Uncommon", "Rare", "Epic", "Legendary"];
export const RARITY_COLOURS = ["#9fb7c9", "#7fd08a", "#6ab0ff", "#c792ff", "#ffc44d"];

const ROWS = [
  // ——— Millpond ———
  ["bluegill", "Bluegill", 0, 0.05, 0.6, 40, "#4a7fa5", "band", "round", "steady", [2, 3, 2, 0], "mid", "The pond's handshake. Everyone's first fish."],
  ["pumpkinseed", "Pumpkinseed Sunfish", 0, 0.05, 0.5, 45, "#d98a3d", "spots", "fan", "steady", [3, 3, 1, 0], "surface", "A coin of orange fire that fights above its weight."],
  ["yellow-perch", "Yellow Perch", 0, 0.05, 0.8, 55, "#c9a227", "stripes", "fork", "steady", [2, 3, 2, 1], "mid", "Striped, schooling, and always hungry at noon."],
  ["golden-shiner", "Golden Shiner", 0, 0.02, 0.2, 25, "#d9c26a", "plain", "fork", "steady", [2, 3, 2, 0], "surface", "Bait-sized glitter. The big fish follow these."],
  ["brown-bullhead", "Brown Bullhead", 0, 0.2, 1.5, 50, "#5d4a36", "mottled", "round", "diver", [0, 1, 2, 3], "deep", "Whiskered bottom-dweller; bites hardest after dark."],
  ["white-crappie", "White Crappie", 1, 0.1, 1.2, 70, "#b9c4c9", "mottled", "fan", "steady", [3, 1, 3, 1], "mid", "Silver paper-thin slabs that gather at first light."],
  ["chain-pickerel", "Chain Pickerel", 1, 0.4, 2.5, 80, "#5f7d3a", "mottled", "round", "thrasher", [2, 2, 2, 0], "mid", "A green ambush with a chain-link hide and teeth."],
  ["largemouth-bass", "Largemouth Bass", 1, 0.3, 4.5, 90, "#5c7a3f", "band", "round", "thrasher", [3, 2, 3, 1], "mid", "Jumps, shakes, and throws hooks for a living."],
  ["common-carp", "Common Carp", 0, 1, 12, 35, "#a67c44", "plain", "fork", "diver", [1, 2, 2, 2], "deep", "Slow to bite, impossible to hurry once hooked."],
  ["emperor-koi", "Emperor Koi", 4, 2, 9, 900, "#e8e3d5", "spots", "fan", "steady", [3, 1, 2, 0], "surface", "Fifty years old and white as a rumour. The pond keeps it like a secret."],
  // ——— Rush River ———
  ["river-dace", "River Dace", 0, 0.02, 0.15, 20, "#a8b0a2", "plain", "fork", "steady", [2, 3, 2, 0], "surface", "A minnow with a racing stripe, gone in a blink."],
  ["rainbow-trout", "Rainbow Trout", 1, 0.2, 3, 110, "#7fa3b8", "spots", "fork", "runner", [3, 2, 2, 0], "mid", "A pink ribbon that runs upstream against the world."],
  ["brown-trout", "Brown Trout", 2, 0.3, 5, 160, "#8a6b42", "spots", "fork", "runner", [2, 0, 3, 2], "mid", "Wary, golden, and almost never fooled twice."],
  ["grayling", "Arctic Grayling", 2, 0.2, 1.5, 180, "#8e97b8", "spots", "fan", "steady", [3, 2, 1, 0], "surface", "Sails through the current on a violet dorsal fin."],
  ["smallmouth-bass", "Smallmouth Bass", 1, 0.2, 3, 100, "#96784a", "stripes", "round", "thrasher", [2, 3, 2, 0], "mid", "Bronze muscle; pound for pound the river's hardest fight."],
  ["walleye", "Walleye", 2, 0.5, 6, 170, "#7d7a4f", "mottled", "fork", "diver", [1, 0, 3, 3], "deep", "Glass-eyed night hunter of the deep runs."],
  ["northern-pike", "Northern Pike", 2, 1, 10, 150, "#66783c", "spots", "round", "thrasher", [2, 2, 2, 1], "mid", "A torpedo of teeth that hits like a slammed door."],
  ["freshwater-drum", "Freshwater Drum", 0, 0.5, 8, 45, "#9aa0a4", "plain", "round", "diver", [1, 2, 2, 2], "deep", "Grumbles on the bottom and pulls like a plough."],
  ["king-salmon", "King Salmon", 3, 3, 18, 320, "#b87a6a", "spots", "fork", "runner", [3, 1, 2, 0], "mid", "Runs the river once, at the end of everything, and means it."],
  ["silver-sturgeon", "Silver Sturgeon", 4, 10, 60, 700, "#b9bcbe", "plain", "shark", "diver", [0, 1, 1, 3], "deep", "Older than the bridge it swims under. Unhurryable."],
  // ——— Stillwater Lake ———
  ["muskellunge", "Muskellunge", 3, 3, 20, 300, "#77894f", "stripes", "round", "brute", [3, 1, 3, 1], "mid", "The fish of ten thousand casts. This lake keeps one throne."],
  ["lake-trout", "Lake Trout", 2, 1, 12, 190, "#5d6d5a", "spots", "fork", "diver", [2, 1, 2, 2], "deep", "A cold-water ghost from the lake's black cellar."],
  ["kokanee", "Kokanee Salmon", 1, 0.2, 1.5, 120, "#a34d5e", "plain", "fork", "runner", [3, 2, 1, 0], "mid", "Turns wedding-red and silver-bright in the shallows."],
  ["burbot", "Burbot", 1, 0.5, 5, 95, "#6e5b40", "mottled", "eel", "diver", [0, 0, 1, 3], "deep", "An eel in a cod's coat; only hunts the true dark."],
  ["bowfin", "Bowfin", 2, 1, 6, 130, "#4f6142", "mottled", "eel", "thrasher", [1, 1, 3, 2], "mid", "A living fossil that breathes air and breaks tackle."],
  ["longnose-gar", "Longnose Gar", 2, 1, 8, 140, "#8b8a6d", "spots", "eel", "thrasher", [1, 2, 3, 1], "surface", "Armour scales and a beak full of needles."],
  ["channel-catfish", "Channel Catfish", 1, 0.5, 9, 85, "#6d7b8a", "spots", "fork", "diver", [0, 1, 2, 3], "deep", "Fork-tailed and whiskered; the night shift foreman."],
  ["flathead-catfish", "Flathead Catfish", 3, 2, 25, 210, "#7a6248", "mottled", "round", "brute", [0, 0, 1, 3], "deep", "An ambush with a mouth like a suitcase. It eats the other entries."],
  ["lake-whitefish", "Lake Whitefish", 0, 0.3, 3, 75, "#c3ccd1", "plain", "fork", "steady", [3, 2, 1, 0], "deep", "Pale, schooling, and sweet over a winter fire."],
  ["mooneye", "Mooneye", 0, 0.1, 0.8, 60, "#c9cdd6", "plain", "fork", "steady", [0, 0, 2, 3], "surface", "All silver and enormous eyes, rising to the moon."],
  ["ghost-koi", "The Ghost of Stillwater", 4, 4, 14, 1200, "#f2e7c8", "glow", "fan", "brute", [0, 0, 1, 3], "mid", "Released in 1962 and never kept since. The lake's whole memory in one fish."],
  // ——— Open Sea ———
  ["mackerel", "Atlantic Mackerel", 0, 0.1, 0.9, 65, "#3f6d8e", "stripes", "fork", "runner", [3, 3, 2, 0], "surface", "Tiger-striped and frantic in a silver crowd."],
  ["flounder", "Winter Flounder", 0, 0.3, 3, 80, "#7d6a4f", "mottled", "moon", "steady", [1, 2, 2, 1], "deep", "Both eyes on one side, all patience on the other."],
  ["red-snapper", "Red Snapper", 1, 0.5, 8, 150, "#b84a4a", "plain", "fork", "diver", [2, 2, 2, 1], "deep", "Rose-red and stubborn over the reefs."],
  ["sea-bass", "European Sea Bass", 1, 0.4, 6, 140, "#93a5ad", "plain", "fork", "thrasher", [3, 2, 3, 1], "mid", "Silver lightning in the surf line."],
  ["mahi-mahi", "Mahi-Mahi", 2, 2, 15, 240, "#3fae6a", "spots", "fork", "runner", [3, 3, 1, 0], "surface", "A green-and-gold rocket that jumps for the horizon."],
  ["yellowfin-tuna", "Yellowfin Tuna", 3, 5, 40, 380, "#39597a", "band", "fork", "runner", [3, 2, 1, 0], "mid", "A warm-blooded torpedo; the reel screams or the line parts."],
  ["blue-marlin", "Blue Marlin", 3, 20, 120, 500, "#2e4a7d", "band", "shark", "brute", [2, 3, 1, 0], "surface", "A bill, a sail, and four hundred metres of opinion."],
  ["hammerhead", "Hammerhead Shark", 3, 15, 90, 420, "#7e8894", "plain", "shark", "brute", [1, 1, 2, 3], "mid", "It does not run from the boat. It inspects it."],
  ["oarfish", "Oarfish", 4, 8, 36, 1000, "#c8ccd4", "band", "eel", "steady", [0, 0, 0, 3], "deep", "A ribbon of mirror from the trench. Sailors called it a sea serpent, and were nearly right."],
  // ——— Midnight Reef ———
  ["moray-eel", "Green Moray", 2, 1, 9, 170, "#4d7d4a", "mottled", "eel", "thrasher", [0, 0, 1, 3], "deep", "A green knot of muscle that ties itself to the reef."],
  ["lionfish", "Lionfish", 1, 0.1, 1.2, 110, "#a34d3d", "stripes", "fan", "steady", [0, 1, 2, 3], "mid", "Beautiful, venomous, and in no hurry whatsoever."],
  ["anglerfish", "Deep Anglerfish", 3, 0.5, 7, 350, "#4a4458", "glow", "round", "diver", [0, 0, 0, 3], "deep", "It fishes for you, with a lantern of its own."],
  ["goblin-shark", "Goblin Shark", 4, 10, 60, 1100, "#c49aa8", "plain", "shark", "brute", [0, 0, 0, 3], "deep", "Pink, ancient, and never photographed alive by anyone who kept the camera."],
];

/** Expand one compact row into the full species record. */
function makeSpecies(row) {
  const [id, name, rarity, minW, maxW, price, body, pattern, tail, style, times, depth, desc] = row;
  return {
    id, name, rarity, minW, maxW, price, body, pattern, tail, style, times, depth, desc,
    // Fight numbers derived from size and style, tuned in world.js.
    power: Math.cbrt(maxW) * (style === "brute" ? 1.5 : style === "steady" ? 0.7 : 1.0),
  };
}

export const FISH = ROWS.map(makeSpecies);
export const FISH_BY_ID = Object.fromEntries(FISH.map((f) => [f.id, f]));
export const SPECIES_COUNT = FISH.length;
