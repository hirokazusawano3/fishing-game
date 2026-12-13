// ui.js — everything drawn over the water: the HUD, the cast and fight
// meters, the catch panel, and the full screens (title, tackle shop,
// almanac, statistics, day summary, help).
//
// Buttons are immediate-mode: every frame the draw code registers the
// rectangles it painted into ui.buttons, and input.js asks the same
// list about a click. There is no DOM but the canvas and the status
// line, so the game plays identically in the browser, in the hosted
// build, and in the screenshot scenes.

import { WIDTH, HEIGHT } from "./config.js";
import { FISH, FISH_BY_ID, RARITY_NAMES, RARITY_COLOURS } from "./data-fish.js";
import { LOCATIONS, LOCATION_BY_ID, WEATHER_BY_ID } from "./data-world.js";
import { RODS, BAITS, UPGRADES, BAIT_BY_ID, ROD_BY_ID } from "./data-gear.js";
import { tackleStats } from "./shop.js";
import { speciesCaught, completionPct, biggestEver } from "./almanac.js";
import { memoryAt, daysFree } from "./memory.js";
import { questProgressLabel, RIVALS } from "./quests.js";
import { drawFish } from "./render-fish.js";
import { PHASE_METER, PHASE_AIM, PHASE_WAIT, PHASE_BITE, PHASE_FIGHT, PHASE_CAUGHT } from "./world.js";

