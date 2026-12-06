"""Find the experiments already hiding in someone's nights, and score each one honestly.

A night belongs to the evening it started: a workout on Tuesday is judged by Tuesday night's sleep.
Every number is "measured by the band"; cards describe differences, never causes.
"""

import csv
import statistics
from collections import defaultdict
from dataclasses import dataclass
from datetime import date, datetime, timedelta
from pathlib import Path
from typing import TypedDict

from labrat import stats

METRICS: dict[str, tuple[str, str]] = {
    "sleep_score": ("sleep score", "pts"),
    "deep_sleep_minutes": ("deep sleep", "min"),
    "rem_sleep_minutes": ("REM sleep", "min"),
    "sleep_latency_minutes": ("time to fall asleep", "min"),
    "sleep_resting_heart_rate_bpm": ("resting heart rate in sleep", "bpm"),
    "sleep_avg_hrv_rmssd_ms": ("HRV in sleep", "ms"),
    "daily_recovery_score": ("recovery score", "pts"),
}
# night measures for the habits only: the cards don't test them, so their corrections stay put
HABIT_EXTRAS = ("sleep_efficiency_pct", "awake_minutes")
MIN_PER_SIDE = 2
MIN_PEOPLE_FOR_ROOM = 4
MIN_PEOPLE_FOR_ROOM_REAL = 5


class Card(TypedDict):
    key: str
    a_label: str
    b_label: str
    headline: str
    verdict: object
    rows: list[dict[str, object]]


class TimelineNight(TypedDict):
    day: str  # the evening the night started
    onset_h: float  # bedtime as hours after noon
    values: dict[str, float]
    steps: int | None  # that day's steps; None when the band has no activity for it
    workout: bool | None  # None when workouts aren't known for that day (live nights)
    live: bool


class PersonResult(TypedDict):
    label: str
    nights: int
    cards: list[Card]
    timeline: list[TimelineNight]


class Results(TypedDict):
    people: list[PersonResult]
    room: list[dict[str, object]]


@dataclass(frozen=True)
class Night:
    day: date  # the evening the night started
    onset_h: float  # bedtime as hours after noon, so 23:00 and 01:00 compare correctly
    values: dict[str, float]
    live: bool = False  # pulled from the Sensor Bio API after the export
    steps: int | None = None  # live nights only: that evening's step total from the API


@dataclass(frozen=True)
class Experiment:
    key: str
    a_label: str
    b_label: str
    a: list[Night]
    b: list[Night]


def load_nights(sleep_csv: Path) -> list[Night]:
    main: dict[str, dict[str, str]] = {}
    with sleep_csv.open() as f:
        for row in csv.DictReader(f):
            if not row["sleep_onset_time"]:
                continue
            best = main.get(row["date"])
            if best is None or float(row["total_time_in_bed_minutes"] or 0) > float(
                best["total_time_in_bed_minutes"] or 0
            ):
                main[row["date"]] = row  # longest sleep per wake date; naps lose
    nights = []
    for wake, row in sorted(main.items()):
        onset = datetime.fromisoformat(row["sleep_onset_time"])
        nights.append(
            Night(
                day=datetime.strptime(wake, "%Y%m%d").date() - timedelta(days=1),  # noqa: DTZ007
                onset_h=(onset.hour + onset.minute / 60 - 12) % 24,
                values=night_values(row),
            )
        )
    return nights


def night_values(row: dict[str, str]) -> dict[str, float]:
    """The card measures, the habit extras, and total sleep (light, deep and REM added up)."""
    values = {m: float(row[m]) for m in (*METRICS, *HABIT_EXTRAS) if row.get(m)}
    stages = [row.get(f"{k}_sleep_minutes") for k in ("light", "deep", "rem")]
    if all(stages):
        values["total_sleep_minutes"] = sum(float(v or 0) for v in stages)
    return values


def workout_days(path: Path) -> set[date]:
    if not path.exists():
        return set()
    with path.open() as f:
        return {
            datetime.strptime(r["date"], "%Y%m%d").date()  # noqa: DTZ007
            for r in csv.DictReader(f)
            if r["category"] == "general_cardio"  # spot checks and meditations aren't workouts
        }


def steps_by_day(path: Path) -> dict[date, int]:
    steps: dict[date, int] = defaultdict(int)
    if path.exists():
        with path.open() as f:
            for r in csv.DictReader(f):
                steps[datetime.strptime(r["date"], "%Y%m%d").date()] += int(float(r["steps"] or 0))  # noqa: DTZ007
    return dict(steps)


