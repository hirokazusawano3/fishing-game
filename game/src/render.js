// render.js — the water itself: sky by the hour, weather over it, the
// shore of whichever location is being fished, the angler, the line,
// and whatever is on the end of it.
//
// Everything here is drawn from (state, world) each frame; nothing is
// kept between frames but the animation clock main.js passes in. The
// HUD and the panels live in ui.js — this file stays in the water.

import { WIDTH, HEIGHT, WATER_Y } from "./config.js";
import { FISH_BY_ID } from "./data-fish.js";
import { WEATHER_BY_ID } from "./data-world.js";
import { drawFish, drawFishShadow, shade } from "./render-fish.js";
import { PHASE_WAIT, PHASE_BITE, PHASE_FIGHT, PHASE_METER, PHASE_AIM } from "./world.js";

// Sky/water keyframes across the day: [hour, skyTop, skyLow, waterTop, waterDeep, dark]
const DAY_KEYS = [
  [0, "#0b1626", "#1c2f47", "#12283d", "#050d18", 0.85],
  [5, "#0b1626", "#1c2f47", "#12283d", "#050d18", 0.85],
  [6.5, "#e8906d", "#f7d9a8", "#3d6a8f", "#12283d", 0.25],
  [9, "#6db9e8", "#dff3ff", "#3f7fae", "#173d5c", 0],
  [16, "#5aa7de", "#cfeeff", "#35719e", "#143350", 0],
  [18.5, "#e07f52", "#f9c784", "#33648c", "#102740", 0.3],
  [20, "#27354f", "#4a5570", "#1a3249", "#081120", 0.62],
  [21.5, "#0b1626", "#1c2f47", "#12283d", "#050d18", 0.85],
  [24, "#0b1626", "#1c2f47", "#12283d", "#050d18", 0.85],
];

function lerp(a, b, t) { return a + (b - a) * t; }

function mixHex(h1, h2, t) {
  const p = (h) => {
    if (h.startsWith("rgb")) return h.match(/\d+/g).map(Number);
    return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  };
  const [a, b] = [p(h1), p(h2)];
  return `rgb(${Math.round(lerp(a[0], b[0], t))},${Math.round(lerp(a[1], b[1], t))},${Math.round(lerp(a[2], b[2], t))})`;
}

/** The palette for an hour, weather laid over it. */
function palette(hour, weatherId) {
  let i = 0;
  while (i < DAY_KEYS.length - 2 && hour >= DAY_KEYS[i + 1][0]) i += 1;
  const [h0, ...a] = DAY_KEYS[i];
  const [h1, ...b] = DAY_KEYS[i + 1];
  const t = Math.min(1, Math.max(0, (hour - h0) / (h1 - h0)));
  const pal = {
    skyTop: mixHex(a[0], b[0], t),
    skyLow: mixHex(a[1], b[1], t),
    waterTop: mixHex(a[2], b[2], t),
    waterDeep: mixHex(a[3], b[3], t),
    dark: lerp(a[4], b[4], t),
  };
  if (weatherId === "overcast") { pal.skyTop = mixHex(pal.skyTop, "#77828c", 0.55); pal.skyLow = mixHex(pal.skyLow, "#aeb8be", 0.5); pal.dark += 0.08; }
  if (weatherId === "rain") { pal.skyTop = mixHex(pal.skyTop, "#46586a", 0.6); pal.dark += 0.16; }
  if (weatherId === "storm") { pal.skyTop = mixHex(pal.skyTop, "#232f42", 0.7); pal.skyLow = mixHex(pal.skyLow, "#4c5a6e", 0.6); pal.dark += 0.28; }
  if (weatherId === "fog") { pal.skyLow = mixHex(pal.skyLow, "#dfe7e7", 0.65); pal.dark = Math.max(0.1, pal.dark - 0.1); }
  return pal;
}

