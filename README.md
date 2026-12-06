# Lab Rat

Lab Rat tells you the results of your experiments and whether your new habits are working, or how many more nights it needs to know.

Lab Rat finds the experiments already hiding in a person's Sensor Bio data: workout days against rest days, active days against quiet days, Thanksgiving break against school days, late bedtimes against early ones. Each one becomes a finding, like "Late bedtimes: −56 min REM sleep, need 1 more night", judged honestly. Built for **Hack the Waveform** (Silicon Hills Project x Sensor Bio, Dec 4-6 2026).

**Live:** https://lab-rat.vercel.app (the export's nights; the live Sensor Bio pull runs only on the demo laptop, which holds the API key).

Findings describe differences measured by the band, never causes. Lab Rat is not a medical device and makes no medical claims.

## What you see

- **Landing page** with Log in. There are no accounts in the demo: Log in opens the dashboard, and the person picker switches between the 17 people with at least 3 nights (P01, P02 and so on).
- **Last night:** eight numbers from the band (sleep score, REM, deep sleep, bedtime, resting heart rate, HRV, recovery, steps), each against the person's own average, with a trend line.
- **Results of your experiments:** one card per experiment, closest to an answer first. A dot for every night on each side, the verdict in plain words ("About 1 more late night and Lab Rat can tell whether it's real"), the same measure across everyone, a table of all seven measures, and "Track it as a habit".
- **Are your new habits working?** Rules on nights the band already measured (in bed by 00:30, at least 8,000 steps, a workout, a sleep measure over or under a target). Nothing is logged by hand. Each habit shows a mark per night (kept, missed, no data), recent nights kept, a streak, and a progress chart. "What the band says" compares kept and missed nights on the measure the matching finding led with. Habits are saved in the browser.
- **Sync from Sensor Bio** pulls every night since the export from the REST API, with that day's recovery score and steps, marks them live in green, and re-judges every card.

## Run it

You need [uv](https://docs.astral.sh/uv/) and Node 22.

```bash
make setup
cp .env.example .env        # add SENSORBIO_API_KEY (platform.sensorbio.com -> Developers)
make prep                   # Sensor Bio export -> data/results.json
make api                    # http://127.0.0.1:8000
make web                    # http://localhost:5173
make deploy                 # https://lab-rat.vercel.app (results.json only; the live pull needs this machine)
```

`make prep` looks for the daily export (the one with `sleep_and_scores/`, `workouts/` and `activity/`) in `~/Downloads`. Point it elsewhere with `make prep DAILY=<dir>`. The Thanksgiving break is the evenings of Nov 25-29 by default; change it with `uv run python -m labrat.prep --daily <dir> --break 2026-11-25:2026-11-29`.

`make check` runs ruff, mypy (strict), oxlint, tsc (strict) and pytest. `tests/test_numbers.py` rebuilds every night from the export CSVs with its own code and checks every number the dashboard shows: the timeline, every card and every room row.

## How the statistics stay honest

- **One night per row.** Each person's longest sleep per wake date counts, so naps are left out. A night belongs to the evening it started.
- **Metrics:** sleep score, deep and REM minutes, time to fall asleep, resting heart rate and HRV during sleep, recovery score.
- **Permutation tests, not t-tests.** Groups are 2 to 11 nights, so nothing assumes a bell curve.
- **Benjamini-Hochberg correction** across every measure a person's cards test, so testing many measures can't manufacture a "likely real".
- **Verdicts:**
  - "likely real" needs a corrected q below 0.05 and at least 3 nights per side.
  - "need N more nights" comes from the observed gap at 80% power. The estimate is per side, so N counts what both sides still lack.
  - "too noisy to tell yet" means the gap would need more than 60 more nights, or there are already enough nights by the estimate but the corrected test still isn't clear.
  - "no sign of a difference yet" means the gap is about zero.
- **Habits can't claim more than their finding.** The browser runs the same permutation test, with a Bonferroni threshold over every test on the person's cards, the same family the backend corrects for.
- **Across the room:** each person is compared with themselves, then a sign-flip test asks whether the gaps point the same way. It needs at least 4 people (5 for "likely real").

## How it fits together

```
Sensor Bio daily export (sleep_and_scores, workouts, activity)
  -> src/labrat/experiments.py   nights, splits, cards
  -> src/labrat/stats.py         permutation, sign-flip, BH, nights needed
  -> src/labrat/prep.py          CLI -> data/results.json
Sensor Bio REST API (live)
  -> src/labrat/sensorbio.py     httpx over HTTP/2, org API key
  -> src/labrat/live.py          /v1/sleep, /v1/scores, /v1/step/details per night since the export
  -> src/labrat/api.py           FastAPI: /api/results, /api/live/refresh/{P-label}
  -> web/                        Vite + React + TypeScript: landing, dashboard, findings, habits
```

## Sensor Bio API notes

- **HTTP/2 only.** HTTP/1.1 gets status 464. Python `requests` can't speak HTTP/2, so we use `httpx` with `http2=True`.
- **The org API key** (`Authorization: APIKey ...`) is backend-only. The browser calls our `/api`, never Sensor Bio directly.
- Timestamps are UTC milliseconds. `date=` parameters are the user's local date. No data comes back as 204 or as an empty 200, depending on the endpoint.
- Docs: https://developers.sensorbio.com (OpenAPI at `/swagger_3_0.json`).

## Privacy

`data/` and `.env` are gitignored. Results carry no user IDs: people are `P01`, `P02` and so on, and the API only accepts those labels. The label-to-ID map stays in `data/private.json` on the demo laptop, and the deploy ships only `results.json`.
