from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from bodyclock import api

http = TestClient(api.app)


def test_health() -> None:
    assert http.get("/api/health").json() == {"ok": True}


def test_people_missing_summary_says_how_to_fix(
    monkeypatch: pytest.MonkeyPatch, tmp_path: Path
) -> None:
    monkeypatch.setattr(api, "SUMMARY", tmp_path / "none.json")
    r = http.get("/api/people")
    assert r.status_code == 404
    assert "make prep" in r.json()["detail"]


def test_people_serves_summary(monkeypatch: pytest.MonkeyPatch, tmp_path: Path) -> None:
    f = tmp_path / "summary.json"
    f.write_text('[{"label": "P01"}]')
    monkeypatch.setattr(api, "SUMMARY", f)
    assert http.get("/api/people").json() == [{"label": "P01"}]


def test_live_sleep_rejects_bad_user_id() -> None:
    assert http.get("/api/live/sleep/bad%20id?day=2026-12-01").status_code == 422


def test_live_without_key_is_503(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.delenv("SENSORBIO_API_KEY", raising=False)
    assert http.get("/api/live/users").status_code == 503


def test_live_bad_key_passes_401_through(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("SENSORBIO_API_KEY", "not-a-real-key")
    assert http.get("/api/live/users").status_code == 401
