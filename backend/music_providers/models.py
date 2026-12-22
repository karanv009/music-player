from typing import Literal

from pydantic import BaseModel, Field

Provider = Literal["audius", "jamendo"]


class Track(BaseModel):
    id: str
    provider: Provider
    title: str
    artist: str
    duration: int | None = None  # seconds
    thumbnail: str | None = None
    license: str | None = None
    source_url: str | None = None


class Stream(BaseModel):
    id: str
    provider: Provider
    title: str
    audio_url: str
    duration: int | None = None
    format: Literal["mp3"] = "mp3"


class SearchResponse(BaseModel):
    tracks: list[Track] = Field(default_factory=list)
    providers: dict[str, str] = Field(default_factory=dict)


class ProviderError(Exception):
    """Sanitized provider failure (never exposes credentials or signed URLs)."""


class NotConfigured(ProviderError):
    pass


class TrackUnavailable(ProviderError):
    pass


def seconds(value: object) -> int | None:
    try:
        return max(0, int(float(value)))
    except (ValueError, TypeError, OverflowError):
        return None


def https_url(value: object) -> str | None:
    if isinstance(value, str) and value.startswith("https://"):
        return value
    return None
