"""Combined FastAPI backend for MusicPlayer.

Serves both the legacy YouTube routes (/search, /stream/{video_id}) and the
multi-provider catalog routes (/catalog/search, /catalog/stream/{provider}/{track_id})
from a single FastAPI app with no internal localhost HTTP hops.
"""
import os
import re
from concurrent.futures import ThreadPoolExecutor
from urllib.parse import urlsplit

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from yt_dlp.utils import DownloadError

from music_providers import audius, jamendo
from music_providers.models import (
    NotConfigured,
    Provider,
    ProviderError,
    SearchResponse,
    Stream,
    TrackUnavailable,
    seconds,
)
from routes.search import router as search_router
from routes.stream import router as stream_router
from services.music_service import get_audio_stream, search_songs

load_dotenv()

PROVIDERS = ("youtube", "audius", "jamendo")
OFFICIAL_PROVIDERS = {"audius": audius, "jamendo": jamendo}

DEFAULT_CORS_ORIGINS = [
    "http://localhost:8081",
    "http://127.0.0.1:8081",
]


def _get_cors_origins() -> list[str]:
    raw = os.getenv("CORS_ORIGINS", "").strip()
    if not raw:
        return DEFAULT_CORS_ORIGINS
    origins = [origin.strip() for origin in raw.split(",") if origin.strip()]
    return origins or DEFAULT_CORS_ORIGINS


def is_youtube_audio_enabled() -> bool:
    """Enable only on deployments authorized to use their YouTube audio sources."""
    return os.getenv("ENABLE_YOUTUBE_AUDIO", "").strip() == "1"


def _http_url(value: object) -> str | None:
    if not isinstance(value, str):
        return None
    try:
        parsed = urlsplit(value)
        return (
            value
            if parsed.scheme in ("https", "http")
            and parsed.hostname
            and not parsed.username
            else None
        )
    except ValueError:
        return None


def _youtube_search(query: str, limit: int) -> list[dict]:
    items = search_songs(query, limit=limit)
    tracks: list[dict] = []
    seen: set[str] = set()
    for item in items:
        if not isinstance(item, dict):
            continue
        track_id = item.get("id") or item.get("video_id")
        if (
            not isinstance(track_id, str)
            or not re.fullmatch(r"[A-Za-z0-9_-]{11}", track_id)
            or track_id in seen
        ):
            continue
        seen.add(track_id)
        tracks.append({
            "id": track_id,
            "provider": "youtube",
            "title": str(item.get("title") or "Unknown title"),
            "artist": str(
                item.get("artist")
                or item.get("uploader")
                or item.get("channel")
                or "Unknown artist"
            ),
            "duration": seconds(item.get("duration")),
            "thumbnail": _http_url(
                item.get("thumbnail") or item.get("thumbnail_url")
            ),
            "source_url": f"https://www.youtube.com/watch?v={track_id}",
        })
        if len(tracks) >= limit:
            break
    return tracks


def _official_search(query: str, limit: int) -> SearchResponse:
    results = SearchResponse()
    with ThreadPoolExecutor(max_workers=len(OFFICIAL_PROVIDERS)) as executor:
        futures = {
            name: executor.submit(mod.search, query, limit)
            for name, mod in OFFICIAL_PROVIDERS.items()
        }
        for name, future in futures.items():
            try:
                results.tracks.extend(future.result())
                results.providers[name] = "ok"
            except NotConfigured:
                results.providers[name] = "not_configured"
            except ProviderError:
                results.providers[name] = "unavailable"
    return results


def _official_stream(provider: Provider, track_id: str) -> Stream:
    pattern = r"[A-Za-z0-9]{1,32}" if provider == "audius" else r"[0-9]{1,20}"
    if not re.fullmatch(pattern, track_id):
        raise HTTPException(422, "Invalid track ID")
    try:
        return OFFICIAL_PROVIDERS[provider].stream(track_id)
    except NotConfigured as exc:
        raise HTTPException(503, str(exc)) from exc
    except TrackUnavailable as exc:
        raise HTTPException(404, str(exc)) from exc
    except ProviderError as exc:
        raise HTTPException(502, "Music provider unavailable") from exc


app = FastAPI(title="Music Player API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=_get_cors_origins(),
    allow_methods=["GET", "OPTIONS"],
    allow_headers=["*"],
)

# Preserve existing /search and /stream/{video_id} routes.
app.include_router(search_router)
app.include_router(stream_router)


@app.get("/")
def home():
    return {
        "message": "Music Player Backend is running",
        "jamendo_configured": jamendo.configured(),
        "youtube_audio_enabled": is_youtube_audio_enabled(),
    }


@app.get("/health")
def health():
    return {
        "status": "ok",
        "providers": {
            "audius": "configured" if os.getenv("AUDIUS_API_KEY", "").strip() else "public",
            "jamendo": "configured" if jamendo.configured() else "not_configured",
            "youtube_audio": "enabled" if is_youtube_audio_enabled() else "disabled",
        },
    }


