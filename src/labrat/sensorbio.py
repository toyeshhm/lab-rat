"""Sensor Bio REST API client.

The API rejects HTTP/1.1 with status 464, so the client must speak HTTP/2.
`requests` can't, which is why this uses httpx with http2=True.
The org API key is a backend-only secret: it never goes to the browser.
"""

import os

import httpx

BASE_URL = "https://api.sensorbio.com"


def client(api_key: str | None = None) -> httpx.Client:
    key = api_key if api_key is not None else os.environ.get("SENSORBIO_API_KEY", "")
    if not key:
        msg = "SENSORBIO_API_KEY is not set (see .env.example)"
        raise RuntimeError(msg)
    return httpx.Client(
        base_url=BASE_URL,
        http2=True,
        headers={"Authorization": f"APIKey {key}"},
        timeout=30,
    )


def get_json(c: httpx.Client, path: str, params: dict[str, str] | None = None) -> object:
    """GET a JSON endpoint. 204 (no data) returns None; 4xx/5xx raise httpx.HTTPStatusError."""
    r = c.get(path, params=params)
    r.raise_for_status()
    if r.status_code == httpx.codes.NO_CONTENT or not r.content:
        return None
    result: object = r.json()
    return result
