// data-gear.js — rods, baits and upgrades: the shop's shelves.
//
// Gear changes the cast (criterion: gear that changes the cast). A rod
// sets how far and how truly you can throw, and how much fish it can
// hold; a line sets the tension ceiling in a fight; a reel sets how
// fast line comes back; a bait bends the bite roll toward the fish
// that love it. Everything is bought with credits earned selling fish.

export const RODS = [
  { id: "bamboo", name: "Bamboo Pole", price: 0, power: 2.2, distance: 0.55, accuracy: 0.6, blurb: "A stick, a string, a start." },
  { id: "fibreglass", name: "Fibreglass Spinner", price: 120, power: 4, distance: 0.68, accuracy: 0.7, blurb: "Forgiving, springy, honest." },
  { id: "carbon", name: "Carbon Pro 7ft", price: 320, power: 7, distance: 0.8, accuracy: 0.8, blurb: "Feels a fish thinking about biting." },
  { id: "river-master", name: "River Master Fly Rod", price: 640, power: 9, distance: 0.88, accuracy: 0.9, blurb: "Places a fly on a coin at thirty paces." },
  { id: "lake-tamer", name: "Lake Tamer Heavy", price: 1100, power: 14, distance: 0.92, accuracy: 0.85, blurb: "Built for whatever lives under Stillwater." },
  { id: "sea-witch", name: "Sea Witch Trolling Rod", price: 1800, power: 22, distance: 1.0, accuracy: 0.88, blurb: "Bends double and asks for more." },
  { id: "abyssal", name: "Abyssal Sovereign", price: 3200, power: 34, distance: 1.05, accuracy: 0.95, blurb: "For the fish at the bottom of the map." },
  { id: "rememberer", name: "The Rememberer", price: 5500, power: 48, distance: 1.1, accuracy: 1.0, blurb: "One of a kind. The lake leans toward it." },
];
export const ROD_BY_ID = Object.fromEntries(RODS.map((r) => [r.id, r]));

// Baits are consumables: each has a number of casts in it. `loves` lists
// species ids whose bite weight doubles; `depths` lists the water layer
// the bait fishes best; bite is the general bite-rate multiplier.
export const BAITS = [
  { id: "bread", name: "Bread Crumb", price: 5, casts: 6, bite: 1.0, depths: ["surface", "mid"], loves: ["common-carp", "golden-shiner", "bluegill"], blurb: "Pond fish cannot say no." },
  { id: "worm", name: "Garden Worms", price: 12, casts: 6, bite: 1.1, depths: ["mid", "deep"], loves: ["yellow-perch", "brown-bullhead", "channel-catfish", "rainbow-trout"], blurb: "The original argument." },
  { id: "spinner", name: "Silver Spinner", price: 30, casts: 8, bite: 1.05, depths: ["surface", "mid"], loves: ["rainbow-trout", "smallmouth-bass", "northern-pike", "mackerel"], blurb: "Flash that calls predators from cover." },
  { id: "fly", name: "Hand-Tied Flies", price: 45, casts: 8, bite: 1.0, depths: ["surface"], loves: ["grayling", "brown-trout", "kokanee", "pumpkinseed"], blurb: "For fish that read the menu carefully." },
  { id: "jig", name: "Deep Jig", price: 55, casts: 8, bite: 1.05, depths: ["deep"], loves: ["walleye", "lake-trout", "burbot", "flounder"], blurb: "Knocks on the cellar door." },
  { id: "livebait", name: "Live Shiners", price: 80, casts: 5, bite: 1.25, depths: ["mid", "deep"], loves: ["muskellunge", "flathead-catfish", "bowfin", "largemouth-bass"], blurb: "Nothing argues like the real thing." },
  { id: "squid", name: "Squid Strips", price: 95, casts: 6, bite: 1.15, depths: ["mid", "deep"], loves: ["red-snapper", "sea-bass", "moray-eel", "hammerhead"], blurb: "The sea's favourite smell." },
  { id: "glow", name: "Glow Lures", price: 130, casts: 6, bite: 1.1, depths: ["deep"], loves: ["anglerfish", "goblin-shark", "oarfish", "ghost-koi", "mooneye"], blurb: "A small false moon, far below." },
  { id: "chum", name: "Chum Bucket", price: 160, casts: 4, bite: 1.5, depths: ["surface", "mid"], loves: ["mahi-mahi", "yellowfin-tuna", "blue-marlin", "hammerhead"], blurb: "Announces dinner to the whole horizon." },
  { id: "golden-fly", name: "The Golden Fly", price: 400, casts: 10, bite: 1.2, depths: ["surface", "mid", "deep"], loves: ["emperor-koi", "ghost-koi", "silver-sturgeon"], blurb: "Tied for exactly three fish in the world." },
];
export const BAIT_BY_ID = Object.fromEntries(BAITS.map((b) => [b.id, b]));

// One-time upgrades. line: tension ceiling multiplier. reel: line
// recovery speed. net: widens the safe tension band. sonar: fish
// shadows show a species-tinted hint. lantern: night bite bonus.
// creel: how many fish a day can hold before the day must end.
export const UPGRADES = [
  { id: "line2", name: "Braided Line 20lb", price: 150, blurb: "Tension ceiling +40%. Fewer snapped heartbreaks." },
  { id: "line3", name: "Braided Line 50lb", price: 600, blurb: "Tension ceiling +100%. Shark-rated.", needs: "line2" },
  { id: "reel2", name: "Smooth-Drag Reel", price: 350, blurb: "Reel in 35% faster; drag slips instead of snapping." },
  { id: "net", name: "Wide Landing Net", price: 280, blurb: "The safe tension band grows by a third." },
  { id: "sonar", name: "Pocket Sonar", price: 750, blurb: "Shadows under the water hint at what they are." },
  { id: "lantern", name: "Storm Lantern", price: 420, blurb: "Night fishing bites 30% more; the moths approve." },
];
export const UPGRADE_BY_ID = Object.fromEntries(UPGRADES.map((u) => [u.id, u]));