@app.get("/catalog/search")
def catalog_search(
    q: str = Query(min_length=1, max_length=200),
    limit: int = Query(default=5, ge=1, le=20),
):
    query = q.strip()
    if not query:
        raise HTTPException(422, "Search query cannot be empty")
    status = dict.fromkeys(PROVIDERS, "unavailable")
    tracks: list[dict] = []
    with ThreadPoolExecutor(max_workers=2) as pool:
        yt_future = pool.submit(_youtube_search, query, limit)
        official_future = pool.submit(_official_search, query, limit)
        try:
            tracks.extend(yt_future.result())
            status["youtube"] = "ok"
        except (DownloadError, ValueError, TypeError, OSError):
            pass
        try:
            result = official_future.result()
            tracks.extend(track.model_dump() for track in result.tracks)
            status.update(result.providers)
        except HTTPException as exc:
            if isinstance(exc.detail, dict):
                status.update(exc.detail)
    if "ok" not in status.values():
        raise HTTPException(502, "All music providers are unavailable")
    return {"tracks": tracks, "providers": status}


@app.get("/catalog/stream/{provider}/{track_id}")
def catalog_stream(provider: str, track_id: str):
    if provider in ("audius", "jamendo"):
        return _official_stream(provider, track_id)
    if provider != "youtube":
        raise HTTPException(404, "Unknown provider")
    if not re.fullmatch(r"[A-Za-z0-9_-]{11}", track_id):
        raise HTTPException(422, "Invalid track ID")
    if not is_youtube_audio_enabled():
        raise HTTPException(403, "YouTube audio is not enabled for this deployment")
    try:
        data = get_audio_stream(track_id)
        raw_url = (
            data.get("audio_url") or data.get("stream_url") or data.get("url")
            if isinstance(data, dict)
            else data
        )
        url = _http_url(raw_url)
        if not url:
            raise ValueError("Missing audio URL")
        host = urlsplit(url).hostname or ""
        if (
            host == "youtu.be"
            or host.endswith(".youtu.be")
            or host == "youtube.com"
            or host.endswith(".youtube.com")
        ):
            raise ValueError("Video page is not an audio stream")
    except (DownloadError, ValueError, TypeError, KeyError, OSError):
        raise HTTPException(502, "This song's audio link is unavailable") from None
    return {"id": track_id, "provider": "youtube", "audio_url": url}



@app.get("/health")
def health():
    return {
        "status": "ok",
        "providers": {
            "audius": "configured" if os.getenv("AUDIUS_API_KEY", "").strip() else "public",
            "jamendo": "configured" if jamendo.configured() else "not_configured",
            "youtube_audio": "enabled" if is_youtube_audio_enabled() else "disabled",
        },
    }


@app.get("/catalog/search")
def catalog_search(
    q: str = Query(min_length=1, max_length=200),
    limit: int = Query(default=5, ge=1, le=20),
):
    query = q.strip()
    if not query:
        raise HTTPException(422, "Search query cannot be empty")
    status = dict.fromkeys(PROVIDERS, "unavailable")
    tracks: list[dict] = []
    with ThreadPoolExecutor(max_workers=2) as pool:
        yt_future = pool.submit(_youtube_search, query, limit)
        official_future = pool.submit(_official_search, query, limit)
        try:
            tracks.extend(yt_future.result())
            status["youtube"] = "ok"
        except (DownloadError, ValueError, TypeError, OSError):
            pass
        try:
            result = official_future.result()
            tracks.extend(track.model_dump() for track in result.tracks)
            status.update(result.providers)
        except HTTPException as exc:
            if isinstance(exc.detail, dict):
                status.update(exc.detail)
    if "ok" not in status.values():
        raise HTTPException(502, "All music providers are unavailable")
    return {"tracks": tracks, "providers": status}


@app.get("/catalog/stream/{provider}/{track_id}")
def catalog_stream(provider: str, track_id: str):
    if provider in ("audius", "jamendo"):
        return _official_stream(provider, track_id)
    if provider != "youtube":
        raise HTTPException(404, "Unknown provider")
    if not re.fullmatch(r"[A-Za-z0-9_-]{11}", track_id):
        raise HTTPException(422, "Invalid track ID")
    if not is_youtube_audio_enabled():
        raise HTTPException(403, "YouTube audio is not enabled for this deployment")
    try:
        data = get_audio_stream(track_id)
        raw_url = (
            data.get("audio_url") or data.get("stream_url") or data.get("url")
            if isinstance(data, dict)
            else data
        )
        url = _http_url(raw_url)
        if not url:
            raise ValueError("Missing audio URL")
        host = urlsplit(url).hostname or ""
        if (
            host == "youtu.be"
            or host.endswith(".youtu.be")
            or host == "youtube.com"
            or host.endswith(".youtube.com")
        ):
            raise ValueError("Video page is not an audio stream")
    except (DownloadError, ValueError, TypeError, KeyError, OSError):
        raise HTTPException(502, "This song's audio link is unavailable") from None
    return {"id": track_id, "provider": "youtube", "audio_url": url}