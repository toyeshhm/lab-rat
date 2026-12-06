"""Pull nights since the export from the Sensor Bio API and re-judge one person's cards.

The export stops on its last wake date. Each night after that comes from GET /v1/sleep, joins the
person's nights, and the cards are recomputed with the same statistics. Each live night also gets
that wake day's recovery score (GET /v1/scores) and that evening's steps (GET /v1/step/details).
Live nights carry no workout data, so they never count as rest days.
"""

import json
from dataclasses import replace
from datetime import UTC, date, datetime, timedelta
from pathlib import Path
from typing import TypedDict
from zoneinfo import ZoneInfo

from labrat import sensorbio
from labrat.experiments import (
    Card,
    Night,
    TimelineNight,
    person_cards,
    person_experiments,
    person_timeline,
)

# shortcut: every band at this event is in Austin; read each session's own offset if that changes.
LOCAL = ZoneInfo("America/Chicago")
MAX_DAYS = 14


class Private(TypedDict):
    daily: str
    export_end: str
    break_days: list[str]
    users: dict[str, str]


class Refresh(TypedDict):
    label: str
    fetched: list[str]
    new_nights: int
    nights: int
    cards: list[Card]
    timeline: list[TimelineNight]


def _num(v: object) -> float | None:
    return float(v) if isinstance(v, int | float) and not isinstance(v, bool) else None


def _epoch_s(v: object) -> float | None:
    """Epoch seconds from a timestamp in seconds or milliseconds.

    The docs say milliseconds; Open Wearables saw seconds on live sleep sessions. A value past
    1e11 is milliseconds (1e11 seconds is the year 5138), so both read the same.
    """
    n = _num(v)
    if n is None or n <= 0:
        return None
    return n / 1000 if n > 1e11 else n  # noqa: PLR2004


def _onset(session: dict[str, object]) -> float | None:
    """When sleep began: sleep_onset, else the session's start."""
    return _epoch_s(session.get("sleep_onset")) or _epoch_s(session.get("start_timestamp"))


def night_from_sleep(wake: date, payload: object) -> Night | None:
    """The main (longest) sleep in a GET /v1/sleep response, shaped like an export night."""
    if not isinstance(payload, dict) or not isinstance(payload.get("data"), list):
        return None  # 204 or an empty body: no sleep that night
    sessions = [s for s in payload["data"] if isinstance(s, dict) and _onset(s) is not None]
    if not sessions:
        return None
    main = max(
        sessions,
        key=lambda s: (_num(s.get("end_timestamp")) or 0) - (_num(s.get("start_timestamp")) or 0),
    )
    onset = datetime.fromtimestamp(_onset(main) or 0, UTC).astimezone(LOCAL)
    bio = b if isinstance(b := main.get("biometrics"), dict) else {}
    score = s if isinstance(s := main.get("score"), dict) else {}
    raw = {
        "sleep_score": score.get("value"),
        "deep_sleep_minutes": main.get("deep_sleep_mins"),
        "rem_sleep_minutes": main.get("rem_sleep_mins"),
        "sleep_latency_minutes": main.get("fall_asleep_mins"),
        "sleep_resting_heart_rate_bpm": bio.get("resting_bpm"),
        "sleep_avg_hrv_rmssd_ms": bio.get("hrv"),
    }
    values = {k: v for k, raw_v in raw.items() if (v := _num(raw_v)) is not None}
    return Night(
        day=wake - timedelta(days=1),
        onset_h=(onset.hour + onset.minute / 60 - 12) % 24,
        values=values,
        live=True,
    )


def load_private(path: Path) -> Private:
    data: Private = json.loads(path.read_text())
    return data


def refresh(private: Private, label: str, today: date | None = None) -> Refresh:
    user = private["users"][label]
    end = date.fromisoformat(private["export_end"])
    today = today or datetime.now(LOCAL).date()
    # the latest MAX_DAYS wake dates since the export, so a late refresh still reaches today
    first = max(end + timedelta(days=1), today - timedelta(days=MAX_DAYS - 1))
    wakes = [first + timedelta(days=i) for i in range((today - first).days + 1)]
    live: list[Night] = []
    with sensorbio.client() as c:
        for d in wakes:
            ask = {"user_id": user, "date": d.isoformat()}
            night = night_from_sleep(d, sensorbio.get_json(c, "/v1/sleep", ask))
            if night is None:
                continue
            recovery = _recovery(sensorbio.get_json(c, "/v1/scores", ask))
            values = night.values | ({} if recovery is None else {"daily_recovery_score": recovery})
            evening = {"user_id": user, "date": night.day.isoformat(), "granularity": "day"}
            steps = _steps(sensorbio.get_json(c, "/v1/step/details", evening))
            live.append(replace(night, values=values, steps=steps))
    return rejudge(private, label, live, [d.isoformat() for d in wakes])


def _recovery(payload: object) -> float | None:
    """That wake day's recovery score, unless Sensor Bio is still processing it."""
    rec = payload.get("recovery") if isinstance(payload, dict) else None
    if not isinstance(rec, dict) or rec.get("processing"):
        return None
    return _num(rec.get("value"))


def _steps(payload: object) -> int | None:
    """The day's step total from a granularity=day step-details response."""
    metrics = payload.get("metrics") if isinstance(payload, dict) else None
    for m in metrics if isinstance(metrics, list) else []:
        if (
            isinstance(m, dict)
            and m.get("name") == "Steps"
            and (v := _num(m.get("value"))) is not None
        ):
            return int(v)
    return None


def rejudge(private: Private, label: str, live: list[Night], fetched: list[str]) -> Refresh:
    user, end = private["users"][label], date.fromisoformat(private["export_end"])
    first, last = (date.fromisoformat(d) for d in private["break_days"])
    nights, exps = person_experiments(
        Path(private["daily"]), user, (first, last), live, known_until=end
    )
    return {
        "label": label,
        "fetched": fetched,
        "new_nights": sum(n.live for n in nights),
        "nights": len(nights),
        "cards": person_cards(exps),
        "timeline": person_timeline(Path(private["daily"]), user, nights, known_until=end),
    }
