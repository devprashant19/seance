# Social posts (Social Blitz Prize: the hashtag must come FIRST)

## X / Twitter: thread (YouTube video in post 1, then attach the image named under each post)

**1/** (YouTube video: `https://youtu.be/wdTlGj5SruA` — or upload the video directly)
#KiroweenHackathon26 My favourite thing about Kiro: agent hooks that run my property tests on every save so my phone physics lab can't quietly lie anymore. 👻

▶ Demo (2:31): https://youtu.be/wdTlGj5SruA
🔗 Try it: https://seance-kiro.vercel.app

**2/** (image: `images/earlier-build.jpg`)
An earlier build ran a spin experiment with NO data and said "Newton approves · error 0.00%". Zero against zero. 😬

**3/** (image: `images/stamp.jpg`)
So we took its yes away. No data → no verdict. Error bar over 20% → "Too uncertain to judge". A fast-check property now proves it can never approve a vague result.

**4/** (image: `images/hook-h4-physics-guard.png`)
Kiro hook H4: every save in the physics code type-checks units and runs the property tests. H2 turns a real phone recording (via our MCP tool record_trace) into a regression test.

**5/** (image: `images/skeleton-crew-architecture.png`)
Skeleton Crew: one sensor core, two apps — a physics lab (with a live Motion Twin) and a ghost choir where every phone sings. 45 specs · 9 hooks · 4 agents · 14 MCP tools.

🔗 https://seance-kiro.vercel.app
💻 https://github.com/devprashant19/seance

## LinkedIn: feed post (attach `images/cover.jpg` or the video)

#KiroweenHackathon26 What I loved most about building with Kiro: hooks that keep you honest.

I built Séance for Kiroween 2026. Scan a QR code and any phone becomes a physics instrument (pendulum, free fall, spin — with a live Motion Twin rebuilt from the sensor data), or a singing ghost in a multiplayer choir. No app, no install.

The best moment was a bug. An earlier build approved an experiment that had no data at all: "Newton approves, error 0.00 %". With Kiro:
• a spec now says no data → no verdict, and a vague result → "Too uncertain to judge";
• hook H4 runs 62 property-based tests every time physics code is saved;
• hook H2 turns a real phone recording into a regression test, through our own MCP server.

45 specs, 10 steering docs, 4 custom agents, 9 hooks, 14 MCP tools, 431 passing tests.

▶ Demo (2:31): https://youtu.be/wdTlGj5SruA
🔗 Try it: https://seance-kiro.vercel.app
💻 Code: https://github.com/devprashant19/seance

#Kiro #Hackathon #PhysicsEducation #WebDev #OpenSource
