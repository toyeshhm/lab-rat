"""Live tie-in. Parsing uses payloads shaped exactly like the documented GET /v1/sleep response."""

import contextlib
import os
from datetime import UTC, date, datetime
from pathlib import Path

import pytest

from labrat import live, sensorbio
from labrat.experiments import Night, find_experiments
from labrat.live import Private, load_private, night_from_sleep, refresh, rejudge


def _ms(text: str) -> int:
    return int(datetime.fromisoformat(text).astimezone(UTC).timestamp() * 1000)


def _session(start: str, end: str, onset: str, deep: int) -> dict[str, object]:
    return {
        "start_timestamp": _ms(start),
        "end_timestamp": _ms(end),
        "sleep_onset": _ms(onset),
        "deep_sleep_mins": deep,
        "rem_sleep_mins": 95,
        "fall_asleep_mins": 12,
        "score": {"value": 81, "message": "Good"},
        "biometrics": {"resting_bpm": 52.5, "hrv": 61.0, "bpm": 58},
    }


def test_night_from_sleep_takes_main_sleep_in_local_time() -> None:
    nap = _session(
        "2026-12-05T14:00:00-06:00", "2026-12-05T14:40:00-06:00", "2026-12-05T14:05:00-06:00", 0
    )
    main = _session(
        "2026-12-05T00:10:00-06:00", "2026-12-05T08:00:00-06:00", "2026-12-05T00:30:00-06:00", 70
    )
    night = night_from_sleep(date(2026, 12, 5), {"data": [nap, main]})
    assert night is not None
    assert night.day == date(2026, 12, 4)
    assert night.onset_h == 12.5  # 00:30 local is 12.5 h after noon
    assert night.live
    assert night.values == {
        "sleep_score": 81.0,
        "deep_sleep_minutes": 70.0,
        "rem_sleep_minutes": 95.0,
        "sleep_latency_minutes": 12.0,
        "sleep_resting_heart_rate_bpm": 52.5,
        "sleep_avg_hrv_rmssd_ms": 61.0,
    }


