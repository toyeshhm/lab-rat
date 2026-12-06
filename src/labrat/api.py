"""Backend for the web app: serves the result cards and proxies live Sensor Bio calls."""

import json
import os
from datetime import date
from pathlib import Path
from typing import Annotated

import httpx
from fastapi import FastAPI, HTTPException
from fastapi import Path as PathParam

from labrat import sensorbio

RESULTS = Path(os.environ.get("LABRAT_RESULTS", "data/results.json"))
UserId = Annotated[str, PathParam(pattern=r"^[A-Za-z0-9_-]{1,64}$")]

app = FastAPI(title="Lab Rat")


@app.get("/api/health")
def health() -> dict[str, bool]:
    return {"ok": True}


@app.get("/api/results")
def results() -> object:
    if not RESULTS.exists():
        raise HTTPException(404, f"{RESULTS} not found: run `make prep` first")
    result: object = json.loads(RESULTS.read_text())
    return result


def _live(path: str, params: dict[str, str] | None = None) -> object:
    try:
        with sensorbio.client() as c:
            return sensorbio.get_json(c, path, params)
    except RuntimeError as e:  # no key configured
        raise HTTPException(503, str(e)) from e
    except httpx.HTTPStatusError as e:
        code = e.response.status_code
        raise HTTPException(
            502 if e.response.is_server_error else code, f"Sensor Bio returned {code}"
        ) from e


@app.get("/api/live/users")
def live_users() -> object:
    return _live("/v1/organizations/users")


@app.get("/api/live/sleep/{user_id}")
def live_sleep(user_id: UserId, day: date) -> object:
    return _live("/v1/sleep", {"user_id": user_id, "date": day.isoformat()})
