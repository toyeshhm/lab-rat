from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from labrat import api

http = TestClient(api.app)


def test_health() -> None:
    assert http.get("/api/health").json() == {"ok": True}


def test_results_missing_says_how_to_fix(monkeypatch: pytest.MonkeyPatch, tmp_path: Path) -> None:
    monkeypatch.setattr(api, "RESULTS", tmp_path / "none.json")
    r = http.get("/api/results")
    assert r.status_code == 404
    assert "make prep" in r.json()["detail"]


def test_results_served(monkeypatch: pytest.MonkeyPatch, tmp_path: Path) -> None:
    f = tmp_path / "results.json"
    f.write_text('{"people": [{"label": "P01"}], "room": []}')
    monkeypatch.setattr(api, "RESULTS", f)
    assert http.get("/api/results").json() == {"people": [{"label": "P01"}], "room": []}


def test_no_route_hands_out_user_ids_or_raw_sleep() -> None:
    """The browser only ever names people by label; the old debug proxies are gone."""
    paths = {getattr(r, "path", "") for r in api.app.routes}
    assert not {p for p in paths if "users" in p or "sleep" in p}


def test_live_bad_key_passes_401_through(monkeypatch: pytest.MonkeyPatch, tmp_path: Path) -> None:
    monkeypatch.setattr(api, "PRIVATE", _private(tmp_path))
    monkeypatch.setenv("SENSORBIO_API_KEY", "not-a-real-key")
    assert http.get("/api/live/refresh/P01").status_code == 401


def test_refresh_needs_prep(monkeypatch: pytest.MonkeyPatch, tmp_path: Path) -> None:
    monkeypatch.setattr(api, "PRIVATE", tmp_path / "none.json")
    assert http.get("/api/live/refresh/P01").status_code == 404


def test_refresh_rejects_raw_ids() -> None:
    assert http.get("/api/live/refresh/AbCdEfGhIjKlMnOpQrStUv").status_code == 422


def _private(tmp_path: Path) -> Path:
    f = tmp_path / "private.json"
    f.write_text(
        '{"daily": "x", "export_end": "2026-12-04", "break_days": ["2026-11-25", "2026-11-29"],'
        ' "users": {"P01": "u1"}}'
    )
    return f


def test_refresh_unknown_label(monkeypatch: pytest.MonkeyPatch, tmp_path: Path) -> None:
    monkeypatch.setattr(api, "PRIVATE", _private(tmp_path))
    assert http.get("/api/live/refresh/P09").status_code == 404


def test_refresh_without_key_is_503(monkeypatch: pytest.MonkeyPatch, tmp_path: Path) -> None:
    monkeypatch.setattr(api, "PRIVATE", _private(tmp_path))
    monkeypatch.delenv("SENSORBIO_API_KEY", raising=False)
    assert http.get("/api/live/refresh/P01").status_code == 503
