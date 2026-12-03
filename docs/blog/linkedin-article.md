# My phone physics lab lied to me, and how Kiro made it honest 👻

*Written as part of the Kiroween 2026 hackathon (Skeleton Crew category).*

**Try it:** https://seance-kiro.vercel.app · **Demo (2:31):** https://youtu.be/wdTlGj5SruA · **Code:** https://github.com/devprashant19/seance

![Séance end card](https://raw.githubusercontent.com/devprashant19/seance/main/docs/blog/images/cover.jpg)

Plenty of schools have no physics lab, yet every student carries an accelerometer, a gyroscope, a microphone and a camera. I built **Séance** to open them up. Scan a QR code and your phone's sensors stream to a laptop, with no app and no install (the phone page is 3.38 kB). A 3D ghost on the laptop *is* your phone: tilt it and it turns, shake it and it gets dizzy.

## One skeleton, two apps
For Kiroween's Skeleton Crew category I built one shared core, `seance-core`, that turns every phone sensor into a typed "spirit" with real units and uncertainty. Two very different apps grow from it:
- **Poltergeist Lab**: pendulum, free fall, spin and resonance experiments, judged by an Oracle;
- **Banshee Choir**: every phone becomes a singing ghost.

![Architecture](https://raw.githubusercontent.com/devprashant19/seance/main/docs/blog/images/skeleton-crew-architecture.png)

## Motion Twin: seeing what the sensor actually did
Beside the live chart, **Motion Twin** animates what the phone or object is physically doing, reconstructed from that experiment's own sensor data—labelled `"Reconstructed from your <sensor>"` alongside a toggleable `"Model"` overlay. With no data or no detected motion, the twin stays still and displays the refusal state (e.g. `"No spin detected"`).

![Pendulum Motion Twin beside the live gyroscope chart — replay of a bundled synthetic demo trace](https://raw.githubusercontent.com/devprashant19/seance/main/docs/blog/images/ui-pendulum-twin.png)

## The day the Oracle lied
An earlier build ran a spin experiment with **no data** and said "Newton approves · Error 0.00 %". Zero against zero. We changed the spec:
- no data means no verdict;
- no accepted answer means no pass;
- always show the measurement *and* its error bar.

Later, a real hand-held pendulum gave 15 ± 6 m/s² and *still* passed, so the Oracle now says **"Too uncertain to judge"** whenever the error bar is over 20 %. A property-based test makes sure it can never approve above that line.

![The refusal](https://raw.githubusercontent.com/devprashant19/seance/main/docs/blog/images/stamp.jpg)

## What Kiro changed for me
- **Specs first (45 docs):** writing down what the right answer is, and how wrong it may be, before code.
- **Steering (10 docs):** `units.md` made bare numbers a review failure.
- **Custom agents (4):** a physicist that "refuses unitless physics".
- **Agent hooks (9):**
  - every save in the physics code runs the property tests (H4);
  - a real phone recording becomes a regression test (H2).
- **MCP (14 tools):** Kiro can read a phone's live sensors in the room.
- **Tests:** 431 passing across 66 files, 62 of them property-based.

![Hook H4](https://raw.githubusercontent.com/devprashant19/seance/main/docs/blog/images/hook-h4-physics-guard.png)

Results: on simulated phones with known answers, the pendulum gives 9.81 ± 0.05 m/s² against a truth of 9.81. On a real phone, a 40 cm drop recorded live through the MCP measured 0.43 ± 0.03 m, and that recording now runs as a replay test.

Every phone is already a lab. Séance just opens it.

#KiroweenHackathon26 #Kiro #Hackathon #PhysicsEducation #WebDev
