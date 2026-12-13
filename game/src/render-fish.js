// render-fish.js — every fish in the game is drawn from its species
// record: body plan by tail type, markings by pattern, colours from
// the data table. The same drawing serves the fight, the catch panel
// and the almanac — and, drawn in one flat colour, the silhouettes of
// the species not yet caught.

/** Lighten (f > 0) or darken (f < 0) a #rrggbb colour. */
export function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const mix = (c) => Math.max(0, Math.min(255, Math.round(f >= 0 ? c + (255 - c) * f : c * (1 + f))));
  const r = mix((n >> 16) & 255);
  const g = mix((n >> 8) & 255);
  const b = mix(n & 255);
  return `rgb(${r},${g},${b})`;
}

/** Body depth as a fraction of length, by tail plan. */
function depthRatio(species) {
  switch (species.tail) {
    case "eel": return 0.13;
    case "fan": return 0.52;
    case "moon": return 0.68;
    case "shark": return 0.3;
    default: return 0.34;
  }
}

/** A tiny deterministic PRNG from a string, so spots never flicker between frames. */
function seededFrom(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822519);
    h ^= h >>> 13;
    return ((h >>> 0) % 10000) / 10000;
  };
}

/** The outline path of the fish's body, centred on (0,0), nose toward +x. */
function bodyPath(ctx, species, len) {
  const d = len * depthRatio(species);
  ctx.beginPath();
  if (species.tail === "eel") {
    ctx.moveTo(-len / 2, 0);
    ctx.quadraticCurveTo(0, -d, len / 2, -d * 0.3);
    ctx.quadraticCurveTo(len * 0.2, d * 0.4, -len / 2, d * 0.5);
    ctx.closePath();
    return d;
  }
  ctx.moveTo(len / 2, 0); // nose
  ctx.quadraticCurveTo(len * 0.18, -d * 0.62, -len * 0.28, -d * 0.34); // back
  ctx.quadraticCurveTo(-len * 0.42, -d * 0.16, -len * 0.4, 0); // to tail joint
  ctx.quadraticCurveTo(-len * 0.42, d * 0.16, -len * 0.28, d * 0.34);
  ctx.quadraticCurveTo(len * 0.18, d * 0.62, len / 2, 0); // belly
  ctx.closePath();
  return d;
}

/** The tail fin, drawn behind the body at its joint. */
function tailPath(ctx, species, len, d) {
  const jx = -len * 0.4;
  ctx.beginPath();
  switch (species.tail) {
    case "fork":
      ctx.moveTo(jx, 0);
      ctx.lineTo(jx - len * 0.16, -d * 0.62);
      ctx.lineTo(jx - len * 0.07, 0);
      ctx.lineTo(jx - len * 0.16, d * 0.62);
      break;
    case "fan":
      ctx.moveTo(jx, -d * 0.2);
      ctx.quadraticCurveTo(jx - len * 0.2, 0, jx, d * 0.2);
      break;
    case "moon":
      ctx.moveTo(jx, -d * 0.3);
      ctx.quadraticCurveTo(jx - len * 0.12, 0, jx, d * 0.3);
      break;
    case "shark":
      ctx.moveTo(jx, 0);
      ctx.lineTo(jx - len * 0.15, -d * 0.85);
      ctx.lineTo(jx - len * 0.05, -d * 0.1);
      ctx.lineTo(jx - len * 0.11, d * 0.45);
      break;
    case "eel":
      ctx.moveTo(jx, -d * 0.2);
      ctx.lineTo(jx - len * 0.1, 0);
      ctx.lineTo(jx, d * 0.3);
      break;
    default: // round
      ctx.moveTo(jx, -d * 0.34);
      ctx.quadraticCurveTo(jx - len * 0.15, 0, jx, d * 0.34);
  }
  ctx.closePath();
}

