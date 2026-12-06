<!-- Devpost form fields: paste these into the separate fields on the submission form, not into the story. -->

**Project name:** Lab Rat

**Tagline:** Your nights are already an experiment. Lab Rat finds the ones in your Sensor Bio data and tells you honestly how many more nights it needs to know.

**Built with:** python, fastapi, httpx, uvicorn, uv, pytest, ruff, mypy, react, typescript, vite, oxlint, vercel, sensor-bio

**Links:** Live https://lab-rat.vercel.app · Video `[confirm: demo video URL]` · Repo `[confirm: repo URL, github.com/toyeshhm/body-clock is private today]`

**Team:** toyeshhm (solo)

<!-- Checked against live-and-polish at d10b0ff (Sunday 3:09 AM, live nights get steps and recovery). Every static number is from data/results.json as built Sunday 1:10 AM. The live numbers come from pressing Sync on P02 on Sunday morning: one real night, Dec 4 into Dec 5. -->
<!-- Images: the main session hosts images/ at https://lab-rat-assets.vercel.app. The section titles are images too, as on the Odyssey Dojo and Dance Fantasy pages; devpost-no-images.md keeps them as text. -->

---

![The Lab Rat landing page: an engraved hand wearing the band on red chart paper, next to "Find out what goes with your best sleep."](https://lab-rat-assets.vercel.app/landing.jpg)

Three nights since Thanksgiving, P04 went to bed after 2 AM. On those nights the band measured 69 minutes of REM sleep on average. On P04's four earlier nights, 125.

A chart makes that look settled. Lab Rat says: need 1 more night.

**Lab Rat** finds the experiments already sitting in the nights your Sensor Bio band measured, and judges each one honestly. It reports the gap the band measured, whether chance could explain it, and how many more nights it needs to tell. It never says why.

![Inspiration](https://lab-rat-assets.vercel.app/h-inspiration.png)

Health advice is generic. Go to bed earlier. Walk more. Work out. Nobody can tell you whether any of it goes with better sleep for you.

You can't run a sleep study on yourself. Except you already did. Some nights you went to bed at 11 and some at 3. Some days you walked 11,000 steps and some days 3,000. Thanksgiving break was a week off school. Your band measured all of it.

![151 nights from 19 people's Sensor Bio bands. 0 of 350 tests called "likely real" after correction, so far. 1 more late night: Lab Rat's estimate for P04's REM gap.](https://lab-rat-assets.vercel.app/stats.png)

The catch is size. Most people here have 5 to 11 nights, so each side of a comparison holds 2 to 11 of them. With samples that small, any chart will find a pattern, and most of those patterns are noise.

Bruce Smith, Sensor Bio's CEO, put it this way: "If that signal is wrong, everything built on top of it is wrong." I took that as the brief. Lab Rat has to say "not yet" when the nights can't tell, and say how close they are.

![What it does](https://lab-rat-assets.vercel.app/h-what-it-does.png)

### Last night

![P04's Last night: eight tiles from the band (sleep score 94 pts, REM 135 min, deep sleep 98 min, bedtime 23:18, resting heart rate 49 bpm, HRV 55 ms, recovery 100 pts, steps 11,579), each against P04's own average, with a trend line.](https://lab-rat-assets.vercel.app/tiles.jpg)

Log in (the demo has no accounts) and pick a person. P01 to P19 stand in for the 19 people in the export, and the picker shows the 17 with at least 3 nights. The first screen is last night: sleep score, REM, deep sleep, bedtime, resting heart rate, HRV, recovery and steps, each against that person's own average.

### What your nights already show

![P04's findings: Late bedtimes, −56 min REM sleep, need 1 more night. Active days, −24 pts sleep score, need 11 more nights. Thanksgiving break, +24 pts sleep score, which can't collect more nights. Each card has a dot for every night and a line on how everyone else moved.](https://lab-rat-assets.vercel.app/findings.jpg)

Lab Rat looks for four natural experiments in each person's nights:

- **Late against early bedtimes,** split at that person's median bedtime.
- **Active against quiet days,** split at that person's median steps.
- **Workout days against rest days.**
- **Thanksgiving break against school days,** the evenings of Nov 25 to 29.

Lab Rat tests each split on 7 sleep measures: sleep score, deep sleep, REM sleep, time to fall asleep, resting heart rate and HRV in sleep, and the recovery score. The card leads with the measure closest to an answer and gives one of four verdicts:

- **likely real:** a corrected q below 0.05, with at least 3 nights on each side.
- **need N more nights:** from a power estimate, counting what both sides still lack.
- **too noisy to tell yet:** the gap would need more than 60 nights a side to show.
- **no sign of a difference yet:** the gap is about zero.

Every card shows a dot for each night on both sides and the verdict in one sentence: "About 1 more late night and Lab Rat can tell whether it's real." The Thanksgiving card knows the break is over. It can't collect more nights, so it says to read it as a hint, not an answer.

On this data, nothing reaches "likely real". There are 50 cards and 350 tests, and the smallest corrected q is 0.11. 29 cards name a number of nights, and 26 of those need 25 or fewer. That is the honest answer for a week of nights, and Lab Rat says it out loud.

![All 7 measures for P04's late-bedtime card: REM 69 vs 125 min needs 1 more night, sleep score 68 vs 88 pts needs 23 more, resting heart rate and deep sleep are too noisy to tell yet.](https://lab-rat-assets.vercel.app/all-measures.jpg)

### The room

Lab Rat compares each person only with themselves. Then a sign-flip test asks whether those personal gaps point the same way across people. Across 17 people, late bedtimes went with 6 fewer sleep-score points, and 13 of the 17 moved the same way. After correcting across all 21 room tests, Lab Rat still calls it "not clear yet across 17 people".

### Habits

![P04's Earlier bedtime habit with Progress open: bedtime each night against a 01:30 target, then "What the band says": REM sleep averaged 132 min on the 3 kept nights and 78 min on the other 4, need 3 more nights.](https://lab-rat-assets.vercel.app/habit-progress.jpg)

A finding becomes a habit with one button, "Track it as a habit". A habit is a rule on nights the band already measured: in bed by a time, at least N steps, a workout that day, or a sleep measure over or under a target. You log nothing by hand, so progress can't drift from Sensor Bio's own numbers.

- **A mark per night:** kept, missed or no data. A night with no data doesn't break a streak.
- **Recent nights kept,** the current streak, and a progress chart against the target.
- **What the band says:** the measure the matching finding led with, on kept nights against missed ones. For P04's earlier bedtime, REM sleep averaged 132 minutes on the 3 kept nights and 78 on the other 4. Verdict: need 3 more nights.

A habit can't go fishing. It never picks the best of the 7 measures for itself, and its test is corrected over the same family of tests as the cards, so it can't claim more than its card does.

The suggested habits use that person's own numbers: in bed by their median bedtime, at least their median steps. The browser keeps the habits, one list per person.

![The New habit dialog: a name, what the band checks (In bed by), a bedtime target of 12:30 AM, and "A night counts as kept when: in bed by 00:30".](https://lab-rat-assets.vercel.app/habit-editor.jpg)

### Sync from Sensor Bio

![P02 before Sync: Late bedtimes, +2 min time to fall asleep, 4 late nights against 5 early, need 9 more nights.](https://lab-rat-assets.vercel.app/sync-before.jpg)

The export ends with the night of Dec 3. The demo laptop holds the Sensor Bio API key, so "Sync from Sensor Bio" pulls every night since then from the REST API, with that day's recovery score and steps, and re-judges every card with the same statistics.

On P02, Sync pulled one real night, Dec 4 into Dec 5. It lands as a green dot, and the late-bedtime card changes from "+2 min time to fall asleep, need 9 more nights" to "−17 pts sleep score, need 1 more night".

![P02 after Sync: Late bedtimes, −17 pts sleep score, late 76 vs early 93 pts, the new night as a green dot, need 1 more night.](https://lab-rat-assets.vercel.app/sync-after.jpg)

One night changed which measure leads and how far the card is from an answer. That is why the verdict counts nights instead of handing out a score.

![P02 after Sync: "Pulled 1 new night from Sensor Bio." Last night is now Fri, Dec 4, with recovery (52 pts) and steps (3,070) from the API.](https://lab-rat-assets.vercel.app/sync-tiles.jpg)

### What it is not

Lab Rat reports differences in the band's numbers, never causes. Late bedtimes going with less REM sleep doesn't mean one causes the other. It is not a medical device and gives no medical advice.

![How I built it](https://lab-rat-assets.vercel.app/h-how-we-built-it.png)

![The pipeline: Read, Split, Judge, Track](https://lab-rat-assets.vercel.app/pipeline.png)

1. **Read:** the Sensor Bio dashboard export has three folders per person: sleep_and_scores, activity and workouts. Each person's longest sleep per wake date counts, so naps drop out, and a night belongs to the evening it started. Bedtime is stored as hours after noon, so 23:30 and 00:30 compare the right way round.
2. **Split:** `experiments.py` builds the four splits and keeps any with at least 2 nights on each side.
3. **Judge:** `stats.py` uses only Python's standard library. The permutation test runs every possible split, exactly, up to 100,000 of them, and 20,000 seeded shuffles past that. Benjamini-Hochberg corrects across every measure a person's cards test. The nights estimate is the observed gap at 80% power and alpha 0.05.
4. **Track:** the React app runs the same permutation test in TypeScript for habits, with the same limits and the same verdict rules.

![Architecture: the Sensor Bio export and the live REST API feed FastAPI on the demo laptop, which serves the React dashboard. Only results.json goes to Vercel. The key, the raw export and the label-to-ID file stay on the laptop.](https://lab-rat-assets.vercel.app/architecture.png)

**Sensor Bio data, two ways.** The dashboard export gives 151 nights from 19 anonymized people. The REST API adds every night since: `GET /v1/sleep` for the sleep, `/v1/scores` for recovery and `/v1/step/details` for steps. The backend calls it with httpx over HTTP/2, because the API answers HTTP/1.1 with status 464 and Python's `requests` can't speak HTTP/2.

Before trusting the live pull, I checked it against the export on the export's last 4 wake dates. 361 of 362 sleep values matched across all 19 people, and recovery and steps matched on 12 person-days. The one miss is P01's Dec 2 sleep score: 36 in the API, 62 in the export. The API's score carries a 25-point movement penalty, about the whole gap, so Sensor Bio most likely re-scored that night after the export. The app never shows the API's copy of a night the export already has.

**A second check on every number.** `tests/test_numbers.py` rebuilds every night from the export CSVs with its own code, not Lab Rat's loaders. Then it checks every tile, every card's dots, counts, averages and headline, and every room row. I planted an error in a tile and another in a card average, and it caught both.

**Privacy.** People appear only as P01 to P19. The file that maps labels to Sensor Bio user IDs, the raw export and the API key stay on the demo laptop and are never served. `make deploy` ships the static app and `results.json`, nothing else. On the hosted copy, the live route answers that the pull runs on the demo laptop.

![Built with](https://lab-rat-assets.vercel.app/h-tech-stack.png)

| CATEGORY | TECHNOLOGIES |
|---|---|
| Sensor Bio data | Dashboard export (sleep_and_scores, activity, workouts) and the REST API (`/v1/sleep`, `/v1/scores`, `/v1/step/details`) |
| Backend | Python 3.12, FastAPI, httpx over HTTP/2, uvicorn, uv |
| Statistics | Python's standard library: exact permutation tests, a sign-flip test, Benjamini-Hochberg, a power estimate |
| Frontend | React 19, TypeScript 7 (strict), Vite 8, oxlint |
| Hosting | Vercel: the static app plus `results.json` |
| Checks | pytest (41 tests, including the number check), ruff, mypy (strict), tsc (strict) |
| Tools | Claude Code to build, Codex to review |
| Art | The engraved hand began as a FLUX.2 Klein picture made on my own laptop and was redrawn in code. Pixelify Sans and Atkinson Hyperlegible type |

![Challenges](https://lab-rat-assets.vercel.app/h-challenges.png)

- **Tiny samples.** With 2 to 11 nights a side, nothing can assume a bell curve. So no t-tests: permutation tests, exact wherever the splits can be counted.
- **Many measures make false positives.** Each person gets up to 4 experiments on 7 measures. Without a correction, one of those could look real by luck alone. Benjamini-Hochberg runs across all of them.
- **Back-to-back nights.** A shuffle assumes nights are exchangeable. I measured it on the export: across 14 people with 5 or more back-to-back nights, the mean lag-1 correlation per measure runs from −0.20 to +0.09. So whole-night shuffles stand. Block shuffles would throw away most of the possible splits at this size.
- **The docs and the API disagreed.** Sensor Bio's docs say timestamps are milliseconds. Another integration, Open Wearables, reported seconds on live sleep sessions. The parser reads both: anything past 1e11 is milliseconds, because 1e11 seconds is the year 5138. The real pull came back in milliseconds.
- **Codex caught bugs I would have demoed.**
  - Live nights were marked by their position in a list. A new night can move the median bedtime and push old nights to the other side, so the wrong dot turned green. Now each night carries its own live flag from the API.
  - "need N more nights" was miscounted. The estimate is per side, but the verdict subtracted only the smaller side, and it forced "1 more" even when the estimate was already met. After the fix, six cards went from "need 1 more night" to "too noisy to tell yet".
  - Habits used the raw p while cards used the corrected q. P12's workout habit said "likely real" while its card said "need 9 more nights".
  - The export was taken on its last evening, so that day's steps were partial, and a live night would have counted as a quiet day. Live nights now read the day's full steps from the API.
  - The browser's permutation test ran every split. A 12 and 13 split is 5.2 million combinations, about 3 seconds per habit, and the page froze. It now matches the backend: exact up to 100,000 splits, else 20,000 seeded shuffles, in 15 ms.
  - Two local debug routes returned user IDs and raw sleep. They are gone.
- **My first UI was art, not a product.** It was a pixel vivarium with a cage, a room and a picker, and I found it hard to follow myself. On Saturday night I rebuilt it as a landing page and one dashboard, kept the look, and put the findings back on screen by 12:35 AM.

![Accomplishments](https://lab-rat-assets.vercel.app/h-accomplishments.png)

- Four natural experiments found on their own in 19 people's nights: 50 cards, judged with exact tests and corrected across 350 tests.
- A verdict that counts nights. "need 1 more night" tells you what to do next. A confidence score doesn't.
- Habits checked against the band with nothing logged by hand, which can't claim more than their card.
- A live pull from the Sensor Bio API that adds a new night and re-judges every card on stage.
- An independent check of every number on screen.
- No user ID leaves the laptop.
- A live copy anyone can open: https://lab-rat.vercel.app.

![What I learned](https://lab-rat-assets.vercel.app/h-learned.png)

- **"Not yet" is an answer,** as long as it comes with a number of nights.
- **A correction has to follow the number everywhere it shows up.** The cards were corrected and the habits weren't, until Codex noticed.
- **Check the API against data you already trust.** 361 of 362 values matched, and the one miss had its explanation in the payload.
- **A dot per night beats an average.** You can see that it's 3 nights against 4.

![What's next](https://lab-rat-assets.vercel.app/h-next.png)

- More nights. Most cards say how many they need, so wearing the band is the plan.
- Workouts for live nights. Today a live night's workout is unknown, so it never counts as a rest day.
- Each band's own time zone. Every band at this event was in Austin, so the live pull assumes Central time.
- Recheck the back-to-back test when longer runs of nights arrive.
- Accounts, so habits can leave the browser.

Open https://lab-rat.vercel.app and start with P04.

*Data: Sensor Bio bands worn by Hack the Waveform participants, shown only as P01 to P19. The Bruce Smith quote is from Sensor Bio's Innovators' Network announcement on [Digital Journal](https://www.digitaljournal.com/pr/news/access-newswire/sensor-bio-joins-innovators-network-1248681821.html). The seconds-or-milliseconds note is from [Open Wearables](https://openwearables.io/docs/providers/sensorbio-api-integration).*

*Credits: Pixelify Sans by the Pixelify Sans Project Authors and Atkinson Hyperlegible by the Braille Institute, both under the SIL Open Font License 1.1. The hand picture was generated with FLUX.2 Klein 4B on my own laptop.*
