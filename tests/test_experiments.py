from datetime import date
from pathlib import Path

from labrat.experiments import Night, build_results, find_experiments, load_nights

SLEEP_COLS = (
    "user_id,date,sleep_onset_time,total_time_in_bed_minutes,sleep_score,deep_sleep_minutes,"
    "rem_sleep_minutes,sleep_latency_minutes,sleep_resting_heart_rate_bpm,sleep_avg_hrv_rmssd_ms,"
    "daily_recovery_score\n"
)
BREAK = (date(2026, 11, 25), date(2026, 11, 29))


def _sleep_row(user: str, wake: str, onset: str, deep: int, bed: int = 480) -> str:
    return f"{user},{wake},{onset},{bed},80,{deep},90,10,50,60,70\n"


def _write_person(root: Path, user: str, deeps: dict[str, int], workout_dates: list[str]) -> None:
    rows = "".join(
        _sleep_row(user, wake, f"{wake[:4]}-{wake[4:6]}-{wake[6:]}T00:30:00-06:00", deep)
        for wake, deep in deeps.items()
    )
    (root / "sleep_and_scores").mkdir(parents=True, exist_ok=True)
    (root / "sleep_and_scores" / f"{user}.csv").write_text(SLEEP_COLS + rows)
    (root / "workouts").mkdir(exist_ok=True)
    (root / "workouts" / f"{user}.csv").write_text(
        "user_id,date,category\n"
        + "".join(f"{user},{d},general_cardio\n" for d in workout_dates)
        + f"{user},20261101,spot_check\n",
    )


def test_load_nights_keeps_main_sleep_and_dates_the_evening(tmp_path: Path) -> None:
    f = tmp_path / "s.csv"
    f.write_text(
        SLEEP_COLS
        + _sleep_row("u", "20261125", "2026-11-25T01:00:00-06:00", deep=60, bed=420)
        + _sleep_row("u", "20261125", "2026-11-25T14:00:00-06:00", deep=0, bed=40)  # nap
        + "u,20261126,,,,,,,,,70\n",  # scores-only row
    )
    [night] = load_nights(f)
    assert night.day == date(2026, 11, 24)
    assert night.values["deep_sleep_minutes"] == 60
    assert night.onset_h == 13.0  # 01:00 is 13 h after noon


def _night(day: int, onset_h: float = 12.0) -> Night:
    return Night(day=date(2026, 11, day), onset_h=onset_h, values={"deep_sleep_minutes": 60.0})


def test_find_experiments_splits_and_drops_thin_ones() -> None:
    nights = [_night(d, onset_h=10 + d / 10) for d in (20, 21, 22, 23, 26, 27)]
    found = {
        e.key: e
        for e in find_experiments(nights, {date(2026, 11, 20), date(2026, 11, 21)}, {}, BREAK)
    }
    assert [n.day.day for n in found["workout"].a] == [20, 21]
    assert len(found["workout"].b) == 4
    assert [n.day.day for n in found["break"].a] == [26, 27]
    assert len(found["bedtime"].a) == 3
    assert "active" not in found  # no step data at all


def test_build_results_end_to_end(tmp_path: Path) -> None:
    workout_deep = {"20261121": 90, "20261122": 95, "20261123": 92}
    rest_deep = {"20261124": 50, "20261125": 55, "20261126": 52}
    _write_person(tmp_path, "aaa", workout_deep | rest_deep, ["20261120", "20261121", "20261122"])
    _write_person(tmp_path, "bbb", {"20261121": 60, "20261122": 61}, [])
    results = build_results(tmp_path, BREAK)

    p01, p02 = results["people"]
    assert (p01["label"], p02["label"]) == ("P01", "P02")
    workout = next(c for c in p01["cards"] if c["key"] == "workout")
    deep = next(r for r in workout["rows"] if r["metric"] == "deep_sleep_minutes")
    assert deep["gap"] == 40.0
    assert deep["n_a"] == 3
    assert (deep["a_values"], deep["b_values"]) == ([90.0, 95.0, 92.0], [50.0, 55.0, 52.0])
    assert deep["a_live"] == [False, False, False]
    assert workout["headline"].startswith("Workout days: +40 min deep sleep")
    assert [n["day"] for n in p01["timeline"][:2]] == ["2026-11-20", "2026-11-21"]
    assert [n["workout"] for n in p01["timeline"]] == [True, True, True, False, False, False]
    assert p01["timeline"][0]["values"]["deep_sleep_minutes"] == 90.0
    assert p01["timeline"][0]["steps"] is None  # no activity file
    assert p02["cards"] == []  # two nights can't be split into two groups of two

    assert results["room"] == []  # needs at least four people
