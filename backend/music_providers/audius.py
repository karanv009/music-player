"""Audius public track discovery and official stream endpoint."""
import os

import httpx

from .models import ProviderError, Stream, Track, TrackUnavailable, https_url, seconds

BASE = "https://api.audius.co/v1"


def _get(path: str, params: dict | None = None) -> dict:
    headers = {"Accept": "application/json"}
    if key := os.environ.get("AUDIUS_API_KEY", "").strip():
        headers["X-API-Key"] = key
    try:
        with httpx.Client(timeout=10.0, follow_redirects=True) as client:
            response = client.get(BASE + path, params=params, headers=headers)
            if response.status_code == 404:
                raise TrackUnavailable("Track not found")
            response.raise_for_status()
            data = response.json()
    except (httpx.HTTPError, ValueError) as exc:
        raise ProviderError("Audius request failed") from exc
    if not isinstance(data, dict):
        raise ProviderError("Invalid Audius response")
    return data


def _public(track: dict) -> bool:
    access = track.get("access") or {}
    return (
        track.get("is_streamable") is True
        and track.get("is_available") is not False
        and not track.get("is_stream_gated")
        and not track.get("is_unlisted")
        and not track.get("allowed_api_keys")
        and access.get("stream") is not False
    )


def _normalize(track: dict) -> Track:
    art = track.get("artwork") or {}
    permalink = track.get("permalink")
    return Track(
        id=str(track["id"]),
        provider="audius",
        title=track.get("title") or "Unknown title",
        artist=(track.get("user") or {}).get("name") or "Unknown artist",
        duration=seconds(track.get("duration")),
        thumbnail=https_url(art.get("480x480") or art.get("150x150")),
        license=track.get("license"),
        source_url=(
            "https://audius.co" + permalink
            if isinstance(permalink, str) and permalink.startswith("/")
            else None
        ),
    )


def search(query: str, limit: int) -> list[Track]:
    result = _get("/tracks/search", {"query": query, "limit": limit})
    data = result.get("data")
    if not isinstance(data, list):
        raise ProviderError("Invalid Audius search response")
    return [
        _normalize(item)
        for item in data
        if isinstance(item, dict) and item.get("id") and _public(item)
    ][:limit]


def stream(track_id: str) -> Stream:
    result = _get(f"/tracks/{track_id}")
    item = result.get("data")
    if not isinstance(item, dict) or not _public(item):
        raise TrackUnavailable("Track is not available for public playback")
    track = _normalize(item)
    return Stream(
        id=track.id,
        provider="audius",
        title=track.title,
        duration=track.duration,
        # Stable official endpoint, not a cached or leaked signed URL.
        audio_url=f"{BASE}/tracks/{track_id}/stream",
    )
