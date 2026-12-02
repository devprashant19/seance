// Renders the four blog cards in cards.html to PNG (1600x900 at 1.5x).
// Uses the Playwright install that already exists in G:\seance-film (no new repo dependency).
//   node docs/blog/src/render-cards.mjs
import { pathToFileURL, fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
const { chromium } = await import(pathToFileURL("G:/seance-film/node_modules/playwright/index.mjs").href);
const here = dirname(fileURLToPath(import.meta.url));
const out = join(here, "..", "images");
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1.5 });
await p.goto(pathToFileURL(join(here, "cards.html")).href);
await p.waitForTimeout(600);
const cards = [["c-h4", "hook-h4-physics-guard"], ["c-h2", "hook-h2-trace-to-test"], ["c-arch", "skeleton-crew-architecture"], ["c-kiro", "kiro-at-a-glance"]];
for (const [id, name] of cards) {
  await p.locator("#" + id).screenshot({ path: join(out, `${name}.png`) });
  console.log("wrote", `${name}.png`);
}
await b.close();
