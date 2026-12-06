"""Every number the dashboard shows, checked against the Sensor Bio export itself.

The app reads data/results.json and nothing else. These tests rebuild each person's nights straight
from the export CSVs with their own code (not labrat's loaders), then check the timeline (tiles,
sparklines, habit dots), the result cards (means, counts, every night's dot, headlines) and the room
rows all match. They skip on a machine without the export, which stays out of git.
"""

import csv
import json
import statistics
from collections import defaultdict
from datetime import date, datetime, timedelta
from pathlib import Path
from typing import Any

import pytest

ROOT = Path(__file__).resolve().parent.parent
PRIVATE, RESULTS = ROOT / "data" / "private.json", ROOT / "data" / "results.json"
METRICS = (
    "sleep_score",
    "deep_sleep_minutes",
    "rem_sleep_minutes",
    "sleep_latency_minutes",
    "sleep_resting_heart_rate_bpm",
    "sleep_avg_hrv_rmssd_ms",
    "daily_recovery_score",
)


def _private() -> dict[str, Any]:
    if not (PRIVATE.exists() and RESULTS.exists()):
        pytest.skip("no export on this machine (data/ is gitignored)")
    p: dict[str, Any] = json.loads(PRIVATE.read_text())
    if not Path(p["daily"]).exists():
        pytest.skip("the export folder named in data/private.json is missing")
    return p


def _ymd(s: str) -> date:
    return date(int(s[:4]), int(s[4:6]), int(s[6:]))


def _export_nights(daily: Path, user: str) -> dict[str, dict[str, Any]]:
    """Evening (ISO) -> the longest sleep that woke up the next day, as the export has it."""
    best: dict[str, dict[str, str]] = {}
    with (daily / "sleep_and_scores" / f"{user}.csv").open() as f:
        for r in csv.DictReader(f):
            if not r["sleep_onset_time"]:
                continue  # a scores-only row: no sleep that day
            bed = float(r["total_time_in_bed_minutes"] or 0)
            if r["date"] not in best or bed > float(
                best[r["date"]]["total_time_in_bed_minutes"] or 0
            ):
                best[r["date"]] = r
    out = {}
    for wake, r in best.items():
        onset = datetime.fromisoformat(r["sleep_onset_time"])
        out[(_ymd(wake) - timedelta(days=1)).isoformat()] = {
            "onset_h": (onset.hour + onset.minute / 60 - 12) % 24,
            "values": _values(r),
        }
    return out


def _values(r: dict[str, str]) -> dict[str, float]:
    # rebuilt here from the raw row rather than through night_values, so the test checks it
    v = {m: float(r[m]) for m in (*METRICS, "sleep_efficiency_pct", "awake_minutes") if r.get(m)}
    stages = [r.get(f"{k}_sleep_minutes") for k in ("light", "deep", "rem")]
    if all(stages):
        v["total_sleep_minutes"] = sum(float(s or 0) for s in stages)
    return v


def _export_steps(daily: Path, user: str) -> dict[str, int]:
    path = daily / "activity" / f"{user}.csv"
    steps: defaultdict[str, int] = defaultdict(int)
    if path.exists():
        with path.open() as f:
            for r in csv.DictReader(f):
                steps[_ymd(r["date"]).isoformat()] += int(float(r["steps"] or 0))
    return dict(steps)


def _export_workouts(daily: Path, user: str) -> set[str]:
    path = daily / "workouts" / f"{user}.csv"
    if not path.exists():
        return set()
    with path.open() as f:
        return {
            _ymd(r["date"]).isoformat()
            for r in csv.DictReader(f)
            if r["category"] == "general_cardio"
        }


def _people() -> list[tuple[dict[str, Any], Path, str]]:
    p = _private()
    results = json.loads(RESULTS.read_text())
    return [(person, Path(p["daily"]), p["users"][person["label"]]) for person in results["people"]]


