# Publishing the blog posts (Bonus Blog Prize + Social Blitz)

**Rules from Devpost:**
- The blog must be public, published inside the submission period, and say it was written for Kiroween 2026 (every version does, in its first line).
- Social posts must **start with `#KiroweenHackathon26`**.
- Put both URLs in the Devpost form.

## Step 0: two replacements, everywhere in this folder
| Token | Replace with |
| :-- | :-- |
| `{{LIVE_URL}}` | your Vercel URL |
| `{{VIDEO_URL}}` | your YouTube URL (the video must be **Public**) |

## Step 1: images
The posts point at `https://raw.githubusercontent.com/devprashant19/seance/main/docs/blog/images/...`, so **push `docs/blog/images/` first** (commit `docs/blog/`, but not `docs/blog/raw/`). If you'd rather not wait, upload the files from `images/` straight into each editor.

| File | What it is |
| :-- | :-- |
| `cover.jpg` | End card: ghost + SÉANCE + tagline (cover image, from the demo film) |
| `sealed.jpg` | The phone with its four sensors sealed behind glass (from the demo film) |
| `title.jpg` | The title reveal (from the demo film) |
| `possession.jpg` | Real footage: the ghost follows the phone in the hand (from the demo film) |
| `skeleton.jpg` | `seance-core` stack with the two apps attached (from the demo film) |
| `skeleton-crew-architecture.png` | Architecture diagram (phone → relay → core → two apps, plus 14 MCP tools; re-rendered) |
| `pendulum-verdict.jpg` | Real pendulum run with the app's own result (from the demo film) |
| `earlier-build.jpg` | Historical evidence: the earlier build's real screenshot (Newton approves · 0.00 %) |
| `stamp.jpg` | "No spin detected" refusal stamp (from the demo film) |
| `rules.jpg` | The three rules plus the error bar (from the demo film) |
| `proof.jpg` | Simulated proof: the test count at filming time (from the demo film) |
| `kiro-specs.jpg` | The `.kiro` tree and the pendulum spec at filming time (from the demo film) |
| `kiro-physicist.jpg` | The physicist agent's real definition (from the demo film) |
| `kiro-hook.jpg` | The hook flow: save → PostFileSave → type-check → property tests (from the demo film) |
| `kiro-mcp.jpg` | Kiro ⇄ MCP server ⇄ relay ⇄ phone (from the demo film) |
| `hook-h4-physics-guard.png` | H4's real definition plus the **real output of its command** (`6.93s`) and `pnpm test` (`417` tests in `63` files, `62` PBTs; re-rendered) |
| `hook-h2-trace-to-test.png` | H2's real definition and the flow (re-rendered) |
| `kiro-at-a-glance.png` | `45` specs · `10` steering · `4` agents · `9` hooks · `14` MCP tools · `62` property tests (`73` files in `.kiro`; re-rendered) |
| `ui-home.png` | Home page with interactive 3D ghost avatar (1600×900) |
| `ui-session.png` | Séance QR pairing lobby (`1600×900`) |
| `ui-lab.png` | Poltergeist Lab experiment grid (`1600×900`) |
| `ui-pendulum-twin.png` | Pendulum Motion Twin beside live gyroscope chart (replay of a bundled synthetic demo trace) |
| `ui-verdict.png` | The Oracle on the bundled pendulum demo after the replay fix: 9.92 ± 0.08 m/s², "The veil is thin" (replay of a bundled synthetic demo trace) |
| `ui-spin-result.png` | Spin & Find the Chip result: chip located 4.1 cm from the spin centre, Motion Twin r = 4.09 cm (replay of a bundled synthetic demo trace) |
| `ui-ghost-ear.png` | Ghost Ear Lab audio-first interface (`1600×900`) |
| `ui-choir-stage.png` | Banshee Choir stage: QR join card, scale/instrument controls, the keyboard player's 3D ghost |
| `ui-phone-join.png` | Mobile join page (`390×844` @ 3×) |
| `_contact-sheet.jpg` | Labelled thumbnail grid of every image in `docs/blog/images/` for visual review |

## Step 2: publish
| Platform | File | How |
| :-- | :-- | :-- |
| **dev.to** (main post) | `devto.md` | New post → paste the whole file (front matter included). Set `published: true` when ready. Tags are already set (`kiro, hackathon, webdev, physics`). The `{% embed %}` line plays the video inline |
| **Hashnode** | `hashnode.md` | New article → paste. The `%[url]` line embeds YouTube. Set the canonical URL to the dev.to post to avoid duplicate-content issues |
| **Medium** | `medium.md` | Import or paste. Put the YouTube link on its own line (it auto-embeds). Add the 5 tags at the bottom, then delete that line. Set the canonical link to dev.to |
| **LinkedIn article** | `linkedin-article.md` | Write article → paste, and upload the images where shown |
| **LinkedIn post** | `social-posts.md` | Hashtag first. Attach the cover image or the video |
| **X thread** | `social-posts.md` | 5 posts, each with its image. Hashtag first in post 1 |

Put the **dev.to URL** in Devpost's blog field, and the **X or LinkedIn post URL** in the social field.

## Step 3: real Kiro hook screenshots (only you can take these, inside Kiro)
The images in this folder show the hooks' **real definitions** and the **real output of the command H4 runs**, executed directly. Judges will value screenshots of the hooks actually **firing in Kiro**. I can't operate the Kiro IDE window from here, so please capture these and save them to `docs/evidence/kiro/`:

1. **H4 firing on save.**
   - Open `apps/poltergeist-lab/src/experiments/pendulum-g/analysis.ts` in Kiro.
   - Add a blank line and save.
   - Screenshot the hook notification or panel showing `h4-physics-guard-checks` running and its "OK … all tests passed" result → `h4-firing.png`.
2. **H4b agent review.**
   - Save `apps/poltergeist-lab/src/experiments/pendulum-g/theory.ts`.
   - Screenshot the agent hook's reply ("Physics guard: OK" or its findings) → `h4b-review.png`.
3. **H2 firing after an MCP call.**
   - With the phone joined, ask Kiro: *"Use the seance MCP tool record_trace to record 10 s of the pendulum experiment"*.
   - Screenshot the MCP tool call, then the H2 hook creating `apps/poltergeist-lab/test/traces/<id>.replay.test.ts` → `h2-mcp-trace.png` and `h2-test-created.png`.
4. **Hooks panel overview.** Screenshot Kiro's hooks list showing all 9 hooks enabled → `hooks-panel.png`.
5. **The physicist agent.** Screenshot an agent chat where the physicist answers about a trace → `physicist-agent.png`.

Then add them to the posts. A good place is right under the "4. Agent hooks" heading, with a caption like *"H4 firing in Kiro on save."*
