# Lab Rat

Health advice is generic. Your band already knows whether it works for you.

Lab Rat finds the experiments already hiding in a person's Sensor Bio data: workout days against rest days, active days against quiet days, Thanksgiving break against school days, late bedtimes against early ones. Each one becomes a result card, like "Late bedtimes: −56 min REM sleep, need 1 more night", judged honestly. Built for **Hack the Waveform** (Silicon Hills Project x Sensor Bio, Dec 4-6 2026).

Cards describe differences measured by the band, never causes. Lab Rat is not a medical device and makes no medical claims.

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

`make check` runs ruff, mypy (strict), oxlint, tsc (strict) and pytest.

## How the statistics stay honest

- **One night per row.** Each person's longest sleep per wake date counts, so naps are left out. A night belongs to the evening it started.
- **Metrics:** sleep score, deep and REM minutes, time to fall asleep, resting heart rate and HRV during sleep, recovery score.
- **Permutation tests, not t-tests.** Groups are 2 to 11 nights, so nothing assumes a bell curve.
- **Benjamini-Hochberg correction** across every measure a person's cards test, so testing many measures can't manufacture a "likely real".
- **Verdicts:**
  - "likely real" needs a corrected q below 0.05 and at least 3 nights per side.
  - "need N more nights" comes from the observed gap at 80% power.
  - "too noisy to tell yet" means the gap would need more than 60 nights per side.
  - "no sign of a difference yet" means the gap is about zero.
- **Across the room:** each person is compared with themselves, then a sign-flip test asks whether the gaps point the same way. It needs at least 4 people (5 for "likely real").

## How it fits together

```
Sensor Bio daily export (sleep_and_scores, workouts, activity)
  -> src/labrat/experiments.py   nights, splits, cards
  -> src/labrat/stats.py         permutation, sign-flip, BH, nights needed
  -> src/labrat/prep.py          CLI -> data/results.json
Sensor Bio REST API (live)
  -> src/labrat/sensorbio.py     httpx over HTTP/2, org API key
  -> src/labrat/api.py           FastAPI: /api/results, /api/live/*
  -> web/                        Vite + React + TypeScript
```

## Sensor Bio API notes

- **HTTP/2 only.** HTTP/1.1 gets status 464. Python `requests` can't speak HTTP/2, so we use `httpx` with `http2=True`.
- **The org API key** (`Authorization: APIKey ...`) is backend-only. The browser calls our `/api`, never Sensor Bio directly.
- Timestamps are UTC milliseconds. `date=` parameters are the user's local date. No data comes back as 204 or as an empty 200, depending on the endpoint.
- Docs: https://developers.sensorbio.com (OpenAPI at `/swagger_3_0.json`).

## Privacy

`data/` and `.env` are gitignored. Results carry no user IDs: people are `P01`, `P02` and so on.
