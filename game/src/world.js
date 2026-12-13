// world.js — the fishing itself: cast, wait, bite, fight, land.
//
// One World wraps the persistent state and runs the moment-to-moment
// simulation in fixed steps. It speaks to main.js through events
// (world.events) and through the catch it is holding when a fight
// ends. The fight is the game's skill: a fish cycles between running,
// thrashing and tiring by species style, and the line only survives
// if the angler reels when the fish tires and yields when it runs —
// reading, not mashing (and the tackle from shop.js sets the margins).

import { STEP, HOURS_PER_CAST, DAY_END } from "./config.js";
import { FISH_BY_ID } from "./data-fish.js";
import { LOCATION_BY_ID, WEATHER_BY_ID, WEATHER_TASTE, timeIndex, rollWeather } from "./data-world.js";
import { BAIT_BY_ID } from "./data-gear.js";
import { tackleStats, priceOfCatch } from "./shop.js";
import { recordCatch } from "./almanac.js";
import { pickMemoryFish, releaseFish } from "./memory.js";
import { onCatch, checkRival } from "./quests.js";

export const PHASE_IDLE = "idle";
export const PHASE_METER = "meter"; // power sweeping
export const PHASE_AIM = "aim"; // accuracy sweeping
export const PHASE_WAIT = "wait"; // bobber down, fish deciding
export const PHASE_BITE = "bite"; // strike window — press now
export const PHASE_FIGHT = "fight";
export const PHASE_CAUGHT = "caught"; // landed, awaiting keep/release

const SHORE_X = 210; // where the angler stands, scene px
const MAX_THROW = 880; // px of water a perfect cast crosses

export class World {
  constructor(state, rng) {
    this.state = state;
    this.rng = rng;
    this.phase = PHASE_IDLE;
    this.events = [];
    this.meter = 0; // cast power 0..1 while sweeping
    this.meterDir = 1;
    this.aim = 0; // accuracy marker 0..1 while sweeping
    this.aimDir = 1;
    this.power = 0;
    this.accuracy = 1; // 1 = dead on the sweet spot
    this.bobber = null; // {x, y, depth} once the line is down
    this.biteIn = 0; // seconds until the strike
    this.biteWindow = 0;
    this.hooked = null; // the species + kg on the line (rolled at cast)
    this.fight = null; // live fight state
    this.caught = null; // landed fish awaiting the keep/release call
    this.shadows = []; // decorative fish under the surface
    this.splash = 0; // splash animation timer at the bobber/fish
    this.note = ""; // last refusal or remark, for the HUD
    this.refreshShadows();
  }

  get location() {
    return LOCATION_BY_ID[this.state.locationId];
  }

  /** Decorative fish silhouettes cruising under the surface. */
  refreshShadows() {
    const pool = this.location.pool;
    this.shadows = [];
    const count = 5;
    for (let i = 0; i < count; i += 1) {
      const species = FISH_BY_ID[pool[this.rng.int(0, pool.length - 1)][0]];
      const dir = this.rng.chance(0.5) ? 1 : -1;
      this.shadows.push({
        speciesId: species.id,
        x: this.rng.range(320, 1240),
        y: 380 + { surface: 0, mid: 90, deep: 190 }[species.depth] + this.rng.range(-24, 24),
        vx: dir * this.rng.range(9, 26),
        scale: 0.5 + Math.min(1.6, species.maxW / 14),
        hooked: false,
      });
    }
  }

  /** Begin (or advance) the two-press cast. Returns false when a cast cannot start. */
  press() {
    const s = this.state;
    if (this.phase === PHASE_IDLE) {
      if (s.hour >= DAY_END) { this.note = "The day is done — the fishmonger is waiting."; return false; }
      if ((s.baitStock[s.baitId] ?? 0) <= 0) {
        this.note = `Out of ${BAIT_BY_ID[s.baitId].name}. Visit the tackle shop.`;
        this.events.push({ type: "no-bait" });
        return false;
      }
      this.phase = PHASE_METER;
      this.meter = 0;
      this.meterDir = 1;
      return true;
    }
    if (this.phase === PHASE_METER) {
      this.power = this.meter;
      this.phase = PHASE_AIM;
      this.aim = 0;
      this.aimDir = 1;
      return true;
    }
    if (this.phase === PHASE_AIM) {
      // The sweet spot sits at 0.68 of the aim sweep; error is distance from it.
      this.accuracy = Math.max(0, 1 - Math.abs(this.aim - 0.68) * 2.4);
      this.throwLine();
      return true;
    }
    if (this.phase === PHASE_BITE) {
      this.startFight();
      return true;
    }
    return false;
  }

