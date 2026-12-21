from pydantic import BaseModel


class StreamResponse(BaseModel):
    id: str
    title: str
    audio_url: str
    duration: int | None = None
    format: str | None = None
    bitrate: float | None = None