function drawSky(ctx, state, pal, t) {
  const grad = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  grad.addColorStop(0, pal.skyTop);
  grad.addColorStop(1, pal.skyLow);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, WIDTH, WATER_Y);
  const hour = state.hour;
  // Sun by day, moon by night, both on the same arc.
  const sunT = (hour - 6) / 12;
  if (sunT > 0 && sunT < 1) {
    const x = 140 + sunT * 980;
    const y = WATER_Y - 40 - Math.sin(sunT * Math.PI) * 190;
    const glow = ctx.createRadialGradient(x, y, 4, x, y, 90);
    glow.addColorStop(0, "rgba(255,236,170,0.9)");
    glow.addColorStop(0.25, "rgba(255,214,120,0.55)");
    glow.addColorStop(1, "rgba(255,214,120,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(x - 95, y - 95, 190, 190);
    ctx.beginPath(); ctx.arc(x, y, 25, 0, Math.PI * 2);
    ctx.fillStyle = "#ffdf8a";
    ctx.fill();
  } else {
    const moonT = ((hour + 24 - 19) % 24) / 10;
    const x = 180 + Math.min(1, Math.max(0, moonT)) * 880;
    const y = 60 + Math.sin(Math.min(1, Math.max(0, moonT)) * Math.PI) * -34;
    ctx.beginPath(); ctx.arc(x, y, 19, 0, Math.PI * 2);
    ctx.fillStyle = "#e8edf5";
    ctx.fill();
    ctx.beginPath(); ctx.arc(x - 7, y - 4, 16, 0, Math.PI * 2);
    ctx.fillStyle = pal.skyTop;
    ctx.globalAlpha = 0.55;
    ctx.fill();
    ctx.globalAlpha = 1;
    // Stars.
    ctx.fillStyle = "rgba(255,255,255,0.75)";
    for (let i = 0; i < 46; i += 1) {
      const sx = (i * 173) % WIDTH;
      const sy = (i * 97) % 170 + 12;
      if ((i + Math.floor(t)) % 5 === 0) ctx.fillRect(sx, sy, 2, 2);
    }
  }
  // Clouds drift; storm clouds sit lower and darker.
  const stormy = state.weather === "storm" || state.weather === "rain";
  ctx.fillStyle = stormy ? "rgba(52,64,80,0.75)" : "rgba(255,255,255,0.5)";
  for (let i = 0; i < 6; i += 1) {
    const cx = ((i * 260 + t * (stormy ? 26 : 9)) % (WIDTH + 240)) - 120;
    const cy = 34 + (i % 3) * 30 + (stormy ? 22 : 0);
    ctx.beginPath();
    ctx.ellipse(cx, cy, 74, 17, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 44, cy + 5, 52, 13, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** The far shore, drawn per location kind, in silhouette against the sky. */
function drawFarShore(ctx, state, pal) {
  const kind = { millpond: "pond", "rush-river": "river", stillwater: "lake", "open-sea": "sea", "midnight-reef": "sea" }[state.locationId];
  ctx.fillStyle = mixHex(pal.skyLow, "#1d2c22", 0.55);
  if (kind === "sea") {
    ctx.fillRect(0, WATER_Y - 3, WIDTH, 4);
    // A distant ship and a buoy, for scale.
    ctx.fillRect(1005, WATER_Y - 13, 46, 8);
    ctx.fillRect(1022, WATER_Y - 21, 12, 8);
    ctx.fillStyle = "#c8452c";
    ctx.beginPath(); ctx.arc(1120, WATER_Y - 6, 5, 0, Math.PI * 2); ctx.fill();
    return;
  }
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y);
  if (kind === "river") {
    ctx.lineTo(0, WATER_Y - 120);
    ctx.lineTo(180, WATER_Y - 58);
    ctx.lineTo(360, WATER_Y - 138);
    ctx.lineTo(560, WATER_Y - 66);
    ctx.lineTo(760, WATER_Y - 126);
    ctx.lineTo(980, WATER_Y - 60);
    ctx.lineTo(1120, WATER_Y - 110);
    ctx.lineTo(WIDTH, WATER_Y - 70);
  } else if (kind === "lake") {
    ctx.lineTo(0, WATER_Y - 64);
    ctx.quadraticCurveTo(300, WATER_Y - 104, 620, WATER_Y - 58);
    ctx.quadraticCurveTo(940, WATER_Y - 96, WIDTH, WATER_Y - 62);
  } else {
    ctx.lineTo(0, WATER_Y - 46);
    ctx.quadraticCurveTo(340, WATER_Y - 82, 700, WATER_Y - 44);
    ctx.quadraticCurveTo(1020, WATER_Y - 74, WIDTH, WATER_Y - 40);
  }
  ctx.lineTo(WIDTH, WATER_Y);
  ctx.closePath();
  ctx.fill();
  // Pines along the ridge.
  ctx.fillStyle = mixHex(pal.skyLow, "#14231a", 0.72);
  for (let i = 0; i < 15; i += 1) {
    const x = 36 + i * 86 + (i % 3) * 14;
    const base = WATER_Y - 40 - ((i * 37) % 42);
    const h = 30 + (i % 4) * 8;
    ctx.beginPath();
    ctx.moveTo(x - 9, base);
    ctx.lineTo(x, base - h);
    ctx.lineTo(x + 9, base);
    ctx.closePath();
    ctx.fill();
  }
  if (kind === "pond") {
    // The old mill that names the pond.
    ctx.fillStyle = mixHex(pal.skyLow, "#241c14", 0.8);
    ctx.fillRect(1030, WATER_Y - 96, 66, 62);
    ctx.beginPath();
    ctx.moveTo(1022, WATER_Y - 96); ctx.lineTo(1063, WATER_Y - 122); ctx.lineTo(1104, WATER_Y - 96); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.arc(1063, WATER_Y - 44, 21, 0, Math.PI * 2);
    ctx.strokeStyle = mixHex(pal.skyLow, "#241c14", 0.8);
    ctx.lineWidth = 5; ctx.stroke();
  }
}

function drawWater(ctx, state, pal, t, world) {
  const grad = ctx.createLinearGradient(0, WATER_Y, 0, HEIGHT);
  grad.addColorStop(0, pal.waterTop);
  grad.addColorStop(1, pal.waterDeep);
  ctx.fillStyle = grad;
  ctx.fillRect(0, WATER_Y, WIDTH, HEIGHT - WATER_Y);
  // Light rays slanting down while the sun is up.
  if (pal.dark < 0.5) {
    ctx.save();
    ctx.globalAlpha = 0.1 * (1 - pal.dark * 2);
    ctx.fillStyle = "#dff2ff";
    for (let i = 0; i < 5; i += 1) {
      const x = 260 + i * 210 + Math.sin(t * 0.4 + i) * 12;
      ctx.beginPath();
      ctx.moveTo(x, WATER_Y + 4);
      ctx.lineTo(x + 42, WATER_Y + 4);
      ctx.lineTo(x + 130, HEIGHT);
      ctx.lineTo(x + 60, HEIGHT);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }
  // Surface sparkle.
  ctx.strokeStyle = "rgba(255,255,255,0.35)";
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 26; i += 1) {
    const x = (i * 173 + Math.sin(t * 0.9 + i * 2.1) * 9) % WIDTH;
    const y = WATER_Y + 7 + ((i * 29) % 26);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 16 + (i % 4) * 5, y);
    ctx.stroke();
  }
  if (state.locationId === "rush-river") {
    // Current streaks.
    ctx.strokeStyle = "rgba(230,245,255,0.28)";
    for (let i = 0; i < 18; i += 1) {
      const x = (i * 211 - t * 130) % (WIDTH + 120);
      const y = WATER_Y + 26 + ((i * 53) % 300);
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 44, y); ctx.stroke();
    }
  }
  // Shadows of fish below.
  const sonar = world && world.state.upgrades.includes("sonar");
  if (world) {
    for (const shadow of world.shadows) {
      const species = FISH_BY_ID[shadow.speciesId];
      drawFishShadow(ctx, species, shadow.x, shadow.y, 74 * shadow.scale, sonar);
    }
  }
}

