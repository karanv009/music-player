from pydantic import BaseModel


class Song(BaseModel):
    id: str
    title: str
    artist: str
    duration: int | None = None
    thumbnail: str | None = None