export class Interface {
  constructor() {
    this.buttons = [];
    this.hover = null;
  }
  beginFrame() {
    this.buttons = [];
  }
  /** Paint a button and register its rectangle for input.js. */
  button(ctx, x, y, w, h, label, opts = {}) {
    const disabled = opts.disabled ?? false;
    const hot = this.hover && this.hover.x >= x && this.hover.x <= x + w && this.hover.y >= y && this.hover.y <= y + h;
    ctx.fillStyle = disabled ? "rgba(40,48,58,0.85)" : hot ? (opts.colour ?? "#2e6da4") : (opts.colour ?? "#1d3a52");
    roundRect(ctx, x, y, w, h, 8);
    ctx.fill();
    ctx.strokeStyle = disabled ? "rgba(255,255,255,0.12)" : "rgba(255,255,255,0.4)";
    ctx.lineWidth = 1.2;
    roundRect(ctx, x, y, w, h, 8);
    ctx.stroke();
    ctx.fillStyle = disabled ? "rgba(255,255,255,0.4)" : "#f2f7fb";
    ctx.font = `${opts.bold ? "700 " : ""}${opts.size ?? 15}px system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, x + w / 2, y + h / 2 + 1, w - 10);
    ctx.textBaseline = "alphabetic";
    if (!disabled && opts.action) this.buttons.push({ x, y, w, h, action: opts.action });
    return hot;
  }
  /** Run the action under a point, if any. Returns true when a button took it. */
  click(x, y) {
    for (let i = this.buttons.length - 1; i >= 0; i -= 1) {
      const b = this.buttons[i];
      if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
        b.action();
        return true;
      }
    }
    return false;
  }
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function panel(ctx, x, y, w, h, fill = "rgba(10,20,32,0.88)") {
  ctx.fillStyle = fill;
  roundRect(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = "rgba(160,200,235,0.35)";
  ctx.lineWidth = 1.4;
  roundRect(ctx, x, y, w, h, 14);
  ctx.stroke();
}

export function text(ctx, str, x, y, opts = {}) {
  ctx.fillStyle = opts.colour ?? "#eaf3fa";
  ctx.font = `${opts.bold ? "700 " : ""}${opts.size ?? 16}px ${opts.font ?? "system-ui, sans-serif"}`;
  ctx.textAlign = opts.align ?? "left";
  ctx.fillText(str, x, y, opts.max ?? undefined);
}

export function clockLabel(hour) {
  const h = Math.floor(hour) % 24;
  const m = Math.floor((hour - Math.floor(hour)) * 60);
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function kgLabel(kg) {
  return kg < 1 ? `${Math.round(kg * 1000)} g` : `${kg.toFixed(kg >= 20 ? 0 : 1)} kg`;
}

// ——————————————————————————————— HUD ———————————————————————————————

export function drawHUD(ctx, state, world, ui, act) {
  // Top bar.
  ctx.fillStyle = "rgba(8,16,26,0.78)";
  ctx.fillRect(0, 0, WIDTH, 52);
  const loc = LOCATION_BY_ID[state.locationId];
  const weather = WEATHER_BY_ID[state.weather];
  text(ctx, loc.name, 18, 34, { size: 21, bold: true });
  text(ctx, `Day ${state.day} · ${clockLabel(state.hour)} · ${weather.name}`, 18 + ctx.measureText(loc.name).width + 34, 34, { size: 16, colour: "#b9d2e4" });
  const creelValue = state.creel.reduce((sum, f) => sum + f.value, 0);
  text(ctx, `${state.money} c`, WIDTH - 18, 34, { size: 20, bold: true, align: "right", colour: "#ffd97a" });
  text(ctx, `Creel ${state.creel.length} fish · ≈${creelValue} c`, WIDTH - 130, 34, { size: 14, align: "right", colour: "#b9d2e4" });
  // Quest tracker, right side.
  let qy = 66;
  for (const quest of state.quests) {
    ctx.fillStyle = "rgba(8,16,26,0.62)";
    roundRect(ctx, WIDTH - 316, qy, 300, 30, 7);
    ctx.fill();
    text(ctx, quest.done ? `✓ ${quest.text}` : `${quest.text} — ${questProgressLabel(quest)}`, WIDTH - 304, qy + 20, {
      size: 13.5, colour: quest.done ? "#8fe3a0" : "#d7e6f2", max: 276,
    });
    qy += 36;
  }
  const here = memoryAt(state, state.locationId);
  if (here.length) {
    ctx.fillStyle = "rgba(46,32,6,0.72)";
    roundRect(ctx, WIDTH - 316, qy + 2, 300, 30, 7);
    ctx.fill();
    text(ctx, `★ The lake remembers ${here.length} fish here`, WIDTH - 304, qy + 22, { size: 13.5, colour: "#ffd97a" });
  }
  // Bottom-left: tackle in hand.
  const bait = BAIT_BY_ID[state.baitId];
  const rod = ROD_BY_ID[state.rodId];
  ctx.fillStyle = "rgba(8,16,26,0.62)";
  roundRect(ctx, 14, HEIGHT - 84, 356, 70, 9);
  ctx.fill();
  text(ctx, rod.name, 28, HEIGHT - 58, { size: 15, bold: true });
  text(ctx, `Bait: ${bait.name} × ${state.baitStock[state.baitId] ?? 0}   [B] change`, 28, HEIGHT - 34, { size: 14, colour: "#b9d2e4" });
  // Bottom-right: screen buttons.
  const bw = 104;
  ui.button(ctx, WIDTH - 18 - bw, HEIGHT - 62, bw, 44, "End Day", { action: act.endDay });
  ui.button(ctx, WIDTH - 30 - bw * 2, HEIGHT - 62, bw, 44, "Stats", { action: () => act.open("stats") });
  ui.button(ctx, WIDTH - 42 - bw * 3, HEIGHT - 62, bw, 44, "Almanac", { action: () => act.open("almanac") });
  ui.button(ctx, WIDTH - 54 - bw * 4, HEIGHT - 62, bw, 44, "Tackle Shop", { action: () => act.open("shop") });
  if (world.note) text(ctx, world.note, WIDTH / 2, HEIGHT - 26, { size: 15, align: "center", colour: "#ffd97a" });
}

// ———————————————————————— Cast & fight meters ————————————————————————

export function drawCastUI(ctx, state, world, ui, act) {
  const cx = WIDTH / 2;
  if (world.phase === PHASE_METER) {
    panel(ctx, cx - 210, HEIGHT - 170, 420, 64);
    text(ctx, "CAST — press SPACE / click to lock the power", cx, HEIGHT - 140, { align: "center", size: 14, colour: "#b9d2e4" });
    bar(ctx, cx - 180, HEIGHT - 128, 360, 16, world.meter, "#e8b13c", "rgba(255,255,255,0.14)");
    sweet(ctx, cx - 180, 360, 0.55, 0.85, HEIGHT - 128, 16);
  } else if (world.phase === PHASE_AIM) {
    panel(ctx, cx - 210, HEIGHT - 170, 420, 64);
    text(ctx, "AIM — press again to land on the ring", cx, HEIGHT - 140, { align: "center", size: 14, colour: "#b9d2e4" });
    bar(ctx, cx - 180, HEIGHT - 128, 360, 16, world.aim, "#7fc4e8", "rgba(255,255,255,0.14)");
    sweet(ctx, cx - 180, 360, 0.6, 0.76, HEIGHT - 128, 16);
  } else if (world.phase === PHASE_WAIT) {
    text(ctx, "…something is circling the bait…", cx, HEIGHT - 120, { align: "center", size: 17, colour: "#dcebf7" });
  } else if (world.phase === PHASE_BITE) {
    text(ctx, "STRIKE!  SPACE / CLICK — NOW!", cx, HEIGHT - 120, { align: "center", size: 30, bold: true, colour: "#ffffff" });
  } else if (world.phase === PHASE_FIGHT && world.fight) {
    drawFightUI(ctx, state, world);
  } else if (world.phase === "idle") {
    text(ctx, "SPACE / click to cast · hold SPACE to reel", cx, HEIGHT - 108, { align: "center", size: 15, colour: "rgba(230,242,250,0.75)" });
  }
}

function bar(ctx, x, y, w, h, frac, colour, back) {
  ctx.fillStyle = back;
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fill();
  ctx.fillStyle = colour;
  roundRect(ctx, x, y, Math.max(h, w * Math.min(1, frac)), h, h / 2);
  ctx.fill();
}

function sweet(ctx, x, w, from, to, y, h) {
  ctx.fillStyle = "rgba(120,230,140,0.5)";
  ctx.fillRect(x + w * from, y, w * (to - from), h);
}

function drawFightUI(ctx, state, world) {
  const f = world.fight;
  const tackle = tackleStats(state);
  const cx = WIDTH / 2;
  panel(ctx, cx - 300, HEIGHT - 178, 600, 118);
  const identified = f.stamina < 68;
  const title = f.memory
    ? `★ ${f.memory.name} — ${f.species.name}, back on your line!`
    : identified ? `${f.species.name} · ≈${kgLabel(f.kg)}` : "Something strong is on…";
  text(ctx, title, cx, HEIGHT - 148, { align: "center", size: 19, bold: true, colour: f.memory ? "#ffd97a" : "#eaf3fa" });
  // Tension bar with the green band and the line's limit marked.
  const bx = cx - 270;
  const bw = 540;
  const by = HEIGHT - 128;
  ctx.fillStyle = "rgba(255,255,255,0.13)";
  roundRect(ctx, bx, by, bw, 18, 9);
  ctx.fill();
  const greenHi = Math.min(0.98, 0.8 * tackle.bandBonus);
  ctx.fillStyle = "rgba(110,220,130,0.55)";
  ctx.fillRect(bx + bw * 0.32, by, bw * (greenHi - 0.32), 18);
  const scale = Math.max(1.15, tackle.tensionMax);
  const tensionW = Math.min(scale, f.tension) / scale;
  ctx.fillStyle = f.tension > tackle.tensionMax ? "#e84c3d" : f.tension > 0.32 && f.tension < greenHi ? "#7fe08a" : "#e8b13c";
  roundRect(ctx, bx, by, bw * tensionW, 18, 9);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(bx + bw * (tackle.tensionMax / scale) - 1, by - 4, 2, 26);
  const hint = f.mode === "run" ? "It's RUNNING — ease off, let it tire!" : f.mode === "thrash" ? "It's THRASHING — steady, don't haul!" : "It's TIRING — REEL! Hold SPACE";
  text(ctx, hint, cx, HEIGHT - 96, { align: "center", size: 16, bold: true, colour: f.mode === "tire" ? "#8fe3a0" : "#ffd97a" });
  text(ctx, `${Math.max(0, Math.round(f.dist / 12))} m out · line ${Math.max(0, Math.round(f.lineHp))}%`, cx, HEIGHT - 74, { align: "center", size: 14, colour: "#b9d2e4" });
}

// ——————————————————————————— Catch panel ———————————————————————————

export function drawCatchPanel(ctx, state, world, ui, act, preview) {
  ctx.fillStyle = "rgba(4,10,18,0.55)";
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  panel(ctx, WIDTH / 2 - 300, 150, 600, 470);
  const caught = world.caught;
  const species = FISH_BY_ID[caught.speciesId];
  text(ctx, caught.memoryId && caught.name ? `You know this fish…` : "CAUGHT!", WIDTH / 2, 196, { align: "center", size: 26, bold: true, colour: "#ffd97a" });
  drawFish(ctx, species, WIDTH / 2, 300, 240, { dir: 1, glow: species.pattern === "glow" });
  const nameLine = caught.name ? `${caught.name} — ${species.name}` : species.name;
  text(ctx, nameLine, WIDTH / 2, 428, { align: "center", size: 24, bold: true });
  text(ctx, `${RARITY_NAMES[species.rarity]} · ${kgLabel(caught.kg)} · worth ${caught.value} c`, WIDTH / 2, 458, { align: "center", size: 17, colour: RARITY_COLOURS[species.rarity] });
  if (preview && preview.isNewSpecies) text(ctx, "★ A new species for the almanac!", WIDTH / 2, 486, { align: "center", size: 15, colour: "#8fe3a0" });
  else if (preview && preview.wouldBeRecord) text(ctx, "★ Your biggest yet of this species!", WIDTH / 2, 486, { align: "center", size: 15, colour: "#8fe3a0" });
  text(ctx, species.desc, WIDTH / 2, 516, { align: "center", size: 14.5, colour: "#b9d2e4", max: 520 });
  ui.button(ctx, WIDTH / 2 - 190, 540, 170, 52, "KEEP  [K]", { action: () => act.resolveCatch(true), colour: "#2e6da4", bold: true });
  ui.button(ctx, WIDTH / 2 + 20, 540, 170, 52, "RELEASE  [R]", { action: () => act.resolveCatch(false), colour: "#3d7a44", bold: true });
  text(ctx, "Release her, and the lake remembers: she grows, learns, and one day returns.", WIDTH / 2, 612, { align: "center", size: 13, colour: "#9fb7c9" });
}

// ———————————————————————————— Title ————————————————————————————

export function drawTitle(ctx, state, ui, act, hasSave) {
  ctx.fillStyle = "rgba(5,10,18,0.26)";
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  text(ctx, "STILLWATER", WIDTH / 2, 218, { align: "center", size: 92, bold: true, colour: "#f4f9fd", font: "Georgia, serif" });
  text(ctx, "— The Lake Remembers —", WIDTH / 2, 268, { align: "center", size: 27, colour: "#ffd97a", font: "Georgia, serif" });
  text(ctx, "44 species · 5 waters · every fish you release grows, learns, and comes back.", WIDTH / 2, 316, { align: "center", size: 18, colour: "#dcebf7" });
  if (hasSave) {
    ui.button(ctx, WIDTH / 2 - 150, 380, 300, 58, `Continue — Day ${state.day}, ${state.money} c`, { action: act.continueGame, colour: "#2e6da4", bold: true, size: 18 });
    ui.button(ctx, WIDTH / 2 - 150, 452, 300, 48, "New Game", { action: act.newGame, size: 16 });
  } else {
    ui.button(ctx, WIDTH / 2 - 150, 380, 300, 58, "Cast Off — New Game", { action: act.newGame, colour: "#2e6da4", bold: true, size: 18 });
  }
  ui.button(ctx, WIDTH / 2 - 150, 524, 300, 48, "How to Play", { action: () => act.open("help"), size: 16 });
  text(ctx, "Keyboard & mouse · SPACE cast / strike / reel · B bait · K keep · R release", WIDTH / 2, 640, { align: "center", size: 14, colour: "#9fb7c9" });
}

// ———————————————————————————— Shop ————————————————————————————

export function drawShop(ctx, state, ui, act) {
  ctx.fillStyle = "rgba(4,10,18,0.6)";
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  panel(ctx, 40, 36, WIDTH - 80, HEIGHT - 72);
  text(ctx, "TACKLE SHOP", 70, 84, { size: 28, bold: true });
  text(ctx, `${state.money} c`, WIDTH - 190, 84, { size: 24, bold: true, align: "right", colour: "#ffd97a" });
  ui.button(ctx, WIDTH - 170, 56, 100, 40, "Close ✕", { action: act.close });
  const creelValue = state.creel.reduce((sum, f) => sum + f.value, 0);
  text(ctx, `Creel: ${state.creel.length} fish, ≈${creelValue} c — the fishmonger buys the lot at dusk.`, 70, 112, { size: 14, colour: "#b9d2e4" });

  // Rods, left column.
  text(ctx, "RODS", 70, 148, { size: 16, bold: true, colour: "#7fc4e8" });
  RODS.forEach((rod, i) => {
    const y = 158 + i * 36;
    const owned = state.ownedRods.includes(rod.id);
    const equipped = state.rodId === rod.id;
    const label = equipped ? `${rod.name} — IN HAND · holds ${rod.power}` : owned ? `${rod.name} — take · holds ${rod.power}` : `${rod.name} — ${rod.price} c · holds ${rod.power}`;
    ui.button(ctx, 70, y, 330, 30, label, {
      size: 13, disabled: equipped, colour: equipped ? "#274b63" : undefined,
      action: () => act.buyRod(rod.id),
    });
  });

  // Baits, middle column.
  text(ctx, "BAITS  (casts left shown)", 470, 148, { size: 16, bold: true, colour: "#7fc4e8" });
  BAITS.forEach((bait, i) => {
    const y = 158 + i * 36;
    const stock = state.baitStock[bait.id] ?? 0;
    const loaded = state.baitId === bait.id;
    ui.button(ctx, 470, y, 330, 30, `${bait.name} — ${bait.price} c · ×${stock}${loaded ? " · LOADED" : ""}`, {
      size: 13.5, colour: loaded ? "#274b63" : undefined,
      action: () => act.buyBait(bait.id),
    });
  });

  // Upgrades + permits, right column.
  text(ctx, "UPGRADES", 870, 148, { size: 16, bold: true, colour: "#7fc4e8" });
  UPGRADES.forEach((up, i) => {
    const y = 158 + i * 36;
    const owned = state.upgrades.includes(up.id);
    ui.button(ctx, 870, y, 340, 30, owned ? `${up.name} — FITTED` : `${up.name} — ${up.price} c`, {
      size: 13.5, disabled: owned, action: () => act.buyUpgrade(up.id),
    });
  });
  text(ctx, "WATERS  (permit = travel)", 870, 392, { size: 16, bold: true, colour: "#7fc4e8" });
  LOCATIONS.forEach((loc, i) => {
    const y = 402 + i * 40;
    const owned = state.permits.includes(loc.id);
    const hereNow = state.locationId === loc.id;
    ui.button(ctx, 870, y, 340, 34, hereNow ? `${loc.name} — YOU ARE HERE` : owned ? `${loc.name} — travel` : `${loc.name} — permit ${loc.permit} c`, {
      size: 13.5, disabled: hereNow, colour: hereNow ? "#274b63" : undefined,
      action: () => act.buyPermit(loc.id),
    });
  });
  text(ctx, "Every rod casts farther and holds more; every bait bends the water toward different fish.", 70, HEIGHT - 62, { size: 13.5, colour: "#8fa9bd" });
}

// ——————————————————————————— Almanac ———————————————————————————

export function drawAlmanac(ctx, state, ui, act) {
  ctx.fillStyle = "rgba(4,10,18,0.62)";
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  panel(ctx, 40, 30, WIDTH - 80, HEIGHT - 60, "rgba(16,26,20,0.94)");
  text(ctx, "THE ALMANAC", 70, 76, { size: 28, bold: true });
  text(ctx, `${speciesCaught(state)} / ${FISH.length} species — ${completionPct(state)}%`, 300, 76, { size: 19, colour: "#ffd97a" });
  ui.button(ctx, WIDTH - 170, 48, 100, 40, "Close ✕", { action: act.close });
  const cols = 8;
  const cellW = 142;
  const cellH = 92;
  FISH.forEach((species, i) => {
    const x = 64 + (i % cols) * (cellW + 4);
    const y = 96 + Math.floor(i / cols) * (cellH + 4);
    const record = state.records[species.id];
    ctx.fillStyle = record ? "rgba(240,246,250,0.07)" : "rgba(0,0,0,0.3)";
    roundRect(ctx, x, y, cellW, cellH, 8);
    ctx.fill();
    if (record) {
      drawFish(ctx, species, x + cellW / 2, y + 34, 74, { dir: 1 });
      text(ctx, species.name, x + cellW / 2, y + 66, { align: "center", size: 11.5, bold: true, max: cellW - 8 });
      text(ctx, `×${record.count} · best ${kgLabel(record.biggest)}`, x + cellW / 2, y + 82, { align: "center", size: 11, colour: RARITY_COLOURS[species.rarity] });
    } else {
      drawFish(ctx, species, x + cellW / 2, y + 34, 74, { dir: 1, flat: "rgba(10,16,22,0.9)" });
      text(ctx, "· · · ? · · ·", x + cellW / 2, y + 66, { align: "center", size: 11.5, colour: "#5f7488" });
      text(ctx, "not yet caught", x + cellW / 2, y + 82, { align: "center", size: 11, colour: "#5f7488" });
    }
  });
  // The Lake Remembers strip.
  const memY = 96 + 6 * (cellH + 4) + 8;
  text(ctx, "★ THE LAKE REMEMBERS — released fish, still growing out there:", 70, memY + 16, { size: 15.5, bold: true, colour: "#ffd97a" });
  const all = [...state.memory].sort((a, b) => daysFree(state, b) - daysFree(state, a)).slice(0, 4);
  if (all.length === 0) {
    text(ctx, "None yet. Release a fish and give the lake something to remember.", 70, memY + 42, { size: 14, colour: "#b9d2e4" });
  }
  all.forEach((m, i) => {
    const species = FISH_BY_ID[m.speciesId];
    const x = 70 + i * 292;
    text(ctx, `${m.name}`, x, memY + 42, { size: 14.5, bold: true });
    text(ctx, `${species.name} · ${kgLabel(m.kg)} · ${daysFree(state, m)} days free · ${LOCATION_BY_ID[m.locationId].name}`, x, memY + 62, { size: 12, colour: "#b9d2e4", max: 280 });
  });
}

// ———————————————————————————— Stats ————————————————————————————

export function drawStats(ctx, state, ui, act) {
  ctx.fillStyle = "rgba(4,10,18,0.62)";
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  panel(ctx, WIDTH / 2 - 330, 60, 660, HEIGHT - 120);
  text(ctx, "THE LOGBOOK", WIDTH / 2, 112, { align: "center", size: 28, bold: true });
  ui.button(ctx, WIDTH / 2 + 210, 74, 100, 40, "Close ✕", { action: act.close });
  const t = state.totals;
  const best = biggestEver(state);
  const rows = [
    ["Days on the water", `${t.days}`],
    ["Casts made", `${t.casts}`],
    ["Fish hooked", `${t.hooks}`],
    ["Fish landed", `${t.landed}`],
    ["Escaped / line snapped", `${t.escaped} / ${t.snapped}`],
    ["Released to the lake", `${t.released}`],
    ["Lifetime earnings", `${t.earned} c`],
    ["Quests completed", `${t.questsDone}`],
    ["Rival marks taken", `${Object.keys(state.rivalsBeaten).length} / ${LOCATIONS.length}`],
    ["Species in the almanac", `${speciesCaught(state)} / ${FISH.length} (${completionPct(state)}%)`],
    ["Biggest fish ever", best ? `${FISH_BY_ID[best.speciesId].name} — ${kgLabel(best.kg)}` : "—"],
    ["Fish the lake remembers", `${state.memory.length}`],
  ];
  rows.forEach(([label, value], i) => {
    const y = 156 + i * 34;
    text(ctx, label, WIDTH / 2 - 280, y, { size: 16.5, colour: "#b9d2e4" });
    text(ctx, value, WIDTH / 2 + 280, y, { size: 16.5, bold: true, align: "right" });
  });
  const rivalLines = LOCATIONS.map((loc) => {
    const rival = RIVALS[loc.id];
    const beaten = state.rivalsBeaten[loc.id];
    return `${loc.name}: ${rival.angler} — ${FISH_BY_ID[rival.speciesId].name} over ${kgLabel(rival.kg)} ${beaten ? "✓ TAKEN" : `(${rival.reward} c)`}`;
  });
  text(ctx, "RIVAL MARKS", WIDTH / 2 - 280, 156 + rows.length * 34 + 18, { size: 15, bold: true, colour: "#7fc4e8" });
  rivalLines.forEach((line, i) => {
    text(ctx, line, WIDTH / 2 - 280, 156 + rows.length * 34 + 46 + i * 24, { size: 14, colour: "#d7e6f2" });
  });
}

// ————————————————————————— Day summary —————————————————————————

export function drawSummary(ctx, state, ui, act) {
  const s = state.lastSummary;
  ctx.fillStyle = "rgba(4,10,18,0.66)";
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  panel(ctx, WIDTH / 2 - 320, 90, 640, 560);
  text(ctx, `DAY ${s.day} — THE FISHMONGER'S SCALE`, WIDTH / 2, 142, { align: "center", size: 24, bold: true });
  let y = 182;
  if (s.creel.length === 0) {
    text(ctx, "The creel came home empty.", WIDTH / 2, y, { align: "center", size: 16, colour: "#b9d2e4" });
    y += 30;
  }
  for (const fish of s.creel.slice(0, 9)) {
    const species = FISH_BY_ID[fish.speciesId];
    text(ctx, fish.name ? `${fish.name} (${species.name})` : species.name, WIDTH / 2 - 260, y, { size: 15.5 });
    text(ctx, `${kgLabel(fish.kg)} · ${fish.value} c`, WIDTH / 2 + 260, y, { size: 15.5, align: "right" });
    y += 27;
  }
  if (s.creel.length > 9) { text(ctx, `…and ${s.creel.length - 9} more`, WIDTH / 2 - 260, y, { size: 14, colour: "#8fa9bd" }); y += 27; }
  y += 12;
  const lines = [
    `Landed ${s.landed} · kept ${s.kept} · released ${s.released} · lost ${s.escaped}`,
    s.bestName ? `Best of the day: ${s.bestName} — ${kgLabel(s.bestKg)}` : "No best catch today",
    `Quests finished: ${s.questsDone}`,
  ];
  for (const line of lines) { text(ctx, line, WIDTH / 2, y, { align: "center", size: 16, colour: "#d7e6f2" }); y += 28; }
  text(ctx, `The day was worth ${s.earned} c`, WIDTH / 2, y + 14, { align: "center", size: 24, bold: true, colour: "#ffd97a" });
  ui.button(ctx, WIDTH / 2 - 140, 566, 280, 54, `Begin Day ${state.day}`, { action: act.close, colour: "#2e6da4", bold: true, size: 17 });
}

// ———————————————————————————— Help ————————————————————————————

export function drawHelp(ctx, state, ui, act) {
  ctx.fillStyle = "rgba(4,10,18,0.66)";
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  panel(ctx, WIDTH / 2 - 360, 70, 720, HEIGHT - 140);
  text(ctx, "HOW TO FISH STILLWATER", WIDTH / 2, 122, { align: "center", size: 25, bold: true });
  ui.button(ctx, WIDTH / 2 + 240, 84, 100, 40, "Close ✕", { action: act.close });
  const lines = [
    ["Cast", "SPACE (or click) starts the power sweep; press again to lock it,"],
    ["", "then once more to place the cast on the green ring. Far casts fish deep."],
    ["Strike", "When the bobber dips and the “!” jumps, press SPACE at once."],
    ["Fight", "HOLD SPACE to reel. Fish run, thrash, and tire in turns: reel when"],
    ["", "they tire, yield when they run. Keep the needle in the green band —"],
    ["", "above the white mark the line frays; slack on a run throws the hook."],
    ["Keep or release", "Kept fish sell at dusk. Released fish are named, tagged, and"],
    ["", "REMEMBERED: they grow every day they swim free, grow warier and"],
    ["", "worth more, and one day the fish on your line is an old friend."],
    ["The day", "Each cast costs 24 minutes. At midnight the fishmonger buys the"],
    ["", "creel, the lake's memory grows, and new quests are dealt."],
    ["Depth", "44 species across 5 waters. Spots, hours and weather all matter;"],
    ["", "gear changes the cast, baits bend the bite, and five rival anglers"],
    ["", "hold marks worth beating. The almanac keeps every record."],
  ];
  lines.forEach(([head, body], i) => {
    const y = 168 + i * 30;
    if (head) text(ctx, head, WIDTH / 2 - 320, y, { size: 15.5, bold: true, colour: "#7fc4e8" });
    text(ctx, body, WIDTH / 2 - 190, y, { size: 15.5, colour: "#d7e6f2" });
  });
}

// ———————————————————————————— Toasts ————————————————————————————

/** Floating notices (quest done, rival beaten, new species). `toasts` is main.js's queue. */
export function drawToasts(ctx, toasts) {
  toasts.forEach((toast, i) => {
    const y = 120 + i * 44;
    const alpha = Math.min(1, toast.ttl);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = "rgba(12,26,16,0.88)";
    ctx.font = "700 15.5px system-ui, sans-serif";
    const w = 44 + ctx.measureText(toast.text).width;
    roundRect(ctx, WIDTH / 2 - w / 2, y, w, 36, 9);
    ctx.fill();
    text(ctx, toast.text, WIDTH / 2, y + 24, { align: "center", size: 15.5, bold: true, colour: "#a8ecc0" });
    ctx.globalAlpha = 1;
  });
}
