// main.js — boot, the frame loop, and the actions every screen shares.
//
// Screens: title, game, and the overlays shop / almanac / stats /
// help, plus the day summary. The world only steps while the game
// screen is bare or the title is up (so panels truly pause the
// water); rendering always draws the scene first, then the screen's
// own layer, then toasts.

import { WIDTH, HEIGHT, STEP, DAY_END } from "./config.js";
import { Rng, hashSeed } from "./rng.js";
import { newGame, loadGame, saveGame, clearSave, endDay } from "./state.js";
import { World, PHASE_IDLE, PHASE_CAUGHT } from "./world.js";
import { BAITS } from "./data-gear.js";
import { buyRod, buyBait, buyUpgrade, buyPermit } from "./shop.js";
import { drawScene } from "./render.js";
import {
  Interface, drawHUD, drawCastUI, drawCatchPanel, drawTitle,
  drawShop, drawAlmanac, drawStats, drawSummary, drawHelp, drawToasts,
} from "./ui.js";
import { Input } from "./input.js";
import { sfx, unlockAudio, setMuted } from "./audio.js";
import { stageShot } from "./shots.js";
import { Pilot } from "./autoplay.js";

const params = new URLSearchParams(location.search);
const SHOT = params.get("shot");
const AUTO = params.get("auto") === "1";
const SEED = Number(params.get("seed") ?? 7) || 7;
const MODE = SHOT ? "shot" : AUTO ? "auto" : "play";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const statusEl = document.getElementById("status");
const ui = new Interface();

let state;
let world;
let screen = "title";
let hasSave = false;
let toasts = [];
let catchPreview = null;
let pressHeld = false;
let pilot = null;

function makeWorld() {
  return new World(state, new Rng(hashSeed(`play-${state.seed}`)));
}

function toast(text) {
  toasts.push({ text, ttl: 3.6 });
  statusEl.textContent = text;
}

function save() {
  if (MODE === "play") saveGame(state);
}

const act = {
  open(name) { screen = name; sfx.click(); },
  close() { screen = screen === "summary" ? "game" : "game"; sfx.click(); save(); },
  endDay() {
    if (world.phase !== PHASE_IDLE) return;
    endDay(state);
    screen = "summary";
    sfx.coin();
    save();
  },
  newGame() {
    clearSave();
    state = MODE === "play" ? newGame((Date.now() % 100000) + 1) : newGame(SEED);
    world = makeWorld();
    hasSave = false;
    screen = "game";
    toast("Day 1 on Millpond. The water is waiting.");
    save();
  },
  continueGame() { screen = "game"; sfx.click(); },
  buyRod(id) { report(buyRod(state, id), "Rod in hand."); },
  buyBait(id) { report(buyBait(state, id), "Bait loaded."); },
  buyUpgrade(id) { report(buyUpgrade(state, id), "Upgrade fitted."); },
  buyPermit(id) {
    const wasHere = state.locationId;
    const result = buyPermit(state, id);
    if (result.ok && state.locationId !== wasHere) world.refreshShadows();
    report(result, "Travelling…");
  },
  resolveCatch(keep) {
    const preview = catchPreview;
    const result = world.resolveCatch(keep);
    catchPreview = null;
    if (!result) return;
    if (keep) {
      sfx.coin();
      if (preview && preview.isNewSpecies) toast("★ New species for the almanac!");
    } else {
      sfx.splash();
      if (result.memoryRecord) toast(`★ The lake will remember ${result.memoryRecord.name}.`);
    }
    for (const quest of result.finishedQuests) { toast(`Quest done: ${quest.text} (+${quest.reward} c)`); sfx.quest(); }
    if (result.rivalBeaten) toast(`RIVAL MARK TAKEN from ${result.rivalBeaten.angler}! (+${result.rivalBeaten.reward} c)`);
    save();
  },
};

function report(result, okText) {
  if (result.ok) { sfx.coin(); toast(okText); save(); }
  else toast(result.reason);
}

function cycleBait() {
  const owned = BAITS.filter((b) => (state.baitStock[b.id] ?? 0) > 0);
  if (owned.length === 0) { toast("No bait left — visit the tackle shop."); return; }
  const idx = owned.findIndex((b) => b.id === state.baitId);
  state.baitId = owned[(idx + 1) % owned.length].id;
  toast(`Bait: ${owned[(idx + 1) % owned.length].name}`);
}

// ————————————————————— Events from the world —————————————————————

function drainEvents() {
  for (const event of world.events.splice(0)) {
    switch (event.type) {
      case "bite":
        sfx.bite();
        statusEl.textContent = "A bite! Strike now!";
        break;
      case "hooked":
        sfx.hooked();
        statusEl.textContent = event.memory ? `It's ${event.memory.name} — the one you released!` : "Hooked!";
        break;
      case "landed": {
        sfx.land();
        const record = state.records[event.caught.speciesId];
        catchPreview = {
          isNewSpecies: !record,
          wouldBeRecord: !!record && event.caught.kg > record.biggest,
        };
        statusEl.textContent = "Landed! Keep it, or release it to the lake's memory?";
        break;
      }
      case "escaped":
        sfx.escaped();
        toast("It threw the hook…");
        break;
      case "snapped":
        sfx.snap();
        toast("The line snapped!");
        break;
      case "spooked":
        statusEl.textContent = "It spooked and melted away.";
        break;
      case "no-bait":
        toast(world.note);
        break;
      default:
        break;
    }
  }
}