def test_night_from_sleep_reads_seconds_as_well_as_milliseconds() -> None:
    # Open Wearables reports that live sleep timestamps come back in seconds, though the docs say ms
    main = _session(
        "2026-12-05T00:10:00-06:00", "2026-12-05T08:00:00-06:00", "2026-12-05T00:30:00-06:00", 70
    )
    stamps = ("start_timestamp", "end_timestamp", "sleep_onset")
    in_seconds = main | {k: int(str(main[k])) // 1000 for k in stamps}
    night = night_from_sleep(date(2026, 12, 5), {"data": [in_seconds]})
    assert night is not None
    assert night.onset_h == 12.5


def test_night_from_sleep_falls_back_to_start_without_onset() -> None:
    main = _session(
        "2026-12-05T00:10:00-06:00", "2026-12-05T08:00:00-06:00", "2026-12-05T00:30:00-06:00", 70
    )
    del main["sleep_onset"]
    night = night_from_sleep(date(2026, 12, 5), {"data": [main]})
    assert night is not None
    assert round(night.onset_h, 2) == 12.17  # 00:10 local, the session's start


def test_night_from_sleep_no_data() -> None:
    assert night_from_sleep(date(2026, 12, 5), None) is None  # 204
    assert night_from_sleep(date(2026, 12, 5), {"data": []}) is None
    assert night_from_sleep(date(2026, 12, 5), {"data": [{"deep_sleep_mins": 3}]}) is None


def test_live_nights_never_count_as_rest_days() -> None:
    def night(day: int, *, live: bool = False) -> Night:
        return Night(day=date(2026, 11, day), onset_h=12.0, values={}, live=live)

    nights = [night(20), night(21), night(22), night(23), night(30, live=True)]
    [workout, *_] = find_experiments(
        nights,
        {date(2026, 11, 20), date(2026, 11, 21)},
        {},
        (date(2026, 11, 25), date(2026, 11, 29)),
        known_until=date(2026, 11, 28),
    )
    assert [n.day.day for n in workout.b] == [22, 23]


def test_live_nights_use_their_own_steps_in_the_split() -> None:
    """The export's last day holds a partial step count; a live night uses the API's full day."""
    days = (20, 21, 22, 23, 24)
    nights = [Night(day=date(2026, 11, d), onset_h=12.0, values={}) for d in days[:4]]
    nights += [Night(day=date(2026, 11, 24), onset_h=12.0, values={}, live=True, steps=12000)]
    nights += [Night(day=date(2026, 11, 26), onset_h=12.0, values={}, live=True)]  # no steps yet
    steps = {date(2026, 11, d): s for d, s in zip(days, (9000, 9500, 3000, 3500, 800), strict=True)}
    found = find_experiments(nights, set(), steps, (date(2026, 12, 25), date(2026, 12, 29)))
    [active] = [e for e in found if e.key == "active"]
    assert sorted(n.day.day for n in active.a) == [
        20,
        21,
        24,
    ]  # 12,000 counts, not the export's 800
    assert sorted(n.day.day for n in active.b) == [22, 23]


def test_refresh_adds_recovery_and_steps_to_live_nights(monkeypatch: pytest.MonkeyPatch) -> None:
    """Recovery comes from that wake day's scores, steps from the evening's step total."""
    sleep = {
        "data": [
            {
                "sleep_onset": 1796372190000,
                "start_timestamp": 1796372000000,
                "end_timestamp": 1796400000000,
                "rem_sleep_mins": 90,
            }
        ]
    }
    answers = {
        "/v1/sleep": sleep,
        "/v1/scores": {"recovery": {"value": 57, "processing": False}},
        "/v1/step/details": {
            "metrics": [{"name": "Calories", "value": 1.0}, {"name": "Steps", "value": 9876}]
        },
    }
    asked: list[tuple[str, str]] = []

    def fake(_c: object, path: str, params: dict[str, str]) -> object:
        asked.append((path, params["date"]))
        return answers[path]

    monkeypatch.setattr(sensorbio, "client", contextlib.nullcontext)
    monkeypatch.setattr(sensorbio, "get_json", fake)
    got: list[list[Night]] = []
    monkeypatch.setattr(live, "rejudge", lambda _p, _l, nights, _f: got.append(nights))
    private: Private = {
        "daily": "x",
        "export_end": "2026-12-04",
        "break_days": ["2026-11-25", "2026-11-29"],
        "users": {"P01": "u1"},
    }
    refresh(private, "P01", today=date(2026, 12, 5))
    [[n]] = got
    assert (n.values["daily_recovery_score"], n.steps, n.live) == (57.0, 9876, True)
    assert ("/v1/scores", "2026-12-05") in asked
    assert ("/v1/step/details", "2026-12-04") in asked


def test_rejudge_adds_live_nights_to_the_export(tmp_path: Path) -> None:
    sleep = tmp_path / "sleep_and_scores"
    sleep.mkdir()
    (sleep / "u1.csv").write_text(
        "user_id,date,sleep_onset_time,total_time_in_bed_minutes,deep_sleep_minutes\n"
        + "".join(
            f"u1,202611{d},2026-11-{d}T{h}:00:00-06:00,480,{deep}\n"
            for d, h, deep in [
                ("20", "23", 60),
                ("21", "23", 62),
                ("22", "01", 40),
                ("23", "02", 42),
            ]
        )
    )
    private: Private = {
        "daily": str(tmp_path),
        "export_end": "2026-11-23",
        "break_days": ["2026-11-25", "2026-11-29"],
        "users": {"P01": "u1"},
    }
    late = Night(
        day=date(2026, 11, 23), onset_h=14.0, values={"deep_sleep_minutes": 41.0}, live=True
    )
    result = rejudge(private, "P01", [late], ["2026-11-24"])
    assert (result["new_nights"], result["nights"]) == (1, 5)
    [bedtime] = result["cards"]
    assert bedtime["key"] == "bedtime"
    deep = next(r for r in bedtime["rows"] if r["metric"] == "deep_sleep_minutes")
    # Median bedtime is 01:00, so "late" is the 02:00 export night plus the live one.
    assert (deep["n_a"], deep["a_mean"]) == (2, 41.5)
    last = result["timeline"][-1]
    assert (last["day"], last["live"], last["workout"], last["steps"]) == (
        "2026-11-23",
        True,
        None,
        None,
    )


@pytest.mark.skipif(not os.environ.get("SENSORBIO_API_KEY"), reason="needs the org key in .env")
def test_refresh_against_real_api() -> None:
    private = load_private(Path("data/private.json"))
    label = next(iter(private["users"]))
    result = refresh(private, label)
    assert result["nights"] >= result["new_nights"] >= 0


def test_refresh_asks_for_the_latest_days(monkeypatch: pytest.MonkeyPatch) -> None:
    """Three weeks after the export, a refresh still reaches today instead of the first 14 days."""
    asked: list[str] = []
    monkeypatch.setattr(sensorbio, "client", contextlib.nullcontext)
    monkeypatch.setattr(sensorbio, "get_json", lambda _c, _p, params: asked.append(params["date"]))
    monkeypatch.setattr(live, "rejudge", lambda *_a: None)
    private: Private = {
        "daily": "x",
        "export_end": "2026-12-04",
        "break_days": ["2026-11-25", "2026-11-29"],
        "users": {"P01": "u1"},
    }
    refresh(private, "P01", today=date(2026, 12, 25))
    assert (asked[0], asked[-1], len(asked)) == ("2026-12-12", "2026-12-25", 14)
