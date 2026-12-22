"""Compatibility wrapper re-exporting the combined FastAPI app from main.py.

Internal localhost HTTP calls between ports 8000 and 8001 have been removed.
Run `uvicorn main:app` instead.
"""
from main import (
    app,
    catalog_search,
    catalog_stream,
    health,
    is_youtube_audio_enabled,
)

__all__ = [
    "app",
    "catalog_search",
    "catalog_stream",
    "health",
    "is_youtube_audio_enabled",
]
