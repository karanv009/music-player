"""Standalone API for official providers; leaves the existing main.py intact."""
from concurrent.futures import ThreadPoolExecutor
from typing import Literal

from fastapi import FastAPI, HTTPException, Query

from music_providers import audius, jamendo
from music_providers.models import (
    NotConfigured, Provider, ProviderError, SearchResponse, Stream, TrackUnavailable,
)

app = FastAPI(title="MusicPlayer - Official Music Providers")
PROVIDERS = {"audius": audius, "jamendo": jamendo}


@app.get("/")
def home():
    return {"message": "Music provider API is running", "jamendo_configured": jamendo.configured()}


@app.get("/search", response_model=SearchResponse)
def search(
    q: str = Query(min_length=1, max_length=200),
    provider: Literal["all", "audius", "jamendo"] = "all",
    limit: int = Query(default=5, ge=1, le=20),
):
    query = q.strip()
    if not query:
        raise HTTPException(422, "Search query cannot be empty")
    names = list(PROVIDERS) if provider == "all" else [provider]
    results = SearchResponse()
    # Parallel independent searches, so a failure does not discard good results.
    with ThreadPoolExecutor(max_workers=len(names)) as executor:
        futures = {name: executor.submit(PROVIDERS[name].search, query, limit) for name in names}
        for name, future in futures.items():
            try:
                results.tracks.extend(future.result())
                results.providers[name] = "ok"
            except NotConfigured:
                results.providers[name] = "not_configured"
            except ProviderError:
                results.providers[name] = "unavailable"
    if "ok" not in results.providers.values():
        status = 503 if all(x == "not_configured" for x in results.providers.values()) else 502
        raise HTTPException(status, detail=results.providers)
    return results


@app.get("/stream/{provider}/{track_id}", response_model=Stream)
def stream(provider: Provider, track_id: str):
    # Validate IDs before including them in an upstream request.
    import re
    pattern = r"[A-Za-z0-9]{1,32}" if provider == "audius" else r"[0-9]{1,20}"
    if not re.fullmatch(pattern, track_id):
        raise HTTPException(422, "Invalid track ID")
    try:
        return PROVIDERS[provider].stream(track_id)
    except NotConfigured as exc:
        raise HTTPException(503, str(exc)) from exc
    except TrackUnavailable as exc:
        raise HTTPException(404, str(exc)) from exc
    except ProviderError as exc:
        raise HTTPException(502, "Music provider unavailable") from exc
