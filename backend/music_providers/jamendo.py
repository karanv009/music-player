"""Jamendo provider for non-commercial, license-compliant streaming."""
import os

import httpx

from .models import (
    NotConfigured, ProviderError, Stream, Track, TrackUnavailable,
    https_url, seconds,
)

BASE = "https://api.jamendo.com/v3.0/tracks/"


def configured() -> bool:
    return bool(os.environ.get("JAMENDO_CLIENT_ID", "").strip())


def _get(params: dict) -> list:
    key = os.environ.get("JAMENDO_CLIENT_ID", "").strip()
    if not key:
        raise NotConfigured("Set JAMENDO_CLIENT_ID first")
    try:
        with httpx.Client(timeout=10.0, follow_redirects=True) as client:
            response = client.get(
                BASE,
                params={
                    "client_id": key, "format": "json",
                    "audioformat": "mp32", "imagesize": 400,
                    "type": "single albumtrack", **params,
                },
            )
            response.raise_for_status()
            data = response.json()
    except (httpx.HTTPError, ValueError) as exc:
        raise ProviderError("Jamendo request failed") from exc
    if not isinstance(data, dict) or (data.get("headers") or {}).get("status") != "success":
        raise ProviderError("Jamendo rejected the request")
    results = data.get("results")
    if not isinstance(results, list):
        raise ProviderError("Invalid Jamendo response")
    return results


def _normalize(item: dict) -> Track:
    return Track(
        id=str(item["id"]),
        provider="jamendo",
        title=item.get("name") or "Unknown title",
        artist=item.get("artist_name") or "Unknown artist",
        duration=seconds(item.get("duration")),
        thumbnail=https_url(item.get("image") or item.get("album_image")),
        license=item.get("license_ccurl"),
        source_url=https_url(item.get("shareurl")),
    )


def search(query: str, limit: int) -> list[Track]:
    return [
        _normalize(item)
        for item in _get({"search": query, "limit": limit})
        if isinstance(item, dict) and item.get("id") and https_url(item.get("audio"))
    ][:limit]


def stream(track_id: str) -> Stream:
    items = _get({"id": track_id, "limit": 1})
    item = next((x for x in items if isinstance(x, dict) and str(x.get("id")) == track_id), None)
    if item is None or not (url := https_url(item.get("audio"))):
        raise TrackUnavailable("Track is not available for streaming")
    track = _normalize(item)
    return Stream(
        id=track.id,
        provider="jamendo",
        title=track.title,
        audio_url=url,
        duration=track.duration,
    )
