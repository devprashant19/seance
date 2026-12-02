#!/usr/bin/env node
// Builds both apps for a single-origin deploy (Vercel): Poltergeist Lab at / and Banshee Choir at /choir/.
//   node scripts/build-web.mjs        → apps/poltergeist-lab/dist (with dist/choir inside)
// Needs VITE_RELAY_URL in the environment for production (wss://<relay host>); without it the apps use
// the same-origin /relay path, which only exists on the local dev server.
import { execSync } from "node:child_process";
import { cpSync, existsSync, rmSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const run = (cmd) => { console.log(`\n$ ${cmd}`); execSync(cmd, { cwd: root, stdio: "inherit" }); };

if (!process.env.VITE_RELAY_URL) {
  console.warn("⚠ VITE_RELAY_URL is not set: phones will not reach a relay on a deployed site.");
}

for (const pkg of ["seance-core", "seance-sonify", "seance-avatars", "poltergeist-lab", "banshee-choir"]) {
  run(`pnpm --filter ${pkg} --if-present build`);
}

const lab = resolve(root, "apps/poltergeist-lab/dist");
const choir = resolve(root, "apps/banshee-choir/dist");
if (!existsSync(lab) || !existsSync(choir)) throw new Error("An app build produced no dist folder.");
rmSync(resolve(lab, "choir"), { recursive: true, force: true });
cpSync(choir, resolve(lab, "choir"), { recursive: true });
console.log("\n✓ apps/poltergeist-lab/dist ready (Lab at /, Choir at /choir/)");