/** Markings, clipped inside the body path that is already current. */
function markings(ctx, species, len, d, flat) {
  const rnd = seededFrom(species.id);
  ctx.save();
  ctx.clip();
  if (species.pattern === "stripes") {
    ctx.fillStyle = flat ?? "rgba(20,26,32,0.35)";
    for (let i = 0; i < 5; i += 1) {
      const x = len * (0.22 - i * 0.13);
      ctx.fillRect(x, -d, len * 0.045, d * 2);
    }
  } else if (species.pattern === "spots") {
    ctx.fillStyle = flat ?? "rgba(24,20,14,0.4)";
    for (let i = 0; i < 16; i += 1) {
      const x = (rnd() - 0.5) * len * 0.72;
      const y = (rnd() - 0.5) * d * 0.8;
      ctx.beginPath();
      ctx.arc(x, y, len * (0.02 + rnd() * 0.022), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.pattern === "band") {
    ctx.fillStyle = flat ?? "rgba(20,26,32,0.32)";
    ctx.fillRect(-len / 2, -d * 0.1, len, d * 0.2);
  } else if (species.pattern === "mottled") {
    ctx.fillStyle = flat ?? "rgba(24,28,18,0.3)";
    for (let i = 0; i < 9; i += 1) {
      const x = (rnd() - 0.5) * len * 0.8;
      const y = (rnd() - 0.5) * d * 0.9;
      ctx.beginPath();
      ctx.ellipse(x, y, len * (0.05 + rnd() * 0.06), d * (0.16 + rnd() * 0.14), rnd() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.pattern === "glow") {
    ctx.fillStyle = flat ?? "rgba(255,244,190,0.85)";
    for (let i = 0; i < 7; i += 1) {
      const x = (rnd() - 0.5) * len * 0.7;
      const y = (rnd() - 0.5) * d * 0.7;
      ctx.beginPath();
      ctx.arc(x, y, len * 0.016, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Belly light, whatever the pattern.
  const grad = ctx.createLinearGradient(0, -d * 0.5, 0, d * 0.55);
  grad.addColorStop(0, "rgba(255,255,255,0)");
  grad.addColorStop(1, "rgba(255,255,255,0.28)");
  ctx.fillStyle = grad;
  ctx.fillRect(-len / 2, -d, len, d * 2);
  ctx.restore();
}

/**
 * Draw a species at (x, y) with body length `len` px.
 * opts: {dir: 1 faces right / -1 left, flat: single colour override
 * (silhouettes), alpha, tilt: radians, glow: boolean}
 */
export function drawFish(ctx, species, x, y, len, opts = {}) {
  const dir = opts.dir ?? 1;
  const flat = opts.flat ?? null;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((opts.tilt ?? 0) * dir);
  ctx.scale(dir, 1);
  ctx.globalAlpha = opts.alpha ?? 1;
  if (opts.glow || species.pattern === "glow") {
    ctx.shadowColor = flat ?? species.body;
    ctx.shadowBlur = 26;
  }
  const body = flat ?? species.body;
  const fin = flat ?? shade(species.body, -0.28);
  // Tail first, behind the body.
  const d = len * depthRatio(species);
  tailPath(ctx, species, len, d);
  ctx.fillStyle = fin;
  ctx.fill();
  // Dorsal fin (and the shark's unmistakable triangle).
  ctx.beginPath();
  if (species.tail === "shark") {
    ctx.moveTo(-len * 0.02, -d * 0.42);
    ctx.lineTo(-len * 0.12, -d * 1.25);
    ctx.lineTo(-len * 0.24, -d * 0.4);
  } else if (species.tail === "fan" || species.id === "grayling") {
    ctx.moveTo(len * 0.08, -d * 0.45);
    ctx.quadraticCurveTo(-len * 0.05, -d * 1.15, -len * 0.2, -d * 0.42);
  } else {
    ctx.moveTo(len * 0.12, -d * 0.48);
    ctx.quadraticCurveTo(0, -d * 0.85, -len * 0.18, -d * 0.4);
  }
  ctx.closePath();
  ctx.fillStyle = fin;
  ctx.fill();
  // Body.
  bodyPath(ctx, species, len);
  if (flat) {
    ctx.fillStyle = flat;
  } else {
    const grad = ctx.createLinearGradient(0, -d * 0.55, 0, d * 0.55);
    grad.addColorStop(0, shade(species.body, 0.18));
    grad.addColorStop(0.55, species.body);
    grad.addColorStop(1, shade(species.body, -0.22));
    ctx.fillStyle = grad;
  }
  ctx.fill();
  if (!flat) markings(ctx, species, len, d, null);
  // Pectoral fin, gill line, eye.
  ctx.beginPath();
  ctx.ellipse(len * 0.12, d * 0.18, len * 0.07, d * 0.16, 0.7, 0, Math.PI * 2);
  ctx.fillStyle = fin;
  ctx.globalAlpha = (opts.alpha ?? 1) * 0.85;
  ctx.fill();
  ctx.globalAlpha = opts.alpha ?? 1;
  if (!flat) {
    ctx.strokeStyle = "rgba(15,20,24,0.35)";
    ctx.lineWidth = Math.max(1, len * 0.008);
    ctx.beginPath();
    ctx.arc(len * 0.3, 0, d * 0.34, -0.9, 0.9);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(len * 0.36, -d * 0.12, Math.max(1.6, len * 0.028), 0, Math.PI * 2);
    ctx.fillStyle = "#10151a";
    ctx.fill();
    ctx.beginPath();
    ctx.arc(len * 0.37, -d * 0.15, Math.max(0.6, len * 0.01), 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    ctx.fill();
  }
  ctx.restore();
}

/** The underwater shadow of a fish: flat, dark, and — with sonar — faintly tinted by species. */
export function drawFishShadow(ctx, species, x, y, len, sonar) {
  drawFish(ctx, species, x, y, len, {
    flat: sonar ? shade(species.body, -0.35) : "rgba(8,18,28,0.55)",
    alpha: sonar ? 0.75 : 0.9,
    dir: 1,
  });
}
