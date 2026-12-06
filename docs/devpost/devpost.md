<!-- Devpost form fields: paste these into the separate fields on the submission form, not into the story. -->

**Project name:** Lab Rat

**Tagline:** Your nights are already an experiment. Lab Rat finds the ones in your Sensor Bio data and tells you honestly how many more nights it needs to know.

**Built with:** python, fastapi, httpx, uvicorn, uv, pytest, ruff, mypy, react, typescript, vite, oxlint, vercel, sensor-bio

**Links:** Live https://lab-rat.vercel.app · Video `[confirm: demo video URL]` · Repo `[confirm: repo URL, github.com/toyeshhm/body-clock is private today]`

**Team:** toyeshhm (solo)

<!-- Checked against live-and-polish at d10b0ff (Sunday 3:09 AM, live nights get steps and recovery). Every static number is from data/results.json as built Sunday 1:10 AM. The live numbers come from pressing Sync on P02 on Sunday morning: one real night, Dec 4 into Dec 5. -->
<!-- Images: the main session hosts images/ at https://lab-rat-assets.vercel.app. The section titles are images too, as on the Odyssey Dojo and Dance Fantasy pages; devpost-no-images.md keeps them as text. -->


---

![Lab Rat landing page: an engraved hand wearing the band on chart paper](https://lab-rat-assets.vercel.app/landing.jpg)

**Lab Rat** finds the natural experiments already in the nights your Sensor Bio band measured and judges each one honestly: the gap, whether chance could explain it, and how many more nights it needs to tell. It reports differences, never causes, and gives no medical advice.

Live: https://lab-rat.vercel.app (start with P04).

![Inspiration](https://lab-rat-assets.vercel.app/h-inspiration.png)

Health advice is generic. Your band already measured nights you went to bed at 11 and at 3, days of 11,000 steps and of 3,000, and a week of Thanksgiving break. But most people here have 5 to 11 nights, so each side of a comparison holds 2 to 11, and patterns that small are mostly noise. Sensor Bio's CEO Bruce Smith: "If that signal is wrong, everything built on top of it is wrong." Lab Rat says "not yet" when the nights can't tell, and how close they are.

![151 nights from 19 people. 0 of 350 tests "likely real" after correction. 1 more late night needed for P04's REM gap.](https://lab-rat-assets.vercel.app/stats.png)

![What it does](https://lab-rat-assets.vercel.app/h-what-it-does.png)

**Last night:** eight band numbers against the person's own average (sleep score, REM, deep sleep, bedtime, resting heart rate, HRV, recovery, steps). People are P01 to P19; the picker shows the 17 with at least 3 nights. Log in is a demo with no accounts.

![P04's last-night tiles](https://lab-rat-assets.vercel.app/tiles.jpg)

**Findings:** four splits per person, each tested on 7 sleep measures (sleep score, deep, REM, time to fall asleep, resting heart rate and HRV in sleep, recovery):

- late vs early bedtimes (at the person's median bedtime)
- active vs quiet days (at the median steps)
- workout vs rest days
- Thanksgiving break (evenings of Nov 25 to 29) vs school days

Each card leads with the measure closest to an answer, shows a dot per night, and gives a verdict: **likely real** (corrected q below 0.05, at least 3 nights a side), **need N more nights** (power estimate, counting both sides), **too noisy to tell yet** (over 60 nights a side), or **no sign of a difference yet**. P04's late bedtimes, all after 2 AM, went with 69 minutes of REM against 125 on the 4 earlier nights: need 1 more night. The Thanksgiving card says the break is over, so read it as a hint.

![P04's findings](https://lab-rat-assets.vercel.app/findings.jpg)

Nothing reaches "likely real" yet: 50 cards, 350 tests, smallest corrected q 0.11. 29 cards name a number of nights; 26 need 25 or fewer.

![All 7 measures for P04's late-bedtime card](https://lab-rat-assets.vercel.app/all-measures.jpg)

**The room:** each person against themselves, then a sign-flip test across people. Late bedtimes went with 6 fewer sleep-score points across 17 people, 13 the same way: "not clear yet" after correcting across 21 room tests.

**Habits:** rules on nights the band already measured (in bed by a time, at least N steps, a workout, a sleep measure target), with nothing logged by hand. Each shows a mark per night (no data doesn't break a streak), recent nights kept, the streak and a progress chart. "What the band says" compares kept and missed nights on the measure the matching finding led with, corrected over the same test family, so a habit can't claim more than its card. P04's earlier bedtime: REM 132 vs 78 minutes on 3 kept and 4 missed nights, need 3 more nights. "Track it as a habit" turns a finding into one; suggestions use the person's medians; habits live in the browser.

![P04's earlier-bedtime habit with progress open](https://lab-rat-assets.vercel.app/habit-progress.jpg)

![The new-habit dialog](https://lab-rat-assets.vercel.app/habit-editor.jpg)

**Sync from Sensor Bio:** the export ends with the night of Dec 3. On the demo laptop, which holds the API key, Sync pulls every night since, with that day's recovery and steps, and re-judges every card. On P02 one real night (Dec 4 into 5) turned late bedtimes from "+2 min time to fall asleep, need 9 more nights" (4 late nights, 5 early) into "−17 pts sleep score, need 1 more night" (late 76 vs early 93 pts), and filled in recovery (52 pts) and steps (3,070).

![P02 before Sync](https://lab-rat-assets.vercel.app/sync-before.jpg)

![P02 after Sync, the new night in green](https://lab-rat-assets.vercel.app/sync-after.jpg)

![P02's tiles after Sync, with recovery and steps from the API](https://lab-rat-assets.vercel.app/sync-tiles.jpg)

![How I built it](https://lab-rat-assets.vercel.app/h-how-we-built-it.png)

![Pipeline: Read, Split, Judge, Track](https://lab-rat-assets.vercel.app/pipeline.png)

1. **Read** the export (sleep_and_scores, activity, workouts): the longest sleep per wake date, so naps drop out; a night belongs to its evening; bedtime as hours after noon so 23:30 and 00:30 sort right.
2. **Split** in `experiments.py`, keeping splits with at least 2 nights a side.
3. **Judge** in `stats.py`, standard library only: exact permutation tests up to 100,000 splits, else 20,000 seeded shuffles; Benjamini-Hochberg across every measure a person's cards test; nights needed at 80% power, alpha 0.05.
4. **Track:** the React app runs the same test and verdicts in TypeScript for habits.

![Architecture: export and REST API into FastAPI on the demo laptop; only results.json goes to Vercel](https://lab-rat-assets.vercel.app/architecture.png)

- **Data:** the export's 151 nights from 19 anonymized people, plus the REST API (`GET /v1/sleep`, `/v1/scores`, `/v1/step/details`) over HTTP/2 with httpx. HTTP/1.1 gets status 464, and Python's `requests` can't speak HTTP/2.
- **API checked against the export:** on its last 4 wake dates, 361 of 362 sleep values matched across 19 people, and recovery and steps matched on 12 person-days. The miss, P01's Dec 2 sleep score (36 vs 62), carries a 25-point movement penalty, so Sensor Bio most likely re-scored it. The app never shows the API's copy of an export night.
- **Every number checked:** `tests/test_numbers.py` rebuilds every night from the export CSVs with its own code and checks every tile, card and room row. It caught a planted error in a tile and in a card average.
- **Privacy:** only P01 to P19 leave the laptop. The label-to-ID file, raw export and API key stay there; `make deploy` ships the static app and `results.json`, and the hosted copy has no live pull.

![Built with](https://lab-rat-assets.vercel.app/h-tech-stack.png)

| CATEGORY | TECHNOLOGIES |
|---|---|
| Sensor Bio data | Dashboard export and REST API (`/v1/sleep`, `/v1/scores`, `/v1/step/details`) |
| Backend | Python 3.12, FastAPI, httpx over HTTP/2, uvicorn, uv |
| Statistics | Python standard library: permutation tests, sign-flip test, Benjamini-Hochberg, power estimate |
| Frontend | React 19, TypeScript 7 (strict), Vite 8, oxlint |
| Hosting | Vercel: static app plus `results.json` |
| Checks | pytest (41 tests, including the number check), ruff, mypy (strict), tsc (strict) |
| Tools | Claude Code to build, Codex to review |
| Art | Engraved hand started as a FLUX.2 Klein picture on my laptop, redrawn in code; Pixelify Sans and Atkinson Hyperlegible |

![Challenges](https://lab-rat-assets.vercel.app/h-challenges.png)

- **Small samples:** no bell curve at 2 to 11 nights a side, so permutation tests instead of t-tests.
- **Many measures:** up to 4 experiments on 7 measures per person would find something by luck; Benjamini-Hochberg corrects for it.
- **Back-to-back nights:** shuffles assume nights are exchangeable. Across 14 people with 5+ consecutive nights, mean lag-1 correlation per measure runs −0.20 to +0.09, so whole-night shuffles stand; block shuffles would discard most splits.
- **Docs vs API:** the docs say millisecond timestamps, Open Wearables reported seconds. The parser reads both (past 1e11 means milliseconds; 1e11 seconds is the year 5138). The real pull came back in milliseconds.
- **Bugs Codex caught:** live nights marked by list position, so a shifted median turned the wrong dot green; "need N more nights" counting only the smaller side (six cards moved from "need 1 more night" to "too noisy"); habits using raw p while cards used corrected q (P12's workout habit said "likely real", its card "need 9 more nights"); a live night using the export's partial last-day steps; a browser test enumerating 5.2 million splits, about 3 s per habit, now 15 ms; two local debug routes that returned user IDs and raw sleep, now removed.
- **First UI:** a pixel vivarium (cage, room, picker) that was hard to follow. I rebuilt it Saturday night as a landing page and one dashboard, kept the look, and had findings back on screen by 12:35 AM.

![Accomplishments](https://lab-rat-assets.vercel.app/h-accomplishments.png)

- Verdicts that count nights: "need 1 more night" says what to do next.
- A live pull that adds a night and re-judges every card on stage.
- An independent check of every number on screen, with no user ID leaving the laptop.

![What I learned](https://lab-rat-assets.vercel.app/h-learned.png)

- "Not yet" is an answer when it comes with a number of nights.
- A correction has to follow a number everywhere it appears.
- Check an API against data you already trust.

![What's next](https://lab-rat-assets.vercel.app/h-next.png)

- More nights; most cards say how many they need.
- Workouts for live nights (today a live night never counts as a rest day).
- Each band's own time zone (the live pull assumes Central time; every band here was in Austin).
- Recheck the back-to-back test when longer runs arrive.
- Accounts, so habits can leave the browser.

*Sources: Bruce Smith quote from Sensor Bio's Innovators' Network announcement on [Digital Journal](https://www.digitaljournal.com/pr/news/access-newswire/sensor-bio-joins-innovators-network-1248681821.html); seconds-or-milliseconds note from [Open Wearables](https://openwearables.io/docs/providers/sensorbio-api-integration). Fonts: Pixelify Sans (Pixelify Sans Project Authors) and Atkinson Hyperlegible (Braille Institute), SIL Open Font License 1.1. I made the hand picture with FLUX.2 Klein 4B on my laptop.*
