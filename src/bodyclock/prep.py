"""Turn Sensor Bio dashboard exports into one small summary per person.

    uv run python -m bodyclock.prep --daily <export> --raw <raw> [--raw ...] --out data/summary.json

`--daily` is an export with sleep_and_scores/; each `--raw` has raw_bbi_temperature/.
The raw files are gigabytes, so this runs once and the app reads only the summary.

First pass: body time from sleep midpoint, plus the skin-temperature daily profile.
Next: fold in the nightly heart-rate low and a cosinor fit on temperature.
"""

import argparse
import csv
import json
import statistics
from collections import defaultdict
from datetime import UTC, datetime, timedelta
from pathlib import Path

# shortcut: one population reference for "a body on local time"; use a per-age norm if time allows.
REFERENCE_MID_H = 3.5
# shortcut: a wrist swing this big means the band was off-wrist or in a pocket; tune on real nights.
MAX_WORN_TEMP_SWING_C = 10.0


def sleep_midpoint_hour(onset_iso: str, wake_iso: str) -> float:
    """Local clock hour (0-24) halfway from sleep onset to wake-up, in the sleep's own offset."""
    onset, wake = datetime.fromisoformat(onset_iso), datetime.fromisoformat(wake_iso)
    mid = onset + (wake - onset) / 2
    return mid.hour + mid.minute / 60 + mid.second / 3600


def circular_median_hour(hours: list[float]) -> float:
    """Median clock hour, treating 23:00 and 01:00 as two hours apart, not 22."""
    shifted = [(h + 12) % 24 for h in hours]  # sleep midpoints cluster near midnight-to-morning
    return (statistics.median(shifted) - 12) % 24


def body_utc_offset(local_offset_h: float, mid_h: float) -> float:
    """The UTC offset where this sleep midpoint would sit at the reference hour."""
    return local_offset_h - (mid_h - REFERENCE_MID_H)


def read_sleeps(path: Path) -> tuple[list[dict[str, object]], float]:
    nights: list[dict[str, object]] = []
    offsets: list[int] = []
    with path.open() as f:
        for row in csv.DictReader(f):
            if not row["sleep_onset_time"] or not row["wakeup_time"]:
                continue
            nights.append(
                {
                    "date": row["date"],
                    "sleep_mid_h": round(
                        sleep_midpoint_hour(row["sleep_onset_time"], row["wakeup_time"]), 2
                    ),
                    "sleep_score": int(row["sleep_score"]) if row["sleep_score"] else None,
                }
            )
            offsets.append(int(row["tz_offset_mins"]))
    return nights, (statistics.median(offsets) / 60 if offsets else 0.0)


def temp_profile(paths: list[Path], offset_h: float) -> dict[int, float]:
    """Mean skin temperature per local clock hour across every raw file given."""
    by_hour: dict[int, list[float]] = defaultdict(list)
    tz = timedelta(hours=offset_h)
    for path in paths:
        with path.open() as f:
            for row in csv.DictReader(f):
                t = row["temperature_degC"]
                if t:
                    ts = datetime.fromtimestamp(int(row["ts(ns)"]) / 1e9, UTC) + tz
                    by_hour[ts.hour].append(float(t))
    return {h: round(statistics.fmean(v), 3) for h, v in sorted(by_hour.items())}


def summarize(daily: Path, raws: list[Path]) -> list[dict[str, object]]:
    people: list[dict[str, object]] = []
    for i, sleep_file in enumerate(sorted((daily / "sleep_and_scores").glob("*.csv")), start=1):
        user_id = sleep_file.stem
        nights, offset_h = read_sleeps(sleep_file)
        if not nights:
            continue
        mids = [float(str(n["sleep_mid_h"])) for n in nights]
        mid = circular_median_hour(mids)
        temp_files = [
            p for r in raws if (p := r / "raw_bbi_temperature" / f"{user_id}.csv").exists()
        ]
        profile = temp_profile(temp_files, offset_h)
        swing = max(profile.values()) - min(profile.values()) if profile else 0.0
        people.append(
            {
                "user_id": user_id,
                "label": f"P{i:02d}",  # what the UI shows; never a name
                "local_utc_offset_h": offset_h,
                "sleep_mid_h": round(mid, 2),
                "body_utc_offset_h": round(body_utc_offset(offset_h, mid), 2),
                "nights": nights,
                "temp_by_hour": profile,
                "temp_peak_h": max(profile, key=lambda h: profile[h]) if profile else None,
                "worn_ok": bool(profile) and swing <= MAX_WORN_TEMP_SWING_C,
            }
        )
    return people


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--daily", type=Path, required=True)
    ap.add_argument("--raw", type=Path, action="append", default=[])
    ap.add_argument("--out", type=Path, default=Path("data/summary.json"))
    args = ap.parse_args()
    people = summarize(args.daily, args.raw)
    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(json.dumps(people, indent=1))
    print(f"wrote {len(people)} people to {args.out}")  # noqa: T201


if __name__ == "__main__":
    main()