def _split(
    key: str, a_label: str, b_label: str, a: list[Night], b: list[Night]
) -> list[Experiment]:
    return [Experiment(key, a_label, b_label, a, b)] if min(len(a), len(b)) >= MIN_PER_SIDE else []


def find_experiments(
    nights: list[Night],
    workouts: set[date],
    steps: dict[date, int],
    break_days: tuple[date, date],
    known_until: date | None = None,
) -> list[Experiment]:
    """`known_until`: last day with workout data; later nights can't count as rest days."""
    known = [n for n in nights if known_until is None or n.day <= known_until]
    found = _split(
        "workout",
        "Workout days",
        "rest days",
        [n for n in known if n.day in workouts],
        [n for n in known if n.day not in workouts],
    )
    # a live night uses the API's full-day total; the export holds a partial count for its last day
    day_steps = {n.day: n.steps if n.live else steps.get(n.day) for n in nights}
    stepped = [n for n in nights if day_steps[n.day] is not None]
    if stepped:
        mid = statistics.median(day_steps[n.day] or 0 for n in stepped)
        found += _split(
            "active",
            "Active days",
            "quiet days",
            [n for n in stepped if (day_steps[n.day] or 0) >= mid],
            [n for n in stepped if (day_steps[n.day] or 0) < mid],
        )
    start, end = break_days
    found += _split(
        "break",
        "Thanksgiving break",
        "school days",
        [n for n in nights if start <= n.day <= end],
        [n for n in nights if not start <= n.day <= end],
    )
    if nights:
        mid_onset = statistics.median(n.onset_h for n in nights)
        found += _split(
            "bedtime",
            "Late bedtimes",
            "early bedtimes",
            [n for n in nights if n.onset_h > mid_onset],
            [n for n in nights if n.onset_h <= mid_onset],
        )
    return found


def _values(nights: list[Night], metric: str) -> list[float]:
    return [n.values[metric] for n in nights if metric in n.values]


def _headline(exp_label: str, row: dict[str, object]) -> str:
    label, unit = METRICS[str(row["metric"])]
    gap = float(str(row["gap"]))
    sign = "+" if gap >= 0 else "\N{MINUS SIGN}"
    return f"{exp_label}: {sign}{abs(gap):.0f} {unit} {label}"


def person_cards(experiments: list[Experiment]) -> list[Card]:
    rows: list[tuple[Experiment, dict[str, object]]] = []
    for exp in experiments:
        for metric in METRICS:
            a, b = _values(exp.a, metric), _values(exp.b, metric)
            if min(len(a), len(b)) < MIN_PER_SIDE:
                continue
            rows.append(
                (
                    exp,
                    {
                        "metric": metric,
                        "label": METRICS[metric][0],
                        "unit": METRICS[metric][1],
                        "a_mean": round(statistics.fmean(a), 1),
                        "b_mean": round(statistics.fmean(b), 1),
                        "gap": round(statistics.fmean(a) - statistics.fmean(b), 1),
                        "n_a": len(a),
                        "n_b": len(b),
                        # every night's value, export nights first: the app draws one per night
                        "a_values": [round(v, 1) for v in a],
                        "b_values": [round(v, 1) for v in b],
                        # which of those nights came live from Sensor Bio after the export
                        "a_live": [n.live for n in exp.a if metric in n.values],
                        "b_live": [n.live for n in exp.b if metric in n.values],
                        "p": stats.permutation_p(a, b),
                        "needed": stats.nights_needed(a, b),
                    },
                )
            )
    for (_, row), q in zip(
        rows, stats.bh_adjust([float(str(r["p"])) for _, r in rows]), strict=True
    ):
        row["q"] = round(q, 4)
        row["verdict"] = stats.verdict(
            q=q, n_a=int(str(row["n_a"])), n_b=int(str(row["n_b"])), needed=_opt_int(row["needed"])
        )
    cards: list[Card] = []
    for exp in experiments:
        mine = sorted((r for e, r in rows if e is exp), key=lambda r: float(str(r["q"])))
        if mine:
            cards.append(
                {
                    "key": exp.key,
                    "a_label": exp.a_label,
                    "b_label": exp.b_label,
                    "headline": _headline(exp.a_label, mine[0]),
                    "verdict": mine[0]["verdict"],
                    "rows": mine,
                }
            )
    return cards


