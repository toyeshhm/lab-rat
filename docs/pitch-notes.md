# Lab Rat: pitch notes (3 min + 2 min Q&A)

Draft for Toyeshh to rewrite in his own words. Every number here is on screen or in the repo.

Before going on: API running (`make api`), web running (`make web`), P02 not synced yet, phone hotspot ready. If the network dies, use https://lab-rat.vercel.app and say the live pull is in the video.

## 0:00 The hook (20 s)

Nineteen people at this event wore a Sensor Bio band, for up to eleven nights each. None of them ran an experiment.

Lab Rat found 50 anyway.

## 0:20 The problem (20 s)

Sleep advice is generic. Apps that do look at your data tell you "you sleep worse after late nights" from three nights, with total confidence.

Your band already measured every night. Some were late, some early. Some active, some quiet. Some were Thanksgiving break. That's an experiment. It just needs someone honest to read it.

## 0:40 The app (50 s)

- Log in. No account, it's a demo.
- **Last night:** eight numbers from the band, each against your own average.
- **Results of your experiments** (P04): "Late bedtimes: −56 min REM sleep. Need 1 more night." One dot per night. Lab Rat says how many more nights it needs before it will call this real.
- The Thanksgiving card admits the break is over, so it can never get more nights. It's a hint, not an answer.
- **Habits:** "In bed by 01:30". Nothing to log, the band already knows. Progress: REM 132 vs 78 minutes on kept vs missed nights. Verdict: need 3 more nights.

## 1:30 The live moment (40 s)

Switch to P02. Late bedtimes: "+2 min to fall asleep, need 9 more nights."

Press **Sync from Sensor Bio**. One real night comes in from the API, in green. Recovery and steps fill in.

Late bedtimes is now "−17 pts sleep score, need 1 more night". One night moved it.

## 2:10 How it works (30 s)

- The Sensor Bio export for 19 people, plus the live REST API: sleep, daily scores and steps, over HTTP/2.
- Exact permutation tests, a correction across every measure, and a power estimate that turns into "need N more nights".
- Nothing here reaches "likely real" yet. That's the honest answer with this few nights, and the app says so.
- A test rebuilds every night from the export and checks every number on screen.
- People are P01, P02. Names and IDs never leave this laptop.

## 2:40 Close (20 s)

Lab Rat tells you the results of your experiments and whether your new habits are working. Every night you wear the band brings the answer one night closer. Next: more nights, and the raw waveform the band records.

## Q&A prep

- **Why permutation tests?** Groups are 2 to 11 nights. Nothing assumes a bell curve. With groups this small it checks every possible split of the nights.
- **You tested lots of things. Isn't something always "significant"?** That's why there's a Benjamini-Hochberg correction across every measure a person's cards test. Habits use a stricter Bonferroni threshold over the same family, so a habit can't claim more than its card.
- **Why does nothing say "likely real"?** Five to eleven nights a person isn't much. Lab Rat says how many more it needs instead of guessing.
- **Does a late bedtime cause less REM?** Lab Rat doesn't say that. These are differences the band measured, not causes. Late nights might also be the stressful ones.
- **Aren't consecutive nights related?** I checked. Across 14 people with 5 or more back-to-back nights, one night barely predicts the next (mean lag-1 correlation per measure runs −0.20 to +0.09), so shuffling whole nights holds up.
- **Why not the raw waveform?** The REST API doesn't serve raw signals for current bands; live raw needs the phone SDK. That's the next step.
- **Are the API numbers the same as the export?** 361 of 362 checked values matched. The one gap is a night Sensor Bio most likely re-scored after the export.
- **Privacy?** The deployed site ships only P-labels. The label-to-ID map and the API key stay on this laptop.
