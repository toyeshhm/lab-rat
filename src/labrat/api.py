"""Backend for the web app: serves the result cards and proxies live Sensor Bio calls."""

import json
import os
from collections.abc import Iterator
from contextlib import contextmanager
from pathlib import Path
from typing import Annotated

import httpx
from fastapi import FastAPI, HTTPException
from fastapi import Path as PathParam

from labrat import live

RESULTS = Path(os.environ.get("LABRAT_RESULTS", "data/results.json"))
PRIVATE = Path(
    os.environ.get("LABRAT_PRIVATE", "data/private.json")
)  # label -> user ID; never served
Label = Annotated[str, PathParam(pattern=r"^P\d{2}$")]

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


@contextmanager
def _upstream() -> Iterator[None]:
    try:
        yield
    except RuntimeError as e:  # no key configured
        raise HTTPException(503, str(e)) from e
    except httpx.HTTPStatusError as e:
        code = e.response.status_code
        raise HTTPException(
            502 if e.response.is_server_error else code, f"Sensor Bio returned {code}"
        ) from e


@app.get("/api/live/refresh/{label}")
def live_refresh(label: Label) -> live.Refresh:
    """Re-judge one person's cards with every night since the export, pulled from Sensor Bio."""
    if not PRIVATE.exists():
        raise HTTPException(404, f"{PRIVATE} not found: run `make prep` first")
    private = live.load_private(PRIVATE)
    if label not in private["users"]:
        raise HTTPException(404, f"no person {label}")
    with _upstream():
        return live.refresh(private, label)
