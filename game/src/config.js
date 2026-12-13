// config.js — the fixed numbers of STILLWATER: canvas, clock, storage.

export const WIDTH = 1280;
export const HEIGHT = 800;
/** Y of the water surface in scene coordinates. */
export const WATER_Y = 308;
/** Fixed simulation step, seconds. */
export const STEP = 1 / 60;
export const SAVE_KEY = "stillwater-save-v1";
/** In-game hours one cast costs (24 minutes of lake time). */
export const HOURS_PER_CAST = 0.4;
/** The fishing day runs 05:00 to 24:00; then the fishmonger calls. */
export const DAY_START = 5;
export const DAY_END = 24;
