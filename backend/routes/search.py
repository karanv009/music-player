from fastapi import APIRouter, HTTPException, Query
from yt_dlp.utils import DownloadError

from services.music_service import search_songs
from schemas.song import Song


router = APIRouter()


@router.get("/search", response_model=list[Song])
def search(q: str = Query(..., min_length=1, max_length=200)):

    if not q.strip():
        raise HTTPException(
            status_code=422,
            detail="Search query cannot be empty"
        )

    try:
        return search_songs(q.strip())

    except DownloadError:
        raise HTTPException(
            status_code=502,
            detail="Music search provider unavailable"
        )