/** The angler and the near shore: a dock, a bank, or the boat. */
function drawAngler(ctx, state, world, pal, t) {
  const boat = state.locationId === "open-sea" || state.locationId === "midnight-reef";
  ctx.fillStyle = mixHex(pal.skyLow, "#2a2019", 0.78);
  if (boat) {
    ctx.beginPath();
    ctx.moveTo(40, WATER_Y + 26);
    ctx.lineTo(330, WATER_Y + 26);
    ctx.lineTo(292, WATER_Y + 62);
    ctx.lineTo(80, WATER_Y + 62);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(120, WATER_Y - 34, 8, 62);
  } else {
    // Dock planks reaching into the water.
    ctx.fillRect(0, WATER_Y + 8, 300, 13);
    for (let i = 0; i < 5; i += 1) ctx.fillRect(18 + i * 62, WATER_Y + 8, 5, 44);
  }
  const ax = boat ? 205 : 168;
  const ay = WATER_Y + 8;
  // Legs, body, head, hat — a still, patient silhouette.
  ctx.strokeStyle = "#1a222c";
  ctx.fillStyle = "#1a222c";
  ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(ax, ay - 38); ctx.lineTo(ax - 9, ay); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(ax, ay - 38); ctx.lineTo(ax + 11, ay); ctx.stroke();
  ctx.lineWidth = 10;
  ctx.beginPath(); ctx.moveTo(ax, ay - 74); ctx.lineTo(ax, ay - 36); ctx.stroke();
  ctx.beginPath(); ctx.arc(ax + 2, ay - 86, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillRect(ax - 12, ay - 97, 30, 5); // hat brim
  ctx.fillRect(ax - 5, ay - 106, 16, 10); // hat crown
  // The rod: angle by phase, bend by tension.
  const fighting = world && world.phase === PHASE_FIGHT && world.fight;
  const tension = fighting ? world.fight.tension : 0;
  const casting = world && (world.phase === PHASE_METER || world.phase === PHASE_AIM);
  const rodBase = { x: ax + 8, y: ay - 62 };
  const tipAngle = casting ? -0.5 : fighting ? -0.12 : -0.3;
  const tip = {
    x: rodBase.x + Math.cos(tipAngle) * 128,
    y: rodBase.y + Math.sin(tipAngle) * 128 - tension * 26,
  };
  ctx.strokeStyle = "#3a2c1c";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(rodBase.x, rodBase.y);
  ctx.quadraticCurveTo(
    rodBase.x + Math.cos(tipAngle) * 70,
    rodBase.y + Math.sin(tipAngle) * 70 - tension * 34,
    tip.x, tip.y,
  );
  ctx.stroke();
  // Arm to the rod.
  ctx.strokeStyle = "#1a222c";
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(ax + 2, ay - 66); ctx.lineTo(rodBase.x + 6, rodBase.y + 2); ctx.stroke();
  return { tip, ax, ay };
}

/** Line, bobber, the hooked fish, splashes. */
function drawLineAndFish(ctx, state, world, t, tip) {
  if (!world) return;
  const lineTo = (x, y, sag) => {
    ctx.strokeStyle = "rgba(240,246,250,0.75)";
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + x) / 2, Math.min(tip.y, y) + sag, x, y);
    ctx.stroke();
  };
  if ((world.phase === PHASE_WAIT || world.phase === PHASE_BITE) && world.bobber) {
    const dip = world.phase === PHASE_BITE ? 7 + Math.sin(t * 30) * 2 : Math.sin(t * 2.2) * 2;
    const bx = world.bobber.x;
    const by = WATER_Y + 4 + dip;
    lineTo(bx, by - 4, 26);
    // Bobber: red over white, with a ring ripple.
    ctx.strokeStyle = "rgba(255,255,255,0.4)";
    ctx.beginPath(); ctx.ellipse(bx, WATER_Y + 5, 15 + Math.sin(t * 2.2) * 2, 4, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(bx, by, 7, 0, Math.PI); ctx.fillStyle = "#e8e4da"; ctx.fill();
    ctx.beginPath(); ctx.arc(bx, by, 7, Math.PI, Math.PI * 2); ctx.fillStyle = "#d8402e"; ctx.fill();
    if (world.phase === PHASE_BITE) {
      // The strike reads in the frame: a white "!" over the bobber.
      ctx.fillStyle = "#ffffff";
      ctx.font = "900 40px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("!", bx, by - 26 - Math.abs(Math.sin(t * 10)) * 5);
      ctx.strokeStyle = "rgba(216,64,46,0.8)";
      ctx.beginPath(); ctx.ellipse(bx, WATER_Y + 5, 26, 7, 0, 0, Math.PI * 2); ctx.stroke();
    }
  }
  if (world.phase === PHASE_FIGHT && world.fight) {
    const f = world.fight;
    lineTo(f.x - 20, f.y - 6, Math.max(2, 30 - f.tension * 26));
    const len = Math.min(235, 46 + Math.sqrt(f.kg) * 34 * (f.species.maxW > 30 ? 1.25 : 1));
    drawFish(ctx, f.species, f.x, f.y, len, {
      dir: -1,
      tilt: f.mode === "thrash" ? Math.sin(f.thrashPhase) * 0.24 : 0.06,
      glow: f.species.pattern === "glow",
    });
    if (f.memory) {
      // The gold tag of a remembered fish.
      ctx.fillStyle = "#ffc44d";
      ctx.beginPath(); ctx.arc(f.x + 8, f.y - 16, 6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#231a05";
      ctx.font = "900 9px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("★", f.x + 8, f.y - 12.5);
    }
  }
  if (world.splash > 0) {
    const sx = world.phase === PHASE_FIGHT && world.fight ? world.fight.x : world.bobber ? world.bobber.x : 0;
    if (sx) {
      ctx.strokeStyle = `rgba(255,255,255,${0.5 * world.splash})`;
      ctx.lineWidth = 2;
      for (let i = 0; i < 3; i += 1) {
        ctx.beginPath();
        ctx.ellipse(sx, WATER_Y + 4, 10 + (0.7 - world.splash) * 60 + i * 12, 3 + i * 2, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }
}

function drawWeatherFx(ctx, state, pal, t) {
  if (state.weather === "rain" || state.weather === "storm") {
    ctx.strokeStyle = "rgba(210,228,242,0.5)";
    ctx.lineWidth = 1.2;
    const drops = state.weather === "storm" ? 130 : 80;
    for (let i = 0; i < drops; i += 1) {
      const x = (i * 149 + t * 620) % (WIDTH + 60) - 30;
      const y = (i * 89 + t * 900) % HEIGHT;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 5, y + 15); ctx.stroke();
    }
  }
  if (state.weather === "fog") {
    ctx.fillStyle = "rgba(232,238,238,0.15)";
    for (let i = 0; i < 4; i += 1) {
      const y = 120 + i * 130 + Math.sin(t * 0.3 + i) * 8;
      ctx.fillRect(0, y, WIDTH, 52);
    }
  }
  if (pal.dark > 0.03) {
    ctx.fillStyle = `rgba(4,8,16,${pal.dark * 0.34})`;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
  }
}

/** Draw the whole scene for this frame. `t` is seconds of animation time. */
export function drawScene(ctx, state, world, t) {
  const pal = palette(state.hour, state.weather);
  drawSky(ctx, state, pal, t);
  drawFarShore(ctx, state, pal);
  drawWater(ctx, state, pal, t, world);
  const { tip } = drawAngler(ctx, state, world, pal, t);
  drawLineAndFish(ctx, state, world, t, tip);
  drawWeatherFx(ctx, state, pal, t);
  // Lantern light at night, if carried.
  if (pal.dark > 0.4 && state.upgrades.includes("lantern")) {
    const glow = ctx.createRadialGradient(196, WATER_Y - 60, 6, 196, WATER_Y - 60, 150);
    glow.addColorStop(0, "rgba(255,196,90,0.4)");
    glow.addColorStop(1, "rgba(255,196,90,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(40, WATER_Y - 220, 320, 320);
  }
}