def _opt_int(v: object) -> int | None:
    return None if v is None else int(str(v))


def room_cards(everyone: list[list[Experiment]]) -> list[dict[str, object]]:
    """Each person against themselves, pooled: does the gap point the same way across people?"""
    by_key: dict[str, list[Experiment]] = defaultdict(list)
    for exps in everyone:
        for e in exps:
            by_key[e.key].append(e)
    rows: list[dict[str, object]] = []
    for key, exps in by_key.items():
        for metric in METRICS:
            gaps = [
                statistics.fmean(a) - statistics.fmean(b)
                for e in exps
                if min(len(a := _values(e.a, metric)), len(b := _values(e.b, metric)))
                >= MIN_PER_SIDE
            ]
            if len(gaps) >= MIN_PEOPLE_FOR_ROOM:
                rows.append(
                    {
                        "key": key,
                        "a_label": exps[0].a_label,
                        "b_label": exps[0].b_label,
                        "metric": metric,
                        "label": METRICS[metric][0],
                        "unit": METRICS[metric][1],
                        "gap": round(statistics.fmean(gaps), 1),
                        "people": len(gaps),
                        "same_direction": sum(
                            (g > 0) == (statistics.fmean(gaps) > 0) for g in gaps
                        ),
                        "p": stats.sign_flip_p(gaps),
                    }
                )
    for row, q in zip(rows, stats.bh_adjust([float(str(r["p"])) for r in rows]), strict=True):
        row["q"] = round(q, 4)
        real = q < stats.ALPHA and int(str(row["people"])) >= MIN_PEOPLE_FOR_ROOM_REAL
        row["verdict"] = "likely real" if real else f"not clear yet across {row['people']} people"
        row["headline"] = _headline(str(row["a_label"]), row)
    return sorted(rows, key=lambda r: (float(str(r["q"])), float(str(r["p"]))))


def labels(daily: Path) -> dict[str, str]:
    """P01, P02... to user ID. Private: only the backend reads this, never the browser."""
    files = sorted((daily / "sleep_and_scores").glob("*.csv"))
    return {f"P{i:02d}": f.stem for i, f in enumerate(files, start=1)}


def person_experiments(
    daily: Path,
    user: str,
    break_days: tuple[date, date],
    extra: list[Night] | None = None,
    known_until: date | None = None,
) -> tuple[list[Night], list[Experiment]]:
    nights = load_nights(daily / "sleep_and_scores" / f"{user}.csv")
    seen = {n.day for n in nights}
    nights += [n for n in extra or [] if n.day not in seen]  # the export wins on overlap
    exps = find_experiments(
        nights,
        workout_days(daily / "workouts" / f"{user}.csv"),
        steps_by_day(daily / "activity" / f"{user}.csv"),
        break_days,
        known_until,
    )
    return nights, exps


def person_timeline(
    daily: Path, user: str, nights: list[Night], known_until: date | None = None
) -> list[TimelineNight]:
    """Every night in date order with that day's steps and workout: what habits are checked on."""
    workouts = workout_days(daily / "workouts" / f"{user}.csv")
    steps = steps_by_day(daily / "activity" / f"{user}.csv")

    def known(n: Night) -> bool:
        return not n.live and (known_until is None or n.day <= known_until)

    return [
        {
            "day": n.day.isoformat(),
            "onset_h": round(n.onset_h, 2),
            "values": n.values,
            "steps": n.steps if n.live else steps.get(n.day),
            "workout": (n.day in workouts) if known(n) else None,
            "live": n.live,
        }
        for n in sorted(nights, key=lambda n: n.day)
    ]


def build_results(daily: Path, break_days: tuple[date, date]) -> Results:
    people: list[PersonResult] = []
    everyone: list[list[Experiment]] = []
    for label, user in labels(daily).items():
        nights, exps = person_experiments(daily, user, break_days)
        everyone.append(exps)
        people.append(
            {
                "label": label,
                "nights": len(nights),
                "cards": person_cards(exps),
                "timeline": person_timeline(daily, user, nights),
            }
        )
    return {"people": people, "room": room_cards(everyone)}


def export_end(daily: Path) -> date:
    """The last day the export has activity for: the evening of its last wake date."""
    days = [n.day for f in (daily / "sleep_and_scores").glob("*.csv") for n in load_nights(f)]
    return max(days) + timedelta(days=1)