  /** The line lands: consume bait and time, roll what has taken it. */
  throwLine() {
    const s = this.state;
    const tackle = tackleStats(s);
    s.baitStock[s.baitId] -= 1;
    s.dayStats.casts += 1;
    s.totals.casts += 1;
    s.hour += HOURS_PER_CAST;
    if (s.hour >= 13 && !s.weatherShifted) {
      s.weatherShifted = true;
      if (this.rng.chance(0.35)) s.weather = rollWeather(this.rng);
    }
    const distPx = 150 + this.power * tackle.rod.distance * MAX_THROW;
    const depth = this.power < 0.38 ? "surface" : this.power < 0.72 ? "mid" : "deep";
    this.bobber = { x: SHORE_X + distPx, y: 0, depth };
    this.splash = 0.5;
    this.hooked = this.rollHook(depth);
    const biteRate = WEATHER_BY_ID[s.weather].bite * BAIT_BY_ID[s.baitId].bite
      * (tackle.lantern && (s.hour >= 20 || s.hour < 5) ? 1.3 : 1)
      * (0.7 + this.accuracy * 0.6);
    this.biteIn = this.rng.range(1.4, 4.6) / Math.max(0.3, biteRate);
    this.phase = PHASE_WAIT;
    for (const shadow of this.shadows) shadow.hooked = false;
    if (this.hooked) {
      const shadow = this.shadows.find((sh) => sh.speciesId === this.hooked.species.id) ?? this.shadows[0];
      if (shadow) { shadow.hooked = true; shadow.x = this.bobber.x - 90; shadow.y = 400 + { surface: 0, mid: 90, deep: 190 }[this.hooked.species.depth]; }
    }
  }

  /** Weighted choice of what bites: time, weather, bait, depth and memory all bend it. */
  rollHook(depth) {
    const s = this.state;
    const memoryFish = pickMemoryFish(s, s.locationId, this.rng);
    if (memoryFish && !this.rng.chance(memoryFish.wariness * 0.55)) {
      const species = FISH_BY_ID[memoryFish.speciesId];
      return { species, kg: memoryFish.kg, memory: memoryFish };
    }
    const ti = timeIndex(Math.floor(s.hour) % 24);
    const bait = BAIT_BY_ID[s.baitId];
    const weights = this.location.pool.map(([speciesId, base]) => {
      const species = FISH_BY_ID[speciesId];
      let w = base * species.times[ti];
      if (w <= 0) return 0;
      w *= WEATHER_TASTE[speciesId]?.[s.weather] ?? 1;
      if (bait.loves.includes(speciesId)) w *= 2.2;
      if (bait.depths.includes(species.depth)) w *= 1.3; else w *= 0.8;
      if (species.depth !== depth) w *= 0.3;
      return w;
    });
    const idx = this.rng.weighted(weights);
    const species = FISH_BY_ID[this.location.pool[idx][0]];
    const skew = Math.pow(this.rng.next(), 1.7);
    const kg = species.minW * Math.pow(species.maxW / species.minW, skew);
    return { species, kg: Math.round(kg * 100) / 100, memory: null };
  }

  /** The strike connects: build the fight from species, weight and tackle. */
  startFight() {
    const s = this.state;
    const tackle = tackleStats(s);
    const { species, kg, memory } = this.hooked;
    const sizeFactor = 0.55 + (kg / species.maxW) * 0.9;
    const memoryFactor = memory ? 1 + memory.wariness * 0.7 : 1;
    this.fight = {
      species, kg, memory,
      dist: this.bobber ? this.bobber.x - SHORE_X : 500,
      stamina: 100,
      tension: 0.25,
      lineHp: 100,
      slack: 0,
      mode: "run", // run | thrash | tire
      modeT: this.rng.range(0.7, 1.4),
      pull: species.power * sizeFactor * memoryFactor,
      rodRatio: (species.power * sizeFactor) / Math.max(0.5, tackle.rod.power),
      x: this.bobber ? this.bobber.x : 800,
      y: 430,
      thrashPhase: 0,
    };
    s.dayStats.hooks += 1;
    s.totals.hooks += 1;
    this.phase = PHASE_FIGHT;
    this.events.push({ type: "hooked", species, kg, memory });
  }

