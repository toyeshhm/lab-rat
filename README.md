# Body Clock

It's 7 PM in Austin. Half this room's bodies think it's 3 PM.

Body Clock places every person in the time zone their body actually runs on, from Sensor Bio wearable data: sleep timing, the nightly heart-rate low and the skin-temperature rhythm. Built for **Hack the Waveform** (Silicon Hills Project x Sensor Bio, Dec 4-6 2026).

It estimates rhythm. It is not a medical device and makes no medical claims.

## Run it

You need [uv](https://docs.astral.sh/uv/) and Node 22.

```bash
make setup
cp .env.example .env        # add SENSORBIO_API_KEY (platform.sensorbio.com -> Developers)
make prep                   # Sensor Bio exports -> data/summary.json
make api                    # http://127.0.0.1:8000
make web                    # http://localhost:5173
```

`make prep` looks for the exports in `~/Downloads`. Point it elsewhere with
`make prep DAILY=<export with sleep_and_scores/> RAW="<raw export> <raw export>"`.

`make check` runs ruff, mypy (strict), oxlint, tsc (strict) and pytest.

## How it fits together

```
Sensor Bio exports (GBs of 50 Hz signals)
  -> src/bodyclock/prep.py       one pass -> data/summary.json (~30 KB)
Sensor Bio REST API (live)
  -> src/bodyclock/sensorbio.py  httpx over HTTP/2, org API key
  -> src/bodyclock/api.py        FastAPI: /api/people, /api/live/*
  -> web/                        Vite + React + TypeScript
```

## Sensor Bio API notes

- **HTTP/2 only.** HTTP/1.1 gets status 464. Python `requests` can't speak HTTP/2, so we use `httpx` with `http2=True`.
- **The org API key** (`Authorization: APIKey ...`) is backend-only. The browser calls our `/api`, never Sensor Bio directly.
- Timestamps are UTC milliseconds. `date=` parameters are the user's local date. No data comes back as 204 or as an empty 200, depending on the endpoint.
- Raw PPG, IMU, beat-to-beat and temperature aren't served by REST for current bands. They come from the dashboard export, or live from the iOS/Android SDK over Bluetooth.
- Docs: https://developers.sensorbio.com (OpenAPI at `/swagger_3_0.json`).

## Privacy

`data/` and `.env` are gitignored. The UI shows people as `P01`, `P02` and so on, never names or IDs.
