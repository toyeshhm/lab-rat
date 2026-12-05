from pathlib import Path

from bodyclock.prep import body_utc_offset, circular_median_hour, sleep_midpoint_hour, summarize

SLEEP_HEADER = "user_id,date,tz_offset_mins,sleep_onset_time,wakeup_time,sleep_score\n"
TEMP_HEADER = "user_id,date,ts(ns),bbiVal,temperature_degC\n"


def test_midpoint_across_midnight() -> None:
    assert sleep_midpoint_hour("2026-11-24T23:30:00-06:00", "2026-11-25T07:30:00-06:00") == 3.5


def test_circular_median_wraps_midnight() -> None:
    assert abs(circular_median_hour([23.0, 1.0, 0.5]) - 0.5) < 1e-9


def test_late_sleeper_lives_west() -> None:
    # Austin (UTC-6) sleeping with a 7:30 midpoint runs four hours behind: UTC-10.
    assert body_utc_offset(-6.0, 7.5) == -10.0


def test_summarize_reads_real_files(tmp_path: Path) -> None:
    (tmp_path / "daily" / "sleep_and_scores").mkdir(parents=True)
    (tmp_path / "daily" / "sleep_and_scores" / "u1.csv").write_text(
        SLEEP_HEADER
        + "u1,20261124,-360,2026-11-24T02:00:00-06:00,2026-11-24T10:00:00-06:00,80\n"
        + "u1,20261125,-360,,,\n",  # a scores-only row is skipped
    )
    (tmp_path / "raw" / "raw_bbi_temperature").mkdir(parents=True)
    # 08:00 UTC is 02:00 local; 20:00 UTC is 14:00 local.
    (tmp_path / "raw" / "raw_bbi_temperature" / "u1.csv").write_text(
        TEMP_HEADER
        + "u1,20261124,1795507200000000000,,35.5\n"
        + "u1,20261124,1795507201000000000,900,\n"
        + "u1,20261124,1795550400000000000,,31.0\n",
    )
    [p] = summarize(tmp_path / "daily", [tmp_path / "raw"])
    assert p["sleep_mid_h"] == 6.0
    assert p["body_utc_offset_h"] == -8.5
    assert p["temp_peak_h"] == 2
    assert p["worn_ok"] is True
    assert p["label"] == "P01"