// ——————————————————————————— Input ———————————————————————————

const input = new Input(canvas, {
  press(x, y) {
    unlockAudio();
    if (screen !== "game") {
      if (x !== null) ui.click(x, y);
      return;
    }
    if (world.phase === PHASE_CAUGHT) {
      if (x !== null) ui.click(x, y);
      return;
    }
    if (x !== null && ui.click(x, y)) return;
    pressHeld = true;
    if (world.press()) {
      if (world.phase === "meter") sfx.cast();
      world.note = "";
    }
  },
  release() { pressHeld = false; },
  hover(x, y) { ui.hover = { x, y }; },
  key(code) {
    if (code === "KeyM") { state.muted = !state.muted; setMuted(state.muted); return; }
    if (screen !== "game") {
      if (code === "Escape" && screen !== "title" && screen !== "summary") screen = "game";
      return;
    }
    if (world.phase === PHASE_CAUGHT) {
      if (code === "KeyK") act.resolveCatch(true);
      if (code === "KeyR") act.resolveCatch(false);
      return;
    }
    if (code === "KeyB") cycleBait();
    if (code === "Escape") screen = "game";
  },
});

// ——————————————————————————— Boot ———————————————————————————

if (MODE === "shot") {
  const staged = stageShot(SHOT, SEED);
  state = staged.state;
  world = staged.world;
  screen = staged.screen;
} else {
  const loaded = MODE === "play" ? loadGame() : null;
  hasSave = !!loaded;
  state = loaded ?? newGame(SEED);
  if (!loaded) {
    // The boot state is only the title's backdrop (a new game replaces
    // it wholesale): give the title a fair morning to stand in front of.
    state.hour = 9.5;
    state.weather = "clear";
  }
  world = makeWorld();
  screen = "title";
  if (MODE === "auto") {
    pilot = new Pilot(() => ({ screen, state, world, act }));
    // The headless harness gets few animation frames, so the pilot
    // plays its whole verification run synchronously here, in fixed
    // steps, before the first frame is ever drawn.
    let guard = 0;
    while (!pilot.finished && guard < 500000) {
      pilot.step();
      world.step(STEP, { reel: pilot.reel });
      drainEvents();
      if (screen === "game" && world.phase === PHASE_IDLE && state.hour >= DAY_END) act.endDay();
      if (pilot.allDone()) pilot.finish(statusEl);
      guard += 1;
    }
    if (!pilot.finished) pilot.finish(statusEl);
  }
}
setMuted(state.muted);

// ——————————————————————————— Loop ———————————————————————————

let last = performance.now();
let accumulator = 0;
let elapsed = 0;

function frame(now) {
  requestAnimationFrame(frame);
  let dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (MODE === "shot") dt = 0; // staged frames are frozen; the pose is the picture
  elapsed += dt;

  if (pilot) {
    pilot.step();
    if (pilot.finished) { /* keep rendering the final state */ }
    else if (pilot.allDone() || pilot.frames > 60 * 300) pilot.finish(statusEl);
  }

  const worldRuns = screen === "game" || screen === "title";
  if (worldRuns && MODE !== "shot") {
    accumulator += dt * (MODE === "auto" ? 3 : 1);
    while (accumulator >= STEP) {
      accumulator -= STEP;
      const reel = pilot ? pilot.reel : pressHeld;
      world.step(STEP, { reel: screen === "game" && reel });
    }
    drainEvents();
    if (screen === "game" && world.phase === PHASE_IDLE && state.hour >= DAY_END) act.endDay();
  }

  for (const t of toasts) t.ttl -= dt;
  toasts = toasts.filter((t) => t.ttl > 0);

  // ——— Render ———
  ui.beginFrame();
  drawScene(ctx, state, world, MODE === "shot" ? 1.35 : elapsed);
  if (screen === "title") {
    drawTitle(ctx, state, ui, act, hasSave);
  } else {
    drawHUD(ctx, state, world, ui, act);
    drawCastUI(ctx, state, world, ui, act);
    if (world.phase === PHASE_CAUGHT && screen === "game") drawCatchPanel(ctx, state, world, ui, act, catchPreview);
    if (screen === "shop") drawShop(ctx, state, ui, act);
    if (screen === "almanac") drawAlmanac(ctx, state, ui, act);
    if (screen === "stats") drawStats(ctx, state, ui, act);
    if (screen === "summary") drawSummary(ctx, state, ui, act);
    if (screen === "help") drawHelp(ctx, state, ui, act);
  }
  drawToasts(ctx, toasts);
}
requestAnimationFrame(frame);