  /** One fixed step of the simulation. `input` is {reel: boolean}. */
  step(dt, input) {
    if (this.splash > 0) this.splash -= dt;
    for (const shadow of this.shadows) {
      shadow.x += shadow.vx * dt;
      if (shadow.x < 300) { shadow.x = 300; shadow.vx = Math.abs(shadow.vx); }
      if (shadow.x > 1250) { shadow.x = 1250; shadow.vx = -Math.abs(shadow.vx); }
    }
    switch (this.phase) {
      case PHASE_METER:
        this.meter += this.meterDir * dt * 1.15;
        if (this.meter > 1) { this.meter = 1; this.meterDir = -1; }
        if (this.meter < 0) { this.meter = 0; this.meterDir = 1; }
        break;
      case PHASE_AIM:
        this.aim += this.aimDir * dt * 0.9;
        if (this.aim > 1) { this.aim = 1; this.aimDir = -1; }
        if (this.aim < 0) { this.aim = 0; this.aimDir = 1; }
        break;
      case PHASE_WAIT:
        this.biteIn -= dt;
        if (this.biteIn <= 0) {
          if (this.hooked) {
            this.phase = PHASE_BITE;
            this.biteWindow = 0.75;
            this.splash = 0.4;
            this.events.push({ type: "bite" });
          } else {
            this.phase = PHASE_IDLE; // nothing out there today
            this.bobber = null;
          }
        }
        break;
      case PHASE_BITE:
        this.biteWindow -= dt;
        if (this.biteWindow <= 0) {
          // Spooked: it may circle back once, then the line comes in.
          if (this.rng.chance(0.45)) {
            this.biteIn = this.rng.range(0.8, 1.8);
            this.phase = PHASE_WAIT;
          } else {
            this.phase = PHASE_IDLE;
            this.bobber = null;
            this.hooked = null;
            this.events.push({ type: "spooked" });
          }
        }
        break;
      case PHASE_FIGHT:
        this.stepFight(dt, input);
        break;
      default:
        break;
    }
  }

  /** The fight itself: modes, tension, line health, slack, stamina. */
  stepFight(dt, input) {
    const s = this.state;
    const tackle = tackleStats(s);
    const f = this.fight;
    f.modeT -= dt;
    if (f.modeT <= 0) {
      const staminaBand = f.stamina > 60 ? 0 : f.stamina > 30 ? 1 : 2;
      const tables = [
        ["run", "run", "thrash", "tire"],
        ["run", "thrash", "tire", "tire"],
        ["thrash", "tire", "tire", "tire"],
      ];
      f.mode = this.rng.pick(tables[staminaBand]);
      f.modeT = f.mode === "tire" ? this.rng.range(1.2, 2.2) : this.rng.range(0.6, 1.3);
    }
    const modePull = { run: 1.35, thrash: 1.15, tire: 0.45 }[f.mode];
    const pullNow = f.pull * modePull;
    // Tension chases the fish's pull while reeling, eases when you yield.
    const target = input.reel ? 0.24 + pullNow * 0.34 : pullNow * 0.16;
    const rate = input.reel ? 2.6 : 1.7;
    f.tension += (target - f.tension) * Math.min(1, rate * dt);
    // Line comes in when you reel; a running fish takes it back.
    const reelRate = 46 * tackle.reelSpeed * (f.mode === "tire" ? 1.5 : 0.85);
    if (input.reel) f.dist -= reelRate * dt;
    if (f.mode === "run") f.dist += pullNow * 15 * dt;
    f.dist = Math.max(0, Math.min(1020, f.dist));
    // The green band is where a fish tires. Above it the line suffers;
    // below it, a running fish throws the hook on slack.
    const greenHi = Math.min(0.98, 0.8 * tackle.bandBonus);
    if (f.tension > 0.32 && f.tension < greenHi) f.stamina -= dt * (7 + f.tension * 9) / (0.6 + f.rodRatio);
    if (f.tension > tackle.tensionMax) {
      f.lineHp -= (f.tension - tackle.tensionMax) * 130 * dt * (tackle.reelSpeed > 1 ? 0.55 : 1);
    } else if (f.tension < 0.62) {
      f.lineHp = Math.min(100, f.lineHp + 5 * dt);
    }
    if (f.tension < 0.12 && f.mode === "run") {
      f.slack += dt;
      if (f.slack > 1.15) return this.endFight("escaped");
    } else {
      f.slack = Math.max(0, f.slack - dt * 2);
    }
    if (f.lineHp <= 0) return this.endFight("snapped");
    if (f.dist <= 14) return this.endFight("landed");
    // The fish on screen: near the line's end, leaping when it thrashes.
    f.x = SHORE_X + f.dist;
    f.thrashPhase += dt * (f.mode === "thrash" ? 9 : 2);
    const depthY = { surface: 372, mid: 452, deep: 545 }[f.species.depth];
    f.y = depthY + Math.sin(f.thrashPhase) * (f.mode === "thrash" ? 26 : 8);
    if (f.mode === "thrash" && Math.sin(f.thrashPhase) > 0.86) this.splash = 0.25;
    return undefined;
  }

