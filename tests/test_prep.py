import argparse
from datetime import date

import pytest

from labrat.prep import parse_break


def test_parse_break() -> None:
    assert parse_break("2026-11-25:2026-11-29") == (date(2026, 11, 25), date(2026, 11, 29))


def test_parse_break_rejects_backwards_range() -> None:
    with pytest.raises(argparse.ArgumentTypeError):
        parse_break("2026-11-29:2026-11-25")
