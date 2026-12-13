// STILLWATER — The Lake Remembers: hand-in program.
//
// The grader runs this file (Node 22.18+, TypeScript as it stands). It
// copies the entry — the static game in game/ and the screenshots in
// screenshots/ — into the output directory, then writes the dossier the
// judge reads with the kit's vendored buildDossier, under the scorer's
// caps (at most 4 screenshots of at most 256 KiB each, dossier text
// capped at 160 KiB, game/ at most 993 entries and 48 MiB).
//
// Locally:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Without MAKEFUN_OUTPUT_DIR and without a real /output, a plain local
// run falls back to ./out beside this file so it never copies the
// entry onto itself.

import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier, DossierError, type DossierCaps } from "./vendor/makefun-game.ts";

const here = fileURLToPath(new URL(".", import.meta.url));

const out =
  process.env.MAKEFUN_OUTPUT_DIR ??
  (existsSync("/output") ? "/output" : join(here, "out"));

mkdirSync(out, { recursive: true });
for (const folder of ["game", "screenshots"]) {
  const from = join(here, folder);
  if (existsSync(from)) cpSync(from, join(out, folder), { recursive: true });
}

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, "dossier.json"), buildDossier(out, caps));
  console.log(`STILLWATER handed in: game/ + screenshots/ copied to ${out}, dossier.json written.`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`STILLWATER hand-in refused: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
