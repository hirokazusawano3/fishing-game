// autoplay.js — a patient pilot who plays the whole loop, so the
// game can be verified headlessly: cast, strike, fight by the same
// reading a human would use, keep and release, sell at dusk, buy
// gear, and travel to a second water. main.js only runs the pilot
// under ?auto=1; it reports its milestones into the page's status
// line and the document title for the test harness to read.

import { PHASE_IDLE, PHASE_METER, PHASE_AIM, PHASE_BITE, PHASE_FIGHT, PHASE_CAUGHT } from "./world.js";

export class Pilot {
  constructor(getContext) {
    this.get = getContext;
    this.reel = false; // what the pilot's hands are doing this frame
    this.frames = 0;
    this.finished = false;
    this.sawSummary = false;
    this.shopPlan = null; // 'bait' | 'permit' | null
  }

  milestones() {
    const { state } = this.get();
    return {
      caught: state.totals.landed > 0,
      released: state.totals.released > 0,
      sold: this.sawSummary,
      travelled: state.locationId !== "millpond",
      gear: state.ownedRods.length > 1 || state.upgrades.length > 0,
    };
  }

  allDone() {
    const m = this.milestones();
    return m.caught && m.released && m.sold && m.travelled && m.gear;
  }

  /** Announce the result where a headless harness can read it. */
  finish(statusEl) {
    this.finished = true;
    const { state } = this.get();
    const m = this.milestones();
    const verdict = this.allDone() ? "PASS" : "PARTIAL";
    const line = `AUTOTEST ${verdict} caught=${m.caught} released=${m.released} sold=${m.sold} travelled=${m.travelled} gear=${m.gear} days=${state.day} landed=${state.totals.landed} money=${state.money}`;
    if (statusEl) statusEl.textContent = line;
    document.title = line;
    console.log(line);
  }

  /** One frame of piloting. Called by main.js before the world steps. */
  step() {
    if (this.finished) return;
    this.frames += 1;
    const { screen, state, world, act } = this.get();
    this.reel = false;

    if (screen === "title") { act.newGame(); return; }
    if (screen === "summary") { this.sawSummary = true; act.close(); return; }
    if (screen === "shop") { this.workShop(state, act); return; }
    if (screen !== "game") { act.close(); return; }

    if (world.phase === PHASE_CAUGHT) {
      // Keep firsts and trophies; release often enough to seed the lake's memory.
      const caught = world.caught;
      const isFirst = !state.records[caught.speciesId];
      const release = !isFirst && (state.totals.landed % 3 === 2 || state.memory.length === 0);
      act.resolveCatch(!release);
      return;
    }
    if (world.phase === PHASE_FIGHT) {
      // The whole skill of the game: reel the tired, yield to the run.
      this.reel = world.fight.mode !== "run";
      return;
    }
    if (world.phase === PHASE_BITE) { world.press(); return; }
    if (world.phase === PHASE_METER) { if (world.meter >= 0.72) world.press(); return; }
    if (world.phase === PHASE_AIM) { if (world.aim >= 0.67) world.press(); return; }
    if (world.phase === PHASE_IDLE) {
      if ((state.baitStock[state.baitId] ?? 0) <= 0) { this.shopPlan = "bait"; act.open("shop"); return; }
      if (state.permits.length === 1 && state.money >= 170) { this.shopPlan = "permit"; act.open("shop"); return; }
      if (state.money >= 130 && state.ownedRods.length === 1) { this.shopPlan = "rod"; act.open("shop"); return; }
      if (state.hour >= 21.5) { act.endDay(); return; }
      world.press();
    }
  }

  /** In the shop: carry out the plan, then leave. */
  workShop(state, act) {
    if (this.shopPlan === "bait") {
      act.buyBait(state.money >= 12 ? "worm" : "bread");
    } else if (this.shopPlan === "permit") {
      act.buyPermit("rush-river");
    } else if (this.shopPlan === "rod") {
      act.buyRod("fibreglass");
    }
    this.shopPlan = null;
    act.close();
  }
}
