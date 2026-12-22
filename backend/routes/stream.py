import os

from fastapi import APIRouter, HTTPException, Path
from yt_dlp.utils import DownloadError

from services.music_service import get_audio_stream
from schemas.stream import StreamResponse


router = APIRouter()


@router.get("/stream/{video_id}", response_model=StreamResponse)
def stream(
    video_id: str = Path(
        ...,
        pattern=r"^[a-zA-Z0-9_-]{11}$"
    )
):
    if os.getenv("ENABLE_YOUTUBE_AUDIO", "").strip() != "1":
        raise HTTPException(
            status_code=403,
            detail="YouTube audio is not enabled for this deployment"
        )

    try:
        return get_audio_stream(video_id)

    except DownloadError:
        raise HTTPException(
            status_code=502,
            detail="Unable to retrieve audio stream"
        )