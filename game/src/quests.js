// quests.js — the day's work: three daily quests dealt each morning,
// and the rival marks — one standing challenge per water, set by the
// angler who was there before you.
//
// Quests are plain data with a `kind`; onCatch() below is the single
// place progress is counted, fed by world.js with a catch event:
// {speciesId, kg, rarity, locationId, hour, released, memoryId}.
// Rivals are beaten by landing their signature species heavier than
// their mark at their water; the reward is paid on the spot.

import { FISH, FISH_BY_ID } from "./data-fish.js";
import { LOCATIONS, LOCATION_BY_ID } from "./data-world.js";

export const RIVALS = {
  millpond: { angler: "Widow Hart", speciesId: "common-carp", kg: 9.5, reward: 220 },
  "rush-river": { angler: "Young Tomas", speciesId: "brown-trout", kg: 3.8, reward: 420 },
  stillwater: { angler: "The Deacon", speciesId: "muskellunge", kg: 14.5, reward: 900 },
  "open-sea": { angler: "Captain Reyes", speciesId: "blue-marlin", kg: 74, reward: 1400 },
  "midnight-reef": { angler: "No-Night Nia", speciesId: "moray-eel", kg: 6.8, reward: 1100 },
};

/** Species the player could plausibly be sent after today. */
function catchableSpecies(state) {
  const ids = new Set();
  for (const locId of state.permits) {
    for (const [speciesId] of LOCATION_BY_ID[locId].pool) ids.add(speciesId);
  }
  return FISH.filter((f) => ids.has(f.id) && f.rarity <= 2);
}

/** Deal the day's three quests, scaled a little by the day number. */
export function genDailyQuests(state, rng) {
  const species = catchableSpecies(state);
  const quests = [];
  const used = new Set();
  const addQuest = (quest) => {
    if (quest && !used.has(quest.text)) {
      used.add(quest.text);
      quests.push(quest);
    }
  };
  const scale = 1 + Math.min(2, (state.day - 1) * 0.15);

  const s1 = rng.pick(species);
  const countTarget = rng.int(2, 4);
  addQuest({
    kind: "species-count", speciesId: s1.id, target: countTarget, progress: 0, done: false,
    reward: Math.round(40 * scale * (1 + s1.rarity * 0.5)),
    text: `Catch ${countTarget} ${s1.name}`,
  });

  const s2 = rng.pick(species);
  const kgTarget = Math.round((s2.minW + (s2.maxW - s2.minW) * 0.55) * 10) / 10;
  addQuest({
    kind: "species-weight", speciesId: s2.id, target: kgTarget, progress: 0, done: false,
    reward: Math.round(70 * scale * (1 + s2.rarity * 0.6)),
    text: `Land a ${s2.name} over ${kgTarget} kg`,
  });

  const third = rng.int(0, 3);
  if (third === 0) {
    const target = rng.int(2, 3);
    addQuest({ kind: "release", target, progress: 0, done: false, reward: Math.round(55 * scale), text: `Release ${target} fish back to the water` });
  } else if (third === 1) {
    const target = Math.round(8 * scale);
    addQuest({ kind: "total-weight", target, progress: 0, done: false, reward: Math.round(60 * scale), text: `Bring in ${target} kg of fish` });
  } else if (third === 2) {
    const loc = LOCATION_BY_ID[rng.pick(state.permits)];
    const target = rng.int(3, 5);
    addQuest({ kind: "location-count", locationId: loc.id, target, progress: 0, done: false, reward: Math.round(65 * scale), text: `Catch ${target} fish at ${loc.name}` });
  } else {
    const target = rng.int(2, 3);
    addQuest({ kind: "night-count", target, progress: 0, done: false, reward: Math.round(75 * scale), text: `Catch ${target} fish after dark` });
  }
  return quests.slice(0, 3);
}

/** Count one catch (kept or released) toward the quests. Returns quests completed by it. */
export function onCatch(state, evt) {
  const finished = [];
  for (const quest of state.quests) {
    if (quest.done) continue;
    let advanced = false;
    switch (quest.kind) {
      case "species-count":
        if (evt.speciesId === quest.speciesId) { quest.progress += 1; advanced = true; }
        break;
      case "species-weight":
        if (evt.speciesId === quest.speciesId && evt.kg >= quest.target) { quest.progress = quest.target; advanced = true; }
        break;
      case "release":
        if (evt.released) { quest.progress += 1; advanced = true; }
        break;
      case "total-weight":
        quest.progress = Math.round((quest.progress + evt.kg) * 10) / 10;
        advanced = true;
        break;
      case "location-count":
        if (evt.locationId === quest.locationId) { quest.progress += 1; advanced = true; }
        break;
      case "night-count":
        if (evt.hour >= 20 || evt.hour < 5) { quest.progress += 1; advanced = true; }
        break;
      default:
        break;
    }
    if (advanced && quest.progress >= quest.target) {
      quest.done = true;
      state.money += quest.reward;
      state.dayStats.questsDone += 1;
      state.totals.questsDone += 1;
      finished.push(quest);
    }
  }
  return finished;
}

/**
 * Check a landed fish against the standing rival mark at its water.
 * Returns the rival record when this catch takes the mark.
 */
export function checkRival(state, evt) {
  const rival = RIVALS[evt.locationId];
  if (!rival || state.rivalsBeaten[evt.locationId]) return null;
  if (evt.speciesId === rival.speciesId && evt.kg > rival.kg) {
    state.rivalsBeaten[evt.locationId] = true;
    state.money += rival.reward;
    return rival;
  }
  return null;
}

/** Short label for a quest's progress, e.g. "2/3" or "5.5/8 kg". */
export function questProgressLabel(quest) {
  if (quest.kind === "species-weight") return quest.done ? "done" : `needs ${quest.target} kg`;
  if (quest.kind === "total-weight") return `${quest.progress}/${quest.target} kg`;
  return `${Math.min(quest.progress, quest.target)}/${quest.target}`;
}

export { FISH_BY_ID, LOCATIONS };