  /** A fight ends: landed fish wait for the keep/release call. */
  endFight(outcome) {
    const s = this.state;
    const f = this.fight;
    this.fight = null;
    this.bobber = null;
    if (outcome === "landed") {
      const memoryRecord = f.memory ?? null;
      this.caught = {
        speciesId: f.species.id,
        kg: Math.round(f.kg * 100) / 100,
        value: priceOfCatch(f.species, f.kg, memoryRecord),
        memoryId: memoryRecord ? memoryRecord.id : null,
        name: memoryRecord ? memoryRecord.name : null,
        locationId: s.locationId,
      };
      s.dayStats.landed += 1;
      s.totals.landed += 1;
      this.phase = PHASE_CAUGHT;
      this.splash = 0.7;
      this.events.push({ type: "landed", caught: this.caught });
    } else {
      if (outcome === "escaped") { s.dayStats.escaped += 1; s.totals.escaped += 1; }
      if (outcome === "snapped") { s.dayStats.snapped += 1; s.totals.snapped += 1; }
      this.phase = PHASE_IDLE;
      this.hooked = null;
      this.events.push({ type: outcome });
    }
  }

  /**
   * The keep/release call on a landed fish. Applies records, quests,
   * rivals and the memory pool; returns what the UI should celebrate.
   */
  resolveCatch(keep) {
    const s = this.state;
    const caught = this.caught;
    if (!caught) return null;
    this.caught = null;
    this.phase = PHASE_IDLE;
    const species = FISH_BY_ID[caught.speciesId];
    const isNewBest = recordCatch(s, caught.speciesId, caught.kg);
    if (caught.kg > s.dayStats.bestKg) {
      s.dayStats.bestKg = caught.kg;
      s.dayStats.bestName = caught.name ? `${caught.name} (${species.name})` : species.name;
    }
    let memoryRecord = null;
    if (keep) {
      s.creel.push(caught);
      s.dayStats.kept += 1;
      s.totals.kept += 1;
      if (caught.memoryId) {
        // A remembered fish, kept at last: it leaves the lake's memory.
        s.memory = s.memory.filter((m) => m.id !== caught.memoryId);
      }
    } else {
      memoryRecord = releaseFish(s, caught, this.rng);
      caught.memoryId = memoryRecord.id;
      caught.name = memoryRecord.name;
      s.dayStats.released += 1;
      s.totals.released += 1;
    }
    const evt = {
      speciesId: caught.speciesId, kg: caught.kg, rarity: species.rarity,
      locationId: caught.locationId, hour: s.hour, released: !keep, memoryId: caught.memoryId,
    };
    const finishedQuests = onCatch(s, evt);
    const rivalBeaten = keep ? checkRival(s, evt) : null;
    this.hooked = null;
    this.refreshShadows();
    return { caught, species, isNewBest, finishedQuests, rivalBeaten, memoryRecord };
  }
}

export { STEP };
