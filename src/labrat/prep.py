"""Turn a Sensor Bio dashboard export into Lab Rat's result cards.

    uv run python -m labrat.prep --daily <export dir> --out data/results.json

`--daily` is the export with sleep_and_scores/, workouts/ and activity/.
`--break` sets the Thanksgiving break evenings, first:last, as YYYY-MM-DD:YYYY-MM-DD.
"""

import argparse
import json
from datetime import date
from pathlib import Path

from labrat.experiments import build_results, export_end, labels


def parse_break(text: str) -> tuple[date, date]:
    first, last = (date.fromisoformat(part) for part in text.split(":"))
    if last < first:
        msg = f"break ends before it starts: {text}"
        raise argparse.ArgumentTypeError(msg)
    return first, last


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--daily", type=Path, required=True)
    ap.add_argument("--break", dest="break_days", type=parse_break, default="2026-11-25:2026-11-29")
    ap.add_argument("--out", type=Path, default=Path("data/results.json"))
    args = ap.parse_args()
    results = build_results(args.daily, args.break_days)
    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(json.dumps(results, indent=1))
    private = (
        args.out.parent / "private.json"
    )  # label -> user ID for live refresh; gitignored, never served
    private.write_text(
        json.dumps(
            {
                "daily": str(args.daily.resolve()),
                "export_end": export_end(args.daily).isoformat(),
                "break_days": [d.isoformat() for d in args.break_days],
                "users": labels(args.daily),
            }
        )
    )
    cards = sum(len(p["cards"]) for p in results["people"])
    print(f"wrote {cards} cards for {len(results['people'])} people to {args.out}")  # noqa: T201


if __name__ == "__main__":
    main()
