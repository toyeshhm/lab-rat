"""Integration tests against the real Sensor Bio API. No mocks."""

import os

import httpx
import pytest

from bodyclock import sensorbio


def test_speaks_http2_so_api_does_not_reject_protocol() -> None:
    # A bad key gets 401 over HTTP/2; an HTTP/1.1 client would get 464 instead.
    with sensorbio.client("not-a-real-key") as c, pytest.raises(httpx.HTTPStatusError) as err:
        sensorbio.get_json(c, "/v1/organizations/users")
    assert err.value.response.status_code == httpx.codes.UNAUTHORIZED
    assert err.value.response.http_version == "HTTP/2"


def test_missing_key_fails_closed(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.delenv("SENSORBIO_API_KEY", raising=False)
    with pytest.raises(RuntimeError, match="SENSORBIO_API_KEY"):
        sensorbio.client()


@pytest.mark.skipif(not os.environ.get("SENSORBIO_API_KEY"), reason="needs the org key in .env")
def test_org_key_lists_users() -> None:
    with sensorbio.client() as c:
        assert sensorbio.get_json(c, "/v1/organizations/users") is not None