def test_timeline_matches_the_export() -> None:
    """Tiles, sparklines and habit dots: every night, bedtime, measure, step count and workout."""
    for person, daily, user in _people():
        nights, steps, workouts = (
            _export_nights(daily, user),
            _export_steps(daily, user),
            _export_workouts(daily, user),
        )
        label = person["label"]
        assert [n["day"] for n in person["timeline"]] == sorted(nights), label
        for n in person["timeline"]:
            ex = nights[n["day"]]
            assert n["onset_h"] == pytest.approx(ex["onset_h"], abs=0.01), (label, n["day"])
            assert n["values"] == pytest.approx(ex["values"], abs=0.05), (label, n["day"])
            assert n["steps"] == steps.get(n["day"]), (label, n["day"], "steps")
            assert n["workout"] == (n["day"] in workouts), (label, n["day"], "workout")
            assert n["live"] is False, (label, n["day"])


def _split(
    person: dict[str, Any], key: str, break_days: tuple[str, str]
) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    """The two piles of nights a card compares, rebuilt from the timeline by the card's own rule."""
    tl = person["timeline"]
    if key == "bedtime":
        mid = statistics.median(n["onset_h"] for n in tl)
        return [n for n in tl if n["onset_h"] > mid], [n for n in tl if n["onset_h"] <= mid]
    if key == "break":
        inside = [n for n in tl if break_days[0] <= n["day"] <= break_days[1]]
        return inside, [n for n in tl if n not in inside]
    if key == "active":
        stepped = [n for n in tl if n["steps"] is not None]
        mid = statistics.median(n["steps"] for n in stepped)
        return [n for n in stepped if n["steps"] >= mid], [n for n in stepped if n["steps"] < mid]
    assert key == "workout"
    return [n for n in tl if n["workout"]], [n for n in tl if not n["workout"]]


def test_cards_match_their_nights() -> None:
    """Each finding: the dots, the counts, the two averages and the headline's gap."""
    p = _private()
    days = (p["break_days"][0], p["break_days"][1])
    for person, _, _ in _people():
        for card in person["cards"]:
            a_nights, b_nights = _split(person, card["key"], days)
            for row in card["rows"]:
                m, where = row["metric"], (person["label"], card["key"], row["metric"])
                a = [n["values"][m] for n in a_nights if m in n["values"]]
                b = [n["values"][m] for n in b_nights if m in n["values"]]
                assert row["a_values"] == pytest.approx(a, abs=0.06), where
                assert row["b_values"] == pytest.approx(b, abs=0.06), where
                assert (row["n_a"], row["n_b"]) == (len(a), len(b)), where
                assert row["a_mean"] == pytest.approx(statistics.fmean(a), abs=0.06), where
                assert row["b_mean"] == pytest.approx(statistics.fmean(b), abs=0.06), where
                assert row["gap"] == pytest.approx(
                    statistics.fmean(a) - statistics.fmean(b), abs=0.06
                ), where
            lead = card["rows"][0]
            assert f"{abs(lead['gap']):.0f} " in card["headline"], (
                person["label"],
                card["headline"],
            )
            assert ("+" if lead["gap"] >= 0 else "\N{MINUS SIGN}") in card["headline"], card[
                "headline"
            ]


def test_room_rows_pool_the_people() -> None:
    """The room line: its average gap, how many people, and how many moved the same way."""
    _private()
    results = json.loads(RESULTS.read_text())
    for room in results["room"]:
        gaps = [
            r["a_mean"] - r["b_mean"]
            for person in results["people"]
            for c in person["cards"]
            if c["key"] == room["key"]
            for r in c["rows"]
            if r["metric"] == room["metric"]
        ]
        where = (room["key"], room["metric"])
        assert room["people"] == len(gaps), where
        assert room["gap"] == pytest.approx(statistics.fmean(gaps), abs=0.1), where
        # means are shown rounded to 0.1, so a person whose gap rounds to 0 could lean either way
        clear = sum((g > 0) == (room["gap"] > 0) for g in gaps if abs(g) >= 0.15)
        unclear = sum(abs(g) < 0.15 for g in gaps)
        assert clear <= room["same_direction"] <= clear + unclear, where
