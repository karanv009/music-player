import yt_dlp


def search_songs(query: str, limit: int = 5):

    options = {
        "quiet": True,
        "skip_download": True,
        "extract_flat": True,
        "no_warnings": True,
    }

    with yt_dlp.YoutubeDL(options) as ydl:

        result = ydl.extract_info(
            f"ytsearch{limit}:{query}",
            download=False
        )

    songs = []

    for entry in result.get("entries", []):

        if not entry or not entry.get("id"):
            continue

        thumbnails = entry.get("thumbnails") or []
        duration = entry.get("duration")

        songs.append({
            "id": entry["id"],
            "title": entry.get("title") or "Unknown",
            "artist": entry.get("uploader") or "Unknown",
            "duration": int(duration) if duration is not None else None,
            "thumbnail": (
                thumbnails[-1].get("url")
                if thumbnails else None
            )
        })

    return songs


def get_audio_stream(video_id: str):

    options = {
        "format": "bestaudio/best",
        "quiet": True,
        "skip_download": True,
        "noplaylist": True,
        "js_runtimes": {
            "node": {}
        }
    }

    url = f"https://www.youtube.com/watch?v={video_id}"

    with yt_dlp.YoutubeDL(options) as ydl:
        info = ydl.extract_info(url, download=False)

    duration = info.get("duration")

    return {
        "id": info["id"],
        "title": info.get("title") or "Unknown",
        "audio_url": info["url"],
        "duration": int(duration) if duration is not None else None,
        "format": info.get("ext"),
        "bitrate": info.get("abr")
    }