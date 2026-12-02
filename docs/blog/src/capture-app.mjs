// Screenshots of the real running app for the blog (dev server on :5173 / :5174).
// Uses the Playwright install in G:\seance-film (no repo dependency).
//   set PLAYWRIGHT_BROWSERS_PATH=G:\ms-playwright && node docs/blog/src/capture-app.mjs
import { pathToFileURL, fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
const { chromium } = await import(pathToFileURL("G:/seance-film/node_modules/playwright/index.mjs").href);
const OUT = join(dirname(fileURLToPath(import.meta.url)), "..", "images");
const LAB = "http://localhost:5173", CHOIR = "http://localhost:5174";
const b = await chromium.launch({ args: ["--use-gl=angle", "--ignore-gpu-blocklist"] });
const desk = await b.newContext({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1.5 });
const phone = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
const settle = (p, ms = 1800) => p.waitForTimeout(ms);
const shot = async (p, name) => { await p.screenshot({ path: join(OUT, name) }); console.log("wrote", name); };

async function replay(p, labelMatch) {
  await p.goto(LAB + "/replay", { waitUntil: "networkidle" }); await settle(p, 1500);
  const sel = p.locator("select").first();
  const opts = await sel.locator("option").allTextContents();
  const i = opts.findIndex((o) => labelMatch.test(o));
  if (i < 0) throw new Error("trace not found: " + labelMatch + " in " + opts.join(" | "));
  await sel.selectOption({ index: i }); await settle(p, 800);
}

const p = await desk.newPage();
await p.goto(LAB + "/", { waitUntil: "networkidle" }); await settle(p, 2500); await shot(p, "ui-home.png");
await p.goto(LAB + "/session", { waitUntil: "networkidle" }); await settle(p, 2500); await shot(p, "ui-session.png");
await p.goto(LAB + "/lab", { waitUntil: "networkidle" }); await settle(p); await shot(p, "ui-lab.png");

// Pendulum mid-swing: live chart + Motion Twin (replay of a bundled synthetic demo trace)
await replay(p, /Pendulum.*iPhone/i);
await p.getByRole("button", { name: /play/i }).first().click(); await p.waitForTimeout(6000);
await p.locator("text=MOTION TWIN").first().scrollIntoViewIfNeeded().catch(() => {});
await p.evaluate(() => window.scrollBy(0, -120)); await settle(p, 400); await shot(p, "ui-pendulum-twin.png");
// Verdict for the same trace
await p.getByRole("button", { name: /skip to verdict/i }).first().click(); await settle(p, 2500);
await p.evaluate(() => window.scrollTo(0, 0)); await settle(p, 400); await shot(p, "ui-verdict.png");

// Spin with no spin: the refusal and a still twin
await replay(p, /spin/i);
await p.getByRole("button", { name: /skip to verdict/i }).first().click(); await settle(p, 2500);
await shot(p, "ui-spin-refusal.png");

await p.goto(LAB + "/hear", { waitUntil: "networkidle" }); await settle(p); await shot(p, "ui-ghost-ear.png");

// Choir with the laptop keyboard singing
await p.goto(CHOIR + "/choir/", { waitUntil: "networkidle" }); await settle(p, 2500);
for (const k of ["a", "s", "d", "f", "g"]) { await p.keyboard.down(k); await p.waitForTimeout(180); await p.keyboard.up(k); }
await p.keyboard.down("g"); await p.waitForTimeout(500); await shot(p, "ui-choir-stage.png"); await p.keyboard.up("g");

// Phone join page
const q = await phone.newPage();
await q.goto(LAB + "/join.html", { waitUntil: "networkidle" }).catch(() => {}); await settle(q, 1500); await shot(q, "ui-phone-join.png");
await b.